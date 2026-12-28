/* Conversation with Yuki: a free, evolving chat in Japanese with English corrections.
   Built for being put on the spot: Yuki speaks first at natural speed with her text hidden (listen first),
   help comes in steps (hint words, a sentence starter, a full example), and an optional answer timer
   can be tightened as confidence grows. Every correction is tagged with a reusable pattern and the
   Minna grammar point, so mistakes build into a log with drills, and each chat ends with a summary.
   Needs the Claude version (claude.use("sample")); the installed copy links there instead. */
(function () {
  "use strict";
  const A = window.APP;
  if (!A) return;
  const { $, esc, ruby } = A;
  const CLAUDE_URL = "https://claude.ai/artifact/LtDSBwdgmA2F43LqwKD5h9";
  let sample = null, sampleTried = false, C = null, timerRaf = 0, abort = null;

  const TOPICS = [
    ["free", "Free chat", "Whatever comes up: Yuki follows your lead"],
    ["day", "Your day", "What you did today and what's next"],
    ["weekend", "The weekend", "Plans, what you did, where you went"],
    ["food", "Food and cooking", "Favourite food, eating out, cooking at home"],
    ["work", "Work", "Your job, colleagues, a normal day"],
    ["japan", "Travelling in Japan", "Plans for your trip, places to see"],
    ["hobby", "Hobbies", "What you do in your free time"],
    ["rp-rest", "Role-play: restaurant", "Yuki is the waiter; you order"],
    ["rp-dir", "Role-play: directions", "You're lost near Shinjuku station"],
    ["rp-shop", "Role-play: shopping", "Buying a present in a department store"],
    ["rp-hotel", "Role-play: hotel", "Checking in and asking about the area"],
    ["rp-doc", "Role-play: doctor", "Explaining what's wrong"]
  ];
  const ROLE = {
    "rp-rest": "Role-play. You are a waiter at a small restaurant in Tokyo and David is the customer. Stay in role: seat him, take his order, answer questions about the menu, bring the bill.",
    "rp-dir": "Role-play. You are a passer-by near Shinjuku station and David is lost. Stay in role: help him find where he wants to go, with simple directions.",
    "rp-shop": "Role-play. You are a shop assistant in a department store and David is buying a present. Stay in role: ask who it is for, suggest things, talk about price and wrapping.",
    "rp-hotel": "Role-play. You are a hotel receptionist in Kyoto and David is checking in. Stay in role: check him in, answer questions about breakfast, the room and things to see.",
    "rp-doc": "Role-play. You are a doctor at a clinic and David is a patient. Stay in role: ask what's wrong, since when, give simple advice. Keep it gentle and simple."
  };

  const st = () => { const S = A.S; if (!S.cv || typeof S.cv !== "object") S.cv = {}; const c = S.cv; c.log = c.log || {}; c.hist = c.hist || []; c.set = Object.assign({text: "listen", speed: "natural", timer: 0}, c.set || {}); return c; };
  const topicOf = id => TOPICS.find(t => t[0] === id) || ["custom", id, ""];
  const lessonN = () => Math.max(1, Math.min(50, (A.S.set && A.S.set.lesson) || 35));
  const save = () => A.save(["cv", "meta"]);
  const fmtSecs = ms => ms >= 60000 ? Math.floor(ms / 60000) + " min " + Math.round(ms % 60000 / 1000) + " s" : Math.round(ms / 1000) + " s";
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} s`; };
  const motion = () => !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  async function getSample(){
    if (sampleTried) return sample;
    sampleTried = true;
    try { if (window.claude && claude.use) sample = await claude.use("sample"); } catch(e){ sample = null; }
    return sample;
  }

  // ---------- prompts ----------
  function grammarList(){
    const L = lessonN();
    return (A.G || []).filter(p => p.l <= L).map(p => `${p.id}: ${p.t} (${p.m})`).join("\n");
  }
  function transcript(turns){
    return turns.slice(-16).map(t => t.y ? `Yuki: ${JP_plain(t.y.jp)}` : `David: ${t.u}`).join("\n");
  }
  function JP_plain(s){ try { return A.JP.plain(s); } catch(e){ return String(s || ""); } }
  function persona(topic){
    const L = lessonN(), role = ROLE[topic];
    return `You are Yuki (ゆき), a friendly office worker in her late twenties who lives in Tokyo, commutes on the Yamanote line, and likes cafés, cooking and hiking. You are curious about Australia. Keep your details consistent.
You are chatting with David, an English speaker in Melbourne who is learning Japanese with Minna no Nihongo (he has studied lessons 1 to ${L}) and is aiming for JLPT N5, then N4. His weak spots: he misses particles, mixes up verb forms, needs a long time to put a spoken answer together, and struggles to follow Japanese at natural speed. Your job is to build his confidence with a real conversation that goes both ways.
${role ? role : `Topic: ${topicOf(topic)[1]}${topicOf(topic)[2] ? " (" + topicOf(topic)[2] + ")" : ""}. Let the conversation evolve naturally from what he says.`}

How you talk:
- One to three short sentences per turn. Polite です/ます style unless he asks for casual speech.
- Use grammar and vocabulary from Minna no Nihongo lessons 1 to ${L}. Now and then you may use one slightly newer grammar point; when you do, explain it in new_grammar.
- React to what he said, add something about yourself (out of role-plays), and ask him one question.
- If David has not asked you a question in his last three messages, end your turn by inviting him to ask you something, in Japanese, and set nudge to true.
- Write the reading in square brackets straight after every word that contains kanji, for example 毎朝[まいあさ] 会社[かいしゃ]に 行[い]きます。 Never use romaji.`;
  }
  const FORMAT = `Return only one JSON object, no other text:
{
 "check": null or {
   "ok": true if his Japanese is correct and natural enough,
   "fixes": [ {"wrong": "the exact part of his message that is wrong", "right": "the corrected sentence (readings in brackets)", "why": "plain English, at most 20 words", "cat": "particle | verb-form | tense | politeness | word-choice | word-order | vocab | other", "key": "a short reusable English label for this kind of mistake, using the same label whenever the same kind of mistake comes back, for example 'に for where you go (not を)', 'て-form of 行く', 'past tense ました'", "gid": "the id from the grammar list that this mistake is about, or null"} ],
   "better": "only if his sentence was correct but stiff: a more natural way to say it (readings in brackets), otherwise empty",
   "english_input": true if his message was mainly English because he was stuck,
   "say": "if english_input: natural Japanese at his level for what he wanted to say (readings in brackets), otherwise empty"
 },
 "reply": null or {
   "jp": "your reply in Japanese, readings in brackets",
   "en": "an English translation of your reply",
   "nudge": true or false,
   "new_grammar": "" or "one line in English explaining the newer grammar point you used",
   "hint": [["a word he may need, readings in brackets", "English meaning"]],
   "starter": "the first few words of one possible answer, in Japanese, readings in brackets",
   "model": {"jp": "one complete, simple example answer to your question, readings in brackets", "en": "its English"}
 }
}
Checking rules: give at most 3 fixes, most important first (particles and verb forms before anything else). Ignore punctuation, spacing, and voice-typing quirks: a word written in kana instead of kanji, or a homophone that clearly comes from voice typing, is not a mistake. Only list real mistakes; if there are none, fixes is [] and ok is true.
If english_input is true: fixes is [], and reply is null (Yuki waits while he says it in Japanese).`;

  async function ask(prompt){
    const s = await getSample();
    if (!s) throw {code: "unavailable"};
    if (abort) try { abort.abort(); } catch(e){}
    abort = new AbortController();
    const v = await s.json(prompt, {modelTier: "default", cache: false, signal: abort.signal});
    return typeof v === "string" ? JSON.parse(v) : v;
  }

  // ---------- hub ----------
  function patterns(){
    return Object.entries(st().log).map(([k, v]) => Object.assign({k}, v)).sort((a, b) => (b.n - a.n) || (b.d - a.d));
  }
  function gp(id){ return id && A.GI ? A.GI[id] : null; }
  function drillFor(l){ try { const sd = window.SPEAK && SPEAK._data ? SPEAK._data() : null; return sd ? sd.sub.find(d => d.l === l) : null; } catch(e){ return null; } }
  function patRow(p, i){
    const g = gp(p.gid), ex = (p.ex || [])[0];
    return `<li class="cv-pat"><div class="cv-pat-h"><span class="cv-n">${p.n}×</span><b>${esc(p.k)}</b>${g ? `<span class="cv-l">Lesson ${g.l}</span>` : ""}</div>
      ${ex ? `<p class="cv-pat-ex"><s lang="ja">${esc(ex[0])}</s> → ${ruby(ex[1])}</p>` : ""}
      <div class="cv-pat-b">${g ? `<button class="chip" data-drill="${esc(p.gid)}">Drill this pattern</button><button class="chip" data-note="${esc(p.gid)}">Grammar note</button>` : ""}${g && window.SPEAK && SPEAK.run ? `<button class="chip k" data-spl="${g.l}">Speaking drill</button>` : ""}<button class="chip k" data-forget="${i}" aria-label="Remove this pattern from the log">Got it now</button></div></li>`;
  }
  function wirePatButtons(root, list){
    root.querySelectorAll("[data-drill]").forEach(b => b.onclick = () => { const id = b.dataset.drill, g = gp(id); if (!g) return; const same = (A.G || []).filter(p => p.l === g.l && p.id !== id).map(p => "g:" + p.id); A.startSession(["g:" + id, "g:" + id, ...A.shuffle(same).slice(0, 4)], "g"); });
    root.querySelectorAll("[data-note]").forEach(b => b.onclick = () => { const g = gp(b.dataset.note); if (!g) return; A.go("notes"); setTimeout(() => { const q = document.getElementById("q"); if (q) { q.value = g.t; q.dispatchEvent(new Event("input")); } }, 60); });
    root.querySelectorAll("[data-spl]").forEach(b => b.onclick = () => { const l = +b.dataset.spl; const run = () => { const sd = SPEAK._data && SPEAK._data(); const d = sd && (sd.sub.find(x => x.l === l) || sd.sub.filter(x => x.l <= l).pop()); if (d) SPEAK.run(d.id); else A.go("speak"); }; if (SPEAK._load) SPEAK._load().then(run); else run(); });
    root.querySelectorAll("[data-forget]").forEach(b => b.onclick = () => { const p = list[+b.dataset.forget]; if (!p) return; delete st().log[p.k]; save(); open(); });
  }
  async function open(){
    stop();
    A.setRoute && A.setRoute("convo");
    const c = st(), s = await getSample(), pats = patterns(), cur = c.cur && c.cur.turns && c.cur.turns.length ? c.cur : null;
    const opt = (k, v, l) => `<button class="cv-seg ${c.set[k] === v ? "on" : ""}" data-set="${k}" data-v="${v}" aria-pressed="${c.set[k] === v}">${l}</button>`;
    $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">Conversation <small lang="ja" class="cv-h1jp">会話</small></h1>
      <p class="lede">Chat with Yuki, who lives in Tokyo. She listens, answers and asks you things back. Your mistakes are corrected in English and collected below, so you can see what keeps tripping you up.</p>
      ${!s ? `<div class="cv-off"><b>Conversation needs the Claude version of the app.</b><p>Yuki's replies and corrections come from Claude, which the installed copy can't reach. Open the Claude version to chat; your mistake log and summaries are kept there.</p><a class="btn" href="${CLAUDE_URL}" target="_blank" rel="noopener">Open the Claude version</a></div>` : ""}
      ${s && cur ? `<button class="hubc pri" id="cv-resume"><span class="gl">続</span><span><b>Carry on: ${esc(topicOf(cur.topic)[1])}</b><span>${cur.turns.filter(t => t.u).length} answers so far · pick up where you left off</span></span></button>` : ""}
      ${s ? `<h2 class="sech">Start a conversation</h2><div class="cv-topics">${TOPICS.map(t => `<button class="cv-topic ${t[0].startsWith("rp") ? "rp" : ""}" data-topic="${t[0]}"><b>${esc(t[1])}</b><span>${esc(t[2])}</span></button>`).join("")}</div>
      <form class="cv-own" id="cv-own"><input id="cv-ownt" maxlength="80" placeholder="Or your own topic, e.g. my dog, the cricket, Christmas" aria-label="Your own topic"><button class="btn">Start</button></form>
      <h2 class="sech">How Yuki talks</h2><div class="cv-sets">
        <div><span>Her text</span><div class="cv-segs">${opt("text", "listen", "Listen first")}${opt("text", "show", "Always show")}</div></div>
        <div><span>Speed</span><div class="cv-segs">${opt("speed", "natural", "Natural")}${opt("speed", "slow", "Slower")}</div></div>
        <div><span>Answer timer</span><div class="cv-segs">${opt("timer", 0, "Off")}${opt("timer", 45, "45 s")}${opt("timer", 25, "25 s")}${opt("timer", 12, "12 s")}</div></div>
      </div><p class="note">Listen first keeps Yuki's words hidden until you tap Show text, to train your ear. The timer is gentle: when it runs out you just get a hint. Shorten it as answering gets easier.</p>` : ""}
      <h2 class="sech">Your mistake patterns</h2>
      ${pats.length ? `<ol class="cv-pats">${pats.slice(0, 8).map(patRow).join("")}</ol>` : `<p class="note">Nothing yet. Patterns appear here as Yuki corrects you, with drills for each one.</p>`}
      <h2 class="sech">Past conversations</h2>
      ${c.hist.length ? `<ul class="cv-hist">${c.hist.map((h, i) => `<li><button data-hist="${i}"><b>${esc(h.title || topicOf(h.topic)[1])}</b><span>${esc(A.fmtDate ? A.fmtDate(h.day) : "")} · ${h.n} answers${h.ear != null ? ` · ${h.ear} of ${h.yn} understood by ear` : ""}${h.avg ? ` · answers in ${fmtSecs(h.avg)} on average` : ""}</span></button></li>`).join("")}</ul>` : `<p class="note">Summaries of your conversations will be kept here.</p>`}`;
    $("#side").innerHTML = `<div class="pane"><h2>How it works</h2><h3>Listening</h3><p>Yuki speaks at natural speed. Try to answer from hearing alone; tap ▶ to hear her again or Slow for a slower version before you look at the text.</p><h3>Answering</h3><p>Speak with the red button or type. Stuck? Tap Help: first a few words, then the start of an answer, then a full example to copy. You can also write in English and you'll get the Japanese to say.</p><h3>Corrections</h3><p>Particles and verb forms come first, at most three fixes at a time. Tap ▶ on a fix and say it out loud.</p><h3>Finish</h3><p>You get a summary: what went well, your main mistakes with the fixes, phrases worth keeping and sentences to practise.</p></div>`;
    $("#main").classList.add("two");
    const r = $("#card");
    r.querySelectorAll("[data-topic]").forEach(b => b.onclick = () => start(b.dataset.topic));
    const own = $("#cv-own"); if (own) own.onsubmit = e => { e.preventDefault(); const t = $("#cv-ownt").value.trim(); if (t) start(t); };
    r.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const v = b.dataset.v; c.set[b.dataset.set] = /^\d+$/.test(v) ? +v : v; save(); r.querySelectorAll(`[data-set="${b.dataset.set}"]`).forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); });
    const res = $("#cv-resume"); if (res) res.onclick = () => resume();
    r.querySelectorAll("[data-hist]").forEach(b => b.onclick = () => showSummary(c.hist[+b.dataset.hist], true));
    wirePatButtons(r, pats.slice(0, 8));
  }

  // ---------- conversation ----------
  function start(topic){
    const c = st();
    c.cur = {topic, turns: [], t0: Date.now()};
    save();
    C = {cur: c.cur, help: 0, tStart: 0, shown: false, replays: 0, busy: false, timedOut: false};
    screen();
    yukiTurn(null);
  }
  function resume(){
    const c = st(); if (!c.cur) return open();
    C = {cur: c.cur, help: 0, tStart: Date.now(), shown: false, replays: 0, busy: false, timedOut: false};
    screen();
    const last = c.cur.turns[c.cur.turns.length - 1];
    if (!last || !last.y) yukiTurn(last && last.u ? last.u : null);
    else startTimer();
  }
  function screen(){
    A.focus(true);
    $("#side").innerHTML = ""; $("#main").classList.remove("two");
    const tp = topicOf(C.cur.topic);
    $("#card").innerHTML = `<div class="sbar cv-bar"><button class="x" id="cv-x" aria-label="Leave the conversation (it's saved)">✕</button><div class="cv-ttl"><span lang="ja">会話</span> · <b>${esc(tp[1])}</b></div><button class="cv-fin" id="cv-fin">Finish</button></div>
      <div class="cv-log" id="cv-log" aria-live="polite"></div>
      <div class="cv-comp" id="cv-comp">
        <div class="cv-timer" id="cv-timer" hidden><i></i><span></span></div>
        <div class="cv-help" id="cv-help" hidden></div>
        <div class="cv-in"><textarea id="ans" rows="2" lang="ja" autocomplete="off" placeholder="Answer in Japanese, or in English if stuck"></textarea><div id="ghost" class="ghost" lang="ja"></div></div>
        <div class="cv-row"><button class="mic" id="mic" aria-label="Speak your answer" ${A.dict ? "" : "hidden"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><span id="miclabel" class="cv-ml">${A.dict ? "Tap to speak" : ""}</span><button class="cv-helpb" id="cv-helpb">Help</button><button class="btn cv-send" id="cv-send">Send</button></div>
      </div>`;
    $("#cv-x").onclick = () => { stop(); A.focus(false); open(); };
    $("#cv-fin").onclick = () => finish();
    $("#cv-send").onclick = () => send();
    $("#cv-helpb").onclick = () => moreHelp();
    $("#ans").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    const mic = $("#mic");
    if (mic) mic.onclick = () => { const d = A.dict; if (!d) return; if (d.active()) { d.stop().catch(()=>{}); return; } d.start({language: "ja"}).catch(e => { const code = e && e.code; $("#miclabel").textContent = code === "not_granted" ? "Microphone is off for this page: use your keyboard's mic" : code === "unavailable" ? "Use your keyboard's microphone" : "Couldn't start the mic: try again"; }); };
    $("#cv-log").addEventListener("click", logClick);
    renderLog();
  }
  function bubbleYuki(t, i, last){
    const show = st().set.text === "show" || t.shown || !last;
    return `<div class="cv-msg y ${last ? "last" : ""}" data-i="${i}"><div class="cv-mh"><b class="who w">Yuki</b><button class="cv-tb" data-play="${i}" aria-label="Play Yuki's line">▶</button><button class="cv-tb" data-slow="${i}">Slow</button>${show ? "" : `<button class="cv-tb cv-show" data-show="${i}">Show text</button>`}</div>
      ${show ? `<div class="cv-jp">${ruby(t.y.jp)}</div><details class="cv-en"><summary>English</summary><p>${esc(t.y.en || "")}</p></details>` : `<div class="cv-hid" aria-label="Text hidden: listen first"><i></i><i></i><i></i><i></i><i></i></div>`}
      ${t.y.new_grammar ? `<p class="cv-ng"><b>New:</b> ${esc(t.y.new_grammar)}</p>` : ""}</div>`;
  }
  function checkCard(ch, i){
    if (!ch) return "";
    if (ch.english_input) return `<div class="cv-chk say"><span class="cv-ck">Try saying</span><div class="cv-fx"><div>${ruby(ch.say || "")}</div><button class="cv-tb" data-say="${i}" aria-label="Hear it">▶</button></div><p>Say it out loud, then send it in Japanese. Yuki is waiting.</p></div>`;
    const fx = (ch.fixes || []).filter(f => f && (f.right || f.why));
    if (!fx.length) return `<div class="cv-chk ok"><span class="cv-ck">✓ Natural</span>${ch.better ? `<div class="cv-fx"><div><span class="cv-mn">More natural:</span> ${ruby(ch.better)}</div><button class="cv-tb" data-better="${i}" aria-label="Hear it">▶</button></div>` : ""}</div>`;
    return `<div class="cv-chk fix"><span class="cv-ck">${fx.length === 1 ? "1 fix" : fx.length + " fixes"}</span>${fx.map((f, j) => `<div class="cv-fx"><div>${f.wrong ? `<s lang="ja">${esc(f.wrong)}</s> → ` : ""}<b>${ruby(f.right || "")}</b><p>${esc(f.why || "")}${f.key ? ` <span class="cv-key">${esc(f.key)}</span>` : ""}</p></div>${f.right ? `<button class="cv-tb" data-fix="${i}:${j}" aria-label="Hear the corrected sentence">▶</button>` : ""}</div>`).join("")}</div>`;
  }
  function renderLog(pending){
    const log = $("#cv-log"); if (!log) return;
    const T = C.cur.turns, lastY = T.map(t => !!t.y).lastIndexOf(true);
    log.innerHTML = T.map((t, i) => t.y ? bubbleYuki(t, i, i === lastY) : `<div class="cv-msg u" data-i="${i}"><div class="cv-you" lang="ja">${esc(t.u)}</div>${t.ch ? checkCard(t.ch, i) : (pending && i === T.length - 1 ? `<div class="cv-chk wait"><span class="cv-dots"><i></i><i></i><i></i></span> Checking</div>` : "")}</div>`).join("")
      + (pending ? `<div class="cv-msg y typing"><b class="who w">Yuki</b><span class="cv-dots"><i></i><i></i><i></i></span></div>` : "");
    requestAnimationFrame(() => { const end = log.lastElementChild; if (end && end.scrollIntoView) end.scrollIntoView({block: "end", behavior: motion() ? "smooth" : "auto"}); });
  }
  function logClick(e){
    const b = e.target.closest("button"); if (!b) return;
    const T = C.cur.turns, sp = st().set.speed === "slow";
    if (b.dataset.play) { C.replays++; say(T[+b.dataset.play].y.jp, sp); }
    else if (b.dataset.slow) { C.replays++; say(T[+b.dataset.slow].y.jp, true); }
    else if (b.dataset.show) { const t = T[+b.dataset.show]; t.shown = 1; C.shown = true; save(); renderLog(); }
    else if (b.dataset.say) say(T[+b.dataset.say].ch.say, false);
    else if (b.dataset.better) say(T[+b.dataset.better].ch.better, false);
    else if (b.dataset.fix) { const [i, j] = b.dataset.fix.split(":").map(Number); say(T[i].ch.fixes[j].right, false); }
  }
  function say(jp, slow, then){ if (!jp) { if (then) then(); return; } A.speak(jp, !!slow, then, {who: "女", fail: () => then && then()}); }

  async function yukiTurn(userText){
    if (C.busy) return; C.busy = true;
    const T = C.cur.turns, sendBtn = $("#cv-send"); if (sendBtn) sendBtn.disabled = true;
    stopTimer(); renderLog(true);
    const head = persona(C.cur.topic), gl = grammarList();
    const prompt = userText == null
      ? `${head}\n\n${FORMAT}\n\nGrammar list (id: pattern (meaning)):\n${gl}\n\nStart the conversation now: greet David warmly and ask one easy opening question about the topic (or open the role-play). "check" must be null.`
      : `${head}\n\n${FORMAT}\n\nGrammar list (id: pattern (meaning)):\n${gl}\n\nConversation so far:\n${transcript(T.slice(0, -1)) || "(none)"}\n\nDavid's new message: ${JSON.stringify(userText)}`;
    let v;
    try { v = await ask(prompt); }
    catch(e){
      C.busy = false; if (sendBtn) sendBtn.disabled = false;
      if (e && e.name === "AbortError") return;
      const code = e && e.code;
      renderLog(false);
      A.toast(code === "rate_limited" ? "Claude is busy right now. Wait a minute, then send again." : code === "not_granted" ? "The app needs permission to ask Claude. Allow it, then send again." : code === "unavailable" ? "Conversation needs the Claude version of the app." : "Yuki couldn't answer. Check your connection and send again.");
      if (userText != null && T.length && T[T.length - 1].u) { const lastU = T.pop(); const a = $("#ans"); if (a && !a.value) a.value = lastU.u; save(); renderLog(false); }
      return;
    }
    C.busy = false; if (sendBtn) sendBtn.disabled = false;
    if (!v || typeof v !== "object") v = {};
    const ch = v.check && typeof v.check === "object" ? v.check : null;
    if (userText != null && T.length && T[T.length - 1].u && ch) { T[T.length - 1].ch = clean(ch); logMistakes(T[T.length - 1].ch); }
    const rp = v.reply && typeof v.reply === "object" && v.reply.jp ? v.reply : null;
    if (rp) T.push({y: {jp: String(rp.jp), en: String(rp.en || ""), nudge: !!rp.nudge, new_grammar: String(rp.new_grammar || ""), hint: Array.isArray(rp.hint) ? rp.hint.slice(0, 4).filter(h => Array.isArray(h)).map(h => [String(h[0] || ""), String(h[1] || "")]) : [], starter: String(rp.starter || ""), model: rp.model && rp.model.jp ? {jp: String(rp.model.jp), en: String(rp.model.en || "")} : null}});
    if (T.length > 60) T.splice(0, T.length - 60);
    if (userText != null) A.addXP && A.addXP(ch && ch.ok && !(ch.fixes || []).length ? 3 : 2);
    save();
    C.help = 0; C.shown = false; C.replays = 0; C.timedOut = false;
    const help = $("#cv-help"); if (help) { help.hidden = true; help.innerHTML = ""; }
    renderLog(false);
    if (rp) { C.tStart = 0; say(rp.jp, st().set.speed === "slow", () => startTimer()); setTimeout(() => { if (!C || C.tStart) return; startTimer(); }, 9000); }
    else { C.tStart = C.tStart || Date.now(); startTimer(); }
  }
  function clean(ch){
    return {ok: !!ch.ok, english_input: !!ch.english_input, say: String(ch.say || ""), better: String(ch.better || ""),
      fixes: (Array.isArray(ch.fixes) ? ch.fixes : []).slice(0, 3).map(f => ({wrong: String(f.wrong || ""), right: String(f.right || ""), why: String(f.why || ""), cat: String(f.cat || "other"), key: String(f.key || "").slice(0, 80), gid: f.gid && A.GI && A.GI[f.gid] ? String(f.gid) : null}))};
  }
  function logMistakes(ch){
    const log = st().log, day = A.rollDay();
    (ch.fixes || []).forEach(f => {
      if (!f.key) return;
      const e = log[f.key] || (log[f.key] = {n: 0, cat: f.cat, gid: f.gid, ex: []});
      e.n++; e.d = day; if (f.gid) e.gid = f.gid; e.cat = f.cat || e.cat;
      e.ex.unshift([f.wrong, f.right]); e.ex = e.ex.slice(0, 3);
      // A pattern missed twice brings its grammar card forward, so it turns up in today's reviews.
      if (e.n >= 2 && e.gid) { const k = "g:" + e.gid, card = A.S.srs && A.S.srs.g && A.S.srs.g[k]; if (card && card.d > day) { card.d = day; A.save(["g"]); } }
    });
    const keys = Object.keys(log); if (keys.length > 60) keys.sort((a, b) => log[a].d - log[b].d || log[a].n - log[b].n).slice(0, keys.length - 60).forEach(k => delete log[k]);
  }

  function send(){
    if (!C || C.busy) return;
    const a = $("#ans"); if (!a) return;
    const d = A.dict; if (d && d.active && d.active()) d.stop().catch(()=>{});
    const text = a.value.trim(); if (!text) { a.focus(); return; }
    const T = C.cur.turns, lastY = [...T].reverse().find(t => t.y);
    const ms = C.tStart ? Date.now() - C.tStart : 0;
    T.push({u: text.slice(0, 400), ms, ear: lastY ? !(lastY.shown || st().set.text === "show") : null, help: C.help, rep: C.replays});
    a.value = ""; const g = $("#ghost"); if (g) g.textContent = "";
    save();
    yukiTurn(text.slice(0, 400));
  }
  function moreHelp(){
    if (!C) return;
    const lastY = [...C.cur.turns].reverse().find(t => t.y), y = lastY && lastY.y, box = $("#cv-help");
    if (!y || !box) return;
    C.help = Math.min(3, C.help + 1);
    const parts = [];
    if (y.hint && y.hint.length) parts.push(`<div class="cv-hp"><span class="cv-hl">Words</span>${y.hint.map(h => `<span class="cv-hw">${ruby(h[0])} <em>${esc(h[1])}</em></span>`).join("")}</div>`);
    if (C.help >= 2 && y.starter) parts.push(`<div class="cv-hp"><span class="cv-hl">Start with</span><span class="cv-hs">${ruby(y.starter)} …</span></div>`);
    if (C.help >= 3 && y.model) parts.push(`<div class="cv-hp"><span class="cv-hl">Example</span><span class="cv-hs">${ruby(y.model.jp)}<em>${esc(y.model.en)}</em></span><button class="cv-tb" id="cv-hmodel" aria-label="Hear the example">▶</button></div><p class="cv-hn">Say it out loud, then answer in your own words.</p>`);
    if (!parts.length) parts.push(`<p class="cv-hn">No hints for this one. Try writing what you want to say in English.</p>`);
    box.innerHTML = parts.join(""); box.hidden = false;
    const mb = $("#cv-hmodel"); if (mb) mb.onclick = () => say(y.model.jp, false);
    const hb = $("#cv-helpb"); if (hb) hb.textContent = C.help >= 3 ? "Help" : "More help";
  }

  // gentle answer timer: when it runs out you only get a hint
  function startTimer(){
    if (!C) return;
    if (!C.tStart) C.tStart = Date.now();
    const secs = st().set.timer, el = $("#cv-timer");
    stopTimer();
    if (!secs || !el) return;
    el.hidden = false; el.classList.remove("out");
    const bar = el.querySelector("i"), lab = el.querySelector("span");
    const tick = () => {
      if (!C || !el.isConnected) return;
      const left = secs * 1000 - (Date.now() - C.tStart);
      bar.style.width = Math.max(0, 100 * left / (secs * 1000)) + "%";
      lab.textContent = left > 0 ? mmss(left) : "Take your time";
      if (left <= 0) { el.classList.add("out"); if (!C.timedOut) { C.timedOut = true; if (C.help < 1) moreHelp(); } return; }
      timerRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  function stopTimer(){ if (timerRaf) cancelAnimationFrame(timerRaf); timerRaf = 0; const el = $("#cv-timer"); if (el) el.hidden = true; }

  // ---------- finish and summary ----------
  function stats(turns){
    const us = turns.filter(t => t.u), withEar = us.filter(t => t.ear !== null && t.ear !== undefined), times = us.map(t => t.ms).filter(ms => ms > 0 && ms < 15 * 60000);
    return {n: us.length, yn: withEar.length, ear: withEar.filter(t => t.ear).length, avg: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
      clean: us.filter(t => t.ch && !t.ch.english_input && !(t.ch.fixes || []).length).length, help: us.filter(t => t.help).length, eng: us.filter(t => t.ch && t.ch.english_input).length};
  }
  async function finish(){
    if (!C || C.busy) return;
    stop(true);
    const cur = C.cur, s = stats(cur.turns), c = st();
    if (!s.n) { c.cur = null; save(); A.focus(false); open(); return; }
    $("#cv-comp").hidden = true;
    const log = $("#cv-log"); log.insertAdjacentHTML("beforeend", `<div class="cv-msg y typing"><b class="who w">Yuki</b><span class="cv-dots"><i></i><i></i><i></i></span> Writing your summary</div>`); log.lastElementChild.scrollIntoView({block: "end"});
    const fixes = cur.turns.filter(t => t.ch).flatMap(t => (t.ch.fixes || []).map(f => `- ${f.key || f.cat}: "${f.wrong}" → "${JP_plain(f.right)}"`));
    const prompt = `You are a supportive Japanese teacher. David (Minna no Nihongo lesson ${lessonN()}, aiming for JLPT N5 then N4) just had this conversation with Yuki, a Japanese speaker.
${ROLE[cur.topic] ? ROLE[cur.topic] : "Topic: " + topicOf(cur.topic)[1]}

Conversation:
${cur.turns.map(t => t.y ? `Yuki: ${JP_plain(t.y.jp)}` : `David: ${t.u}`).join("\n")}

Corrections made during the chat:
${fixes.join("\n") || "(none)"}

Numbers: ${s.n} answers; ${s.clean} needed no fixes; he understood ${s.ear} of ${s.yn} of Yuki's lines without showing the text; he asked for help ${s.help} times and fell back to English ${s.eng} times.

Write a short, encouraging summary in plain English. Return only JSON:
{"title": "a 3 to 6 word title for this conversation",
 "topics": ["2 to 4 short phrases: what you talked about"],
 "well": "one or two sentences on what he did well, specific to this conversation",
 "mistakes": [{"key": "the mistake pattern (reuse the labels above)", "wrong": "one of his sentences", "right": "the fix, readings in brackets", "tip": "how to remember it, at most 20 words"}],
 "phrases": [{"jp": "a useful phrase from the conversation worth keeping, readings in brackets", "en": "English"}],
 "practice": [{"jp": "a short sentence to say out loud that practises one of his mistakes, readings in brackets", "en": "English"}],
 "next": "one sentence: what to focus on next time"}
At most 3 mistakes (fewer if he made fewer), up to 4 phrases, exactly 3 practice sentences. Write the reading in square brackets after every word with kanji, for example 会社[かいしゃ]. No romaji.`;
    let sum = null;
    try { sum = await ask(prompt); } catch(e){ sum = null; }
    const h = {day: A.rollDay(), ts: Date.now(), topic: cur.topic, title: sum && sum.title ? String(sum.title).slice(0, 60) : topicOf(cur.topic)[1], n: s.n, yn: s.yn, ear: s.ear, avg: s.avg, clean: s.clean, help: s.help,
      keys: [...new Set(cur.turns.filter(t => t.ch).flatMap(t => (t.ch.fixes || []).map(f => f.key)).filter(Boolean))].slice(0, 6), sum: sum ? tidySum(sum) : null};
    c.hist.unshift(h); c.hist = c.hist.slice(0, 25);
    c.cur = null; save();
    if (A.logActivity) try { A.logActivity("cv", s.clean, s.n); } catch(e){}
    showSummary(h, false);
  }
  function tidySum(s){
    const arr = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
    return {topics: arr(s.topics, 4).map(String), well: String(s.well || ""), next: String(s.next || ""),
      mistakes: arr(s.mistakes, 3).map(m => ({key: String(m.key || ""), wrong: String(m.wrong || ""), right: String(m.right || ""), tip: String(m.tip || "")})),
      phrases: arr(s.phrases, 4).map(p => ({jp: String(p.jp || ""), en: String(p.en || "")})), practice: arr(s.practice, 3).map(p => ({jp: String(p.jp || ""), en: String(p.en || "")}))};
  }
  function showSummary(h, fromHub){
    stop();
    if (!fromHub) A.focus(false);
    A.setRoute && A.setRoute("convo");
    const s = h.sum, log = st().log, pats = (h.keys || []).map(k => log[k] ? Object.assign({k}, log[k]) : null).filter(Boolean);
    const lines = [];
    $("#card").innerHTML = `<button class="back" id="cv-back">← Conversation</button><h1 class="h1">${esc(h.title || "Conversation")}</h1>
      <p class="lede">${esc(A.fmtDate ? A.fmtDate(h.day) : "")}${s && s.topics.length ? " · " + s.topics.map(esc).join(" · ") : ""}</p>
      <div class="cv-board"><div><b>${h.n}</b><span>answers</span></div><div><b>${h.yn ? h.ear + "/" + h.yn : "–"}</b><span>understood by ear</span></div><div><b>${h.n ? h.clean + "/" + h.n : "–"}</b><span>no fixes needed</span></div><div><b>${h.avg ? fmtSecs(h.avg) : "–"}</b><span>average answer time</span></div></div>
      ${trend(h)}
      ${s ? `${s.well ? `<div class="cv-well"><span class="cv-ck">Well done</span><p>${esc(s.well)}</p></div>` : ""}
        ${s.mistakes.length ? `<h2 class="sech">Main mistakes</h2><ol class="cv-sm">${s.mistakes.map(m => { lines.push(m.right); return `<li><b>${esc(m.key)}</b><p>${m.wrong ? `<s lang="ja">${esc(m.wrong)}</s> → ` : ""}${ruby(m.right)} <button class="cv-tb" data-line="${lines.length - 1}" aria-label="Hear it">▶</button></p><p class="note">${esc(m.tip)}</p></li>`; }).join("")}</ol>` : ""}
        ${s.practice.length ? `<h2 class="sech">Say these out loud</h2><ol class="cv-sm cv-say">${s.practice.map(p => { lines.push(p.jp); return `<li><p>${ruby(p.jp)} <button class="cv-tb" data-line="${lines.length - 1}" aria-label="Hear it">▶</button></p><p class="note">${esc(p.en)}</p></li>`; }).join("")}</ol>` : ""}
        ${s.phrases.length ? `<h2 class="sech">Phrases worth keeping</h2><ul class="cv-sm">${s.phrases.map(p => { lines.push(p.jp); return `<li><p>${ruby(p.jp)} <button class="cv-tb" data-line="${lines.length - 1}" aria-label="Hear it">▶</button></p><p class="note">${esc(p.en)}</p></li>`; }).join("")}</ul>` : ""}
        ${s.next ? `<p class="cv-next"><b>Next time:</b> ${esc(s.next)}</p>` : ""}` : `<p class="note">The written summary couldn't be made this time, but your answers and corrections were saved to your mistake log.</p>`}
      ${pats.length ? `<h2 class="sech">Work on these</h2><ol class="cv-pats">${pats.map(patRow).join("")}</ol>` : ""}
      <div class="cv-again"><button class="btn" id="cv-new">Another conversation</button></div>`;
    $("#side").innerHTML = ""; $("#main").classList.remove("two");
    $("#cv-back").onclick = () => open();
    $("#cv-new").onclick = () => start(h.topic);
    $("#card").querySelectorAll("[data-line]").forEach(b => b.onclick = () => say(lines[+b.dataset.line], false));
    wirePatButtons($("#card"), pats);
  }
  // How answer speed and listening have moved over recent conversations: the confidence measures.
  function trend(h){
    const hs = st().hist.filter(x => x.avg && x.n >= 3), i = hs.indexOf(h), prev = hs.slice(i + 1, i + 6);
    if (i < 0 || prev.length < 2) return "";
    const pa = Math.round(prev.reduce((a, x) => a + x.avg, 0) / prev.length), pe = prev.filter(x => x.yn).map(x => x.ear / x.yn);
    const faster = h.avg < pa * .9, slower = h.avg > pa * 1.15, earNow = h.yn ? h.ear / h.yn : null, earBefore = pe.length ? pe.reduce((a, b) => a + b, 0) / pe.length : null;
    const bits = [];
    bits.push(faster ? `You answered faster than in your last few conversations (${fmtSecs(h.avg)} against ${fmtSecs(pa)}).` : slower ? `Answers took a little longer than usual (${fmtSecs(h.avg)} against ${fmtSecs(pa)}); harder topics do that.` : `Answer speed is steady at about ${fmtSecs(h.avg)}.`);
    if (earNow != null && earBefore != null) bits.push(earNow > earBefore + .1 ? "You understood more by ear than before." : earNow < earBefore - .15 ? "You needed the text more often this time." : "");
    return `<p class="cv-trend">${bits.filter(Boolean).map(esc).join(" ")}</p>`;
  }

  function stop(keepScreen){
    stopTimer();
    if (abort) { try { abort.abort(); } catch(e){} abort = null; }
    if (C) C.busy = false;
    try { const d = A.dict; if (d && d.active && d.active()) d.stop().catch(()=>{}); } catch(e){}
    if (!keepScreen) try { A.stopAudio && A.stopAudio(); } catch(e){}
  }
  function summary(){ const c = st(); return {resume: !!(c.cur && c.cur.turns && c.cur.turns.length), patterns: Object.keys(c.log).length, last: c.hist[0] || null}; }

  // styles
  document.head.insertAdjacentHTML("beforeend", `<style id="convo-css">
.cv-h1jp{font-family:var(--jp);font-size:.6em;font-weight:400;color:var(--mute);margin-left:6px}
.cv-off{border:1.5px solid var(--line);border-left:5px solid var(--shu);border-radius:12px;padding:12px 14px;margin:12px 0;background:var(--bg)}.cv-off p{margin:6px 0 10px}
.cv-topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.cv-topic{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:10px 12px;border:1.5px solid var(--line);border-left:5px solid var(--ai);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit;cursor:pointer;transition:transform .09s ease-out}
.cv-topic:active{transform:scale(.97)}.cv-topic b{font-size:15.5px}.cv-topic span{font-size:13px;color:var(--mute);line-height:1.35}.cv-topic.rp{border-left-color:var(--shu)}
.cv-own{display:flex;gap:8px;margin-top:10px}.cv-own input{flex:1;min-width:0;font:inherit;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
.cv-sets{display:grid;gap:10px}.cv-sets>div{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.cv-sets>div>span{font-weight:600}
.cv-segs{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden}
.cv-seg{font:inherit;font-size:14px;padding:7px 11px;border:0;border-left:1.5px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}.cv-seg:first-child{border-left:0}
.cv-seg.on{background:var(--ai);color:var(--on-ai);font-weight:700}
.cv-pats{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cv-pat{border:1.5px solid var(--line);border-left:5px solid var(--shu);border-radius:12px;padding:10px 12px;background:var(--bg)}
.cv-pat-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.cv-n{font-family:var(--lat);font-weight:700;color:var(--shu);min-width:2.2em}
.cv-l{margin-left:auto;font-size:12px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}
.cv-pat-ex{margin:6px 0;font-size:15px}.cv-pat-ex s,.cv-sm s,.cv-fx s{color:var(--shu);text-decoration-color:var(--shu)}
.cv-pat-b{display:flex;flex-wrap:wrap;gap:6px}.cv-pat-b .chip{cursor:pointer;font:inherit;font-size:13px}
.cv-hist{list-style:none;margin:0;padding:0;display:grid;gap:6px}.cv-hist button{width:100%;text-align:left;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit;cursor:pointer}.cv-hist span{font-size:13px;color:var(--mute)}
/* chat */
body.focus #card:has(.cv-log){display:flex;flex-direction:column;min-height:calc(100dvh - 24px)}
.cv-bar{position:sticky;top:0;z-index:3;background:var(--bg)}
.cv-ttl{flex:1;text-align:center;font-size:15px}.cv-ttl span{font-family:var(--jp);color:var(--ai);font-weight:700}
.cv-fin{font:inherit;font-weight:700;font-size:14px;padding:6px 12px;border-radius:8px;border:1.5px solid var(--ai);background:var(--bg);color:var(--ai);cursor:pointer}
.cv-log{flex:1;display:flex;flex-direction:column;gap:10px;padding:10px 0 14px}
.cv-msg{max-width:92%;border-radius:14px;padding:10px 12px;animation:cvin .25s ease-out}
@keyframes cvin{from{opacity:0;transform:translateY(8px)}}
.cv-msg.y{align-self:flex-start;background:var(--bg);border:1.5px solid var(--line);border-top-left-radius:4px}
.cv-msg.y.last{border-color:var(--ai);box-shadow:0 0 0 3px color-mix(in srgb,var(--ai) 14%,transparent)}
.cv-msg.u{align-self:flex-end;display:flex;flex-direction:column;align-items:flex-end;gap:6px;padding:0;background:none}
.cv-you{background:var(--ai);color:var(--on-ai);border-radius:14px;border-top-right-radius:4px;padding:9px 12px;font-family:var(--jp);font-size:17px;line-height:1.5;white-space:pre-wrap;word-break:break-word}
.cv-mh{display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap}
.cv-mh .who{padding:2px 8px;border-radius:5px;font-size:11.5px;font-weight:700;color:#fff;background:#a8296a}
.cv-tb{font:inherit;font-size:13px;font-weight:600;min-width:34px;height:30px;padding:0 9px;border-radius:8px;border:1.5px solid var(--ai);background:var(--bg);color:var(--ai);cursor:pointer;flex:none}
.cv-tb:active{transform:scale(.94)}.cv-show{border-color:var(--shu);color:var(--shu)}
.cv-jp{font-family:var(--jp);font-size:19px;line-height:1.9}.cv-jp rt{font-size:.5em;color:var(--mute)}
.cv-en{margin-top:4px;font-size:14px;color:var(--mute)}.cv-en summary{cursor:pointer;font-weight:600;width:max-content}.cv-en p{margin:4px 0 0}
.cv-hid{display:flex;gap:6px;padding:8px 0 4px}.cv-hid i{height:10px;border-radius:5px;background:var(--line);flex:1;max-width:60px}.cv-hid i:nth-child(2n){max-width:38px}
.cv-ng{margin:8px 0 0;font-size:13.5px;border-left:3px solid var(--shu);padding-left:8px}
.cv-chk{max-width:100%;border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--bg);font-size:14.5px;text-align:left;animation:cvin .3s ease-out}
.cv-chk.ok{border-color:var(--ok)}.cv-chk.fix{border-color:var(--shu);border-left-width:5px}.cv-chk.say{border-color:var(--amber);border-left-width:5px}
.cv-chk.wait{color:var(--mute);display:flex;align-items:center;gap:8px}
.cv-ck{display:block;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--mute);margin-bottom:4px}.cv-chk.ok .cv-ck{color:var(--ok);font-size:13px}.cv-chk.fix .cv-ck{color:var(--shu)}
.cv-fx{display:flex;align-items:flex-start;gap:8px;padding:4px 0}.cv-fx+.cv-fx{border-top:1px solid var(--line);padding-top:8px}.cv-fx>div{flex:1;font-family:var(--jp);font-size:16px;line-height:1.8}
.cv-fx p{margin:2px 0 0;font-family:var(--lat);font-size:14px;line-height:1.4;color:var(--mute)}.cv-key{display:inline-block;margin-left:4px;font-size:12px;font-weight:600;color:var(--shu)}
.cv-mn{font-family:var(--lat);font-size:13px;color:var(--mute)}
.cv-dots{display:inline-flex;gap:4px}.cv-dots i{width:7px;height:7px;border-radius:2px;background:var(--ai);animation:cvdot 1s infinite ease-in-out}.cv-dots i:nth-child(2){animation-delay:.15s}.cv-dots i:nth-child(3){animation-delay:.3s}
@keyframes cvdot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
.cv-msg.typing{display:flex;align-items:center;gap:10px;color:var(--mute);font-size:14px}
/* composer */
.cv-comp{position:sticky;bottom:0;z-index:3;background:var(--bg);border-top:3px solid var(--ai);padding:10px 0 calc(10px + env(safe-area-inset-bottom));display:grid;gap:8px}
.cv-timer{position:relative;height:22px;border-radius:6px;background:var(--board);overflow:hidden}
.cv-timer i{position:absolute;left:0;top:0;bottom:0;background:var(--amber);opacity:.85}
.cv-timer span{position:relative;display:block;text-align:center;font-size:12.5px;font-weight:700;line-height:22px;color:#fff;font-family:var(--lat);text-shadow:0 1px 2px rgba(0,0,0,.6)}
.cv-timer.out{background:color-mix(in srgb,var(--ai) 30%,var(--board))}
.cv-help{border:1.5px solid var(--amber);border-radius:12px;padding:8px 10px;display:grid;gap:6px;animation:cvin .25s ease-out}
.cv-hp{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}.cv-hl{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--mute);min-width:72px;padding-top:4px}
.cv-hw{font-family:var(--jp);font-size:15.5px;background:var(--panel);border-radius:6px;padding:2px 8px}.cv-hw em,.cv-hs em{font-style:normal;font-family:var(--lat);font-size:13px;color:var(--mute);margin-left:4px}
.cv-hs{flex:1;font-family:var(--jp);font-size:16px;line-height:1.8}.cv-hs em{display:block;margin:0}.cv-hn{margin:0;font-size:13.5px;color:var(--mute)}
.cv-in{position:relative}.cv-in textarea{width:100%;box-sizing:border-box;font-family:var(--jp);font-size:17px;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);resize:none}
.cv-in textarea:focus{outline:none;border-color:var(--ai)}.cv-in .ghost{font-size:14px;color:var(--mute);min-height:0;padding:2px 4px 0}
.cv-row{display:flex;align-items:center;gap:8px}.cv-row .mic{width:52px;height:52px;flex:none;border-radius:50%;display:grid;place-items:center;border:0;cursor:pointer}
.cv-row .mic svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round}.cv-row .mic.on{animation:cvpulse 1.2s infinite}
@keyframes cvpulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--shu) 60%,transparent)}100%{box-shadow:0 0 0 14px transparent}}
.cv-ml{flex:1;font-size:13px;color:var(--mute);line-height:1.3}
.cv-helpb{font:inherit;font-weight:700;font-size:14px;height:44px;padding:0 14px;border-radius:10px;border:1.5px solid var(--amber);background:var(--bg);color:var(--ink);cursor:pointer}
.cv-send{height:44px;padding:0 18px}
/* summary */
.cv-board{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:var(--board);border-radius:14px;padding:10px;margin:10px 0}
.cv-board>div{background:var(--flap);border-radius:8px;padding:8px 4px;text-align:center}.cv-board b{display:block;font-family:var(--lat);font-size:20px;color:var(--amber);font-variant-numeric:tabular-nums}.cv-board span{font-size:11.5px;color:#c9ced4;line-height:1.2;display:block}
@media(max-width:420px){.cv-board{grid-template-columns:repeat(2,1fr)}}
.cv-trend{font-size:14.5px;border-left:3px solid var(--ai);padding-left:10px}
.cv-well{border:1.5px solid var(--ok);border-radius:12px;padding:8px 12px;background:var(--ai-soft)}.cv-well .cv-ck{color:var(--ok)}.cv-well p{margin:0}
.cv-sm{margin:0;padding-left:22px;display:grid;gap:8px}.cv-sm li>p:first-of-type{margin:0;font-family:var(--jp);font-size:16.5px;line-height:1.9}.cv-sm .note{margin:0}.cv-sm .cv-tb{vertical-align:middle}
.cv-next{border-left:3px solid var(--shu);padding-left:10px}.cv-again{margin:18px 0 8px}
</style>`);

  // Used by the quick-response drill: Claude checks one spoken answer, and any fix joins the mistake log. Resolves null when Claude isn't available.
  async function checkOne(q, said){
    if (!await getSample()) return null;
    const v = await ask(`You are a Japanese teacher. David (Minna no Nihongo lesson ${lessonN()}, aiming for JLPT N5 then N4) is doing a quick-response drill: he hears a question and answers out loud within a few seconds. His answer was captured by voice typing.
Question: ${JP_plain(q)}
His answer: ${JSON.stringify(said)}

Return only one JSON object: {"ok": true if the answer is correct, natural enough and fits the question, "better": "if ok but stiff or very short: one slightly fuller natural version, otherwise empty", "fixes": [{"wrong": "the exact part that is wrong", "right": "the corrected sentence (reading in square brackets straight after every word with kanji)", "why": "plain English, at most 20 words", "cat": "particle | verb-form | tense | politeness | word-choice | word-order | vocab | other", "key": "a short reusable English label for this kind of mistake", "gid": "the id from the grammar list, or null"}]}
At most 2 fixes, particles and verb forms first. Ignore punctuation, kana instead of kanji, and homophones from voice typing. Short answers are fine in speech. No romaji.
Grammar list (id: pattern (meaning)):
${grammarList()}`);
    const ch = clean(Object.assign({}, v, {english_input: false})); logMistakes(ch); save(); return ch;
  }
  // "Ask Claude why" on any exercise: is the answer acceptable, and if not, what went wrong. Resolves null without Claude.
  async function askWhy(a){
    if (!await getSample()) return null;
    const v = await ask(`You are a kind, precise Japanese teacher. David (English speaker, Minna no Nihongo lesson ${lessonN()}, aiming for JLPT N5 then N4) did an exercise and wants to know why his answer was marked wrong.
Exercise: ${a.task || "Japanese practice"}
English or instruction: ${a.en || ""}
The app's answer: ${JP_plain(a.target)}
His answer (often from voice typing): ${JSON.stringify(a.said)}

Decide whether his answer is also correct for this exercise: natural Japanese with the same meaning, a synonym, or another valid wording. The app only knows one answer, so accept real alternatives. Don't accept a wrong particle, tense or form.
Be specific to his sentence: quote the exact words he used. Never say only that the app's answer is different.
Return only one JSON object: {"ok": true or false, "why": "plain English, 1 or 2 short sentences: the main thing. If ok: how it differs from the app's answer", "says": "if wrong: what his sentence would actually mean to a Japanese listener, or why they couldn't make sense of it. Otherwise empty", "points": ["if wrong: one entry per mistake, most important first, at most 4. Each names what he wrote, what it should be, and the grammar rule behind it, in 1 or 2 short sentences"], "better": "if wrong: the smallest correction of HIS sentence that makes it natural, with the reading in square brackets straight after every word with kanji; otherwise empty", "tip": "if wrong: one short way to get this right next time, such as an order to build the sentence in; otherwise empty"}
Ignore punctuation, kana instead of kanji, and same-sounding kanji. No romaji.`);
    return v && typeof v === "object" ? { ok: !!v.ok, why: String(v.why || ""), better: String(v.better || ""), says: String(v.says || ""), tip: String(v.tip || ""), points: Array.isArray(v.points) ? v.points.map(String).filter(Boolean).slice(0, 4) : [] } : null;
  }
  window.CONVO = { askWhy, checkOne, open, stop, summary, start, _set: o => { sample = o; sampleTried = true; } };
})();
