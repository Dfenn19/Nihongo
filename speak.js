/* Speaking drills: make new sentences from a pattern (substitution drills), answer questions in your
   own words (only the grammar point is checked), and short role-play missions.
   Uses the main app through window.APP; the microphone fills the #ans box (wired in index.html). */
(function () {
  "use strict";
  const A = window.APP;
  if (!A) return;
  const { $, esc, ruby, JP } = A;
  let SD = null, SS = null;
  const load = () => SD ? Promise.resolve(SD) : fetch("speak.json").then(r => r.json()).then(d => (SD = d));
  const prog = () => { const S = A.S; if (!S.sp || typeof S.sp !== "object") S.sp = {}; return S.sp; };
  const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const lessonNow = () => +A.S.set.lesson || 35;

  // The drill to suggest today: one from your class level you haven't done lately.
  function suggest() {
    if (!SD) return null;
    const P = prog(), t = A.rollDay(), L = lessonNow();
    const pool = SD.sub.filter(d => d.l <= L).map(d => ({ d, w: (P[d.id] ? (t - P[d.id].d) + (100 - P[d.id].b) / 20 : 50) + (d.l >= L - 6 ? 6 : 0) + Math.random() }));
    pool.sort((a, b) => b.w - a.w);
    return pool[0] ? pool[0].d : SD.sub[0];
  }
  function summary() {
    if (!SD) { load().catch(() => {}); return { title: "Speaking drill", sub: "Make new sentences out loud from a pattern" }; }
    const d = suggest();
    return { title: "Speaking: " + JP.plain(d.pat), sub: `${d.t} · 5 sentences, said out loud`, id: d.id };
  }

  // ---------- home ----------
  function open(startNow, section) {
    $("#card").innerHTML = `<p class="hint">Loading…</p>`; $("#side").innerHTML = "";
    load().then(() => { if (startNow) return runSub(suggest()); home(section); }).catch(() => { $("#card").innerHTML = `<p class="hint">Couldn't load the speaking drills. Open the app once while online.</p>`; });
  }
  function home(section) {
    SS = null; A.focus(false);
    const P = prog(), L = lessonNow();
    const badge = id => P[id] ? `<span class="due" style="background:var(--ai-soft);color:var(--ai)">best ${P[id].b}%</span>` : "";
    $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">Speaking</h1>
      <p class="lede">Speak first, then check. Use the red microphone, or your keyboard's microphone with the Japanese keyboard.</p>
      <h2 class="sech" id="sp-sub">Substitution drills</h2><p class="note">Turn the cue words into a sentence with the pattern, then say it. Lessons up to ${L}.</p>
      <div class="hub">${SD.sub.filter(d => d.l <= L).map(d => `<button class="hubc" data-sub="${d.id}"><span class="gl" style="font-size:15px">${d.l}</span><span><b lang="ja">${esc(JP.plain(d.pat))}</b><span>${esc(d.t)}</span>${badge(d.id)}</span></button>`).join("")}</div>
      <h2 class="sech" id="sp-qa">Answer out loud</h2><p class="note">You hear a question and answer it about yourself. Only the grammar point is checked, so any true answer works.</p>
      <div class="hub"><button class="hubc pri" id="qa-go"><span class="gl">問</span><span><b>8 questions</b><span>Mixed questions up to lesson ${L}</span>${badge("qa")}</span></button></div>
      <h2 class="sech" id="sp-mis">Missions</h2><p class="note">Role-plays for travel in Japan. The other person speaks; you reply.</p>
      <div class="hub">${SD.mis.map(m => `<button class="hubc" data-mis="${m.id}"><span class="gl">旅</span><span><b>${esc(m.t)}</b>${ruby(m.jp)}${badge(m.id)}</span></button>`).join("")}</div>`;
    $("#card").querySelectorAll("[data-sub]").forEach(b => b.onclick = () => runSub(SD.sub.find(d => d.id === b.dataset.sub)));
    $("#card").querySelectorAll("[data-mis]").forEach(b => b.onclick = () => runMis(SD.mis.find(m => m.id === b.dataset.mis)));
    $("#qa-go").onclick = runQA;
    if (section) { const t = $("#sp-" + section); if (t) setTimeout(() => window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70 }), 30); }
  }

  // ---------- sessions ----------
  function begin(kind, id, steps, title) { SS = { kind, id, steps, i: 0, scores: [], xp: 0, title, res: null }; A.focus(true); render(); }
  function runSub(d) { begin("sub", d.id, [{ t: "intro", d }, ...A.shuffle(d.items.slice()).map(it => ({ t: "say", d, it }))], JP.plain(d.pat)); }
  function runQA() { const L = lessonNow(); begin("qa", "qa", A.shuffle(SD.qa.filter(q => q.l <= L)).slice(0, 8).map(q => ({ t: "qa", q })), "Answer out loud"); }
  function runMis(m) { begin("mis", m.id, m.turns.map(tn => ({ t: "mis", m, tn })), m.t); }

  function bar() { const n = SS.steps.length; return `<div class="lx-bar"><button class="lx-x" id="sp-x" aria-label="Stop">✕</button><div class="lx-prog"><i style="width:${Math.round(100 * SS.i / n)}%"></i></div><span class="lx-combo">${Math.min(SS.i + 1, n)}/${n}</span></div>`; }
  function answerBox() {
    const dict = A.dict;
    return `<div class="paper"><label for="ans" class="note" style="padding:0 4px">Your answer</label><textarea id="ans" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="話してください…"></textarea><div class="ghost" id="ghost"></div></div>
      <div class="row"><button class="mic" id="mic" aria-label="Speak your answer" ${dict ? "" : "hidden"}>${MIC}</button><span class="miclabel">${dict ? "Tap the red button, speak, then Check." : "Use your keyboard's microphone with the Japanese keyboard."}</span></div>
      <div class="row"><button class="btn" id="sp-check">Check</button><button class="btn ghostb" id="sp-skip">Show answer</button></div>`;
  }
  function render() {
    const s = SS.steps[SS.i];
    if (!s) return finish();
    let body = "";
    if (s.t === "intro") {
      body = `<span class="lx-kind">Substitution drill · lesson ${s.d.l}</span><p class="lx-intro pat" style="font-size:clamp(24px,5vw,32px);font-weight:900;margin:4px 0" lang="ja">${ruby(s.d.pat)}</p><p class="lx-en">${esc(s.d.t)}</p>
        <h4 style="margin:12px 0 4px;font-size:14px;color:var(--mute)">Example</h4><ul class="lx-ex"><li><div class="jp" lang="ja">${ruby(s.d.ex[0])}</div><div class="e">${esc(s.d.ex[1])}</div><button class="lx-play" id="sp-ex">▶ Play</button></li></ul>
        <p class="lx-note">You'll get cue words like 「${ruby(s.d.items[0].cue)}」. Build the full sentence with the pattern and say it out loud, then check.</p>
        <button class="lx-go next" id="sp-next" style="margin-top:14px">Start →</button>`;
    } else if (s.t === "say") {
      body = `<span class="lx-kind">Say it · ${esc(JP.plain(s.d.pat))}</span><p class="lx-ask">Make a sentence from these words:</p><p class="lx-q" lang="ja" style="font-weight:800">${ruby(s.it.cue)}</p><p class="lx-en">${esc(s.it.en)}</p>` + (SS.res ? resultHTML(s) : answerBox());
    } else if (s.t === "qa") {
      body = `<span class="lx-kind">Answer out loud</span><p class="lx-ask">Listen to the question and answer it about yourself.</p>
        <button class="lx-play lx-big" id="sp-say">▶ Play the question</button><button class="lx-play" id="sp-slow">Slow</button>
        <details class="fold" ${SS.res ? "open" : ""}><summary>Show the question</summary><p class="lx-q" lang="ja" style="font-size:22px">${ruby(s.q.q)}</p><p class="lx-en">${esc(s.q.en)}</p></details>` + (SS.res ? resultHTML(s) : answerBox());
    } else {
      body = `<span class="lx-kind">${esc(s.m.t)} · ${SS.i + 1} of ${SS.steps.length}</span>
        <div class="lx-fb" style="background:var(--panel);border:0;margin-top:4px"><span class="lab" style="margin-top:0">They say</span><p class="sent" lang="ja">${ruby(s.tn.npc)}</p><p class="note" style="margin:0">${SS.res || A.S.set.furi ? esc(s.tn.en) : ""}</p><button class="lx-play" id="sp-say">▶ Play</button><button class="lx-play" id="sp-slow">Slow</button></div>
        <p class="lx-ask" style="margin-top:12px"><b>Your turn:</b> ${esc(s.tn.task)}</p>` + (SS.res ? resultHTML(s) : answerBox());
    }
    $("#card").innerHTML = bar() + body;
    $("#sp-x").onclick = () => finish(true);
    wire(s);
  }
  function resultHTML(s) {
    const r = SS.res, model = s.t === "say" ? s.it.a : s.t === "qa" ? s.q.m : s.tn.m;
    const ok = r.ok, heard = r.said ? `<p class="said">You said: <b lang="ja">${esc(r.said)}</b></p>` : "";
    const what = s.t === "say" ? (ok ? (r.pct >= 100 ? r.note ? "That's right." : "That's the sentence." : "Almost. Check the underlined part, then listen and say it again.") : r.said ? "The underlined parts were missing or different." : "Here's the sentence.")
      : ok ? `You used ${esc(s.t === "qa" ? s.q.kn : "what was needed")}.` : r.said ? `The answer needed ${s.t === "qa" ? esc(s.q.kn) : "something like the example below"}.` : "Here's one way to say it.";
    let modelHTML = ruby(model);
    if (s.t === "say" && r.check && r.said) modelHTML = r.check.units.map((u, i) => { const h = u.r ? `<ruby>${esc(u.t)}<rt>${esc(u.r)}</rt></ruby>` : esc(u.t); return r.check.marks[i] === "miss" ? `<span class="x" style="color:var(--shu);text-decoration:underline wavy">${h}</span>` : h; }).join("");
    return `<div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? (r.pct !== undefined ? r.pct >= 100 ? `正解！ ${r.pct}%` : `Nearly · ${r.pct}%` : "正解！ Good answer") : r.said ? (r.pct !== undefined ? `${r.pct}% · try once more` : "Not quite") : "Answer"}</h3>${heard}<p class="what">${what}</p>
      ${whyOf(s)}<span class="lab ls">${s.t === "say" ? "The sentence" : "An example answer"}</span><p class="sent" lang="ja">${modelHTML}</p><button class="lx-play" id="sp-model">▶ Hear it</button>
      ${(!ok || r.pct < 100) && r.said ? `<button class="lx-play" id="sp-retry">Try again</button>` : ""}</div><button class="lx-go next" id="sp-next">${SS.i + 1 < SS.steps.length ? "Next →" : "Finish"}</button>`;
  }
  // Why the answer wasn't right: worked out for drills; the pattern needed for open answers.
  function whyOf(s) {
    const r = SS.res; if (r.note) return `<div class="why good"><p>${r.note}</p></div>`;
    if (!window.EXPLAIN || !r.said || r.pct >= 100) return "";
    let l = []; try { if (s.t === "say") l = EXPLAIN.typed(r.said, s.it.a, { en: s.it.en, pat: s.d.pat }); } catch (e) {}
    return EXPLAIN.html(l, { h: r.ok ? "What to fix" : "Why it's not right", ask: 1, target: s.t === "say" ? s.it.a : "", open: !r.ok });
  }
  function wire(s) {
    if (SS.res && window.EXPLAIN) EXPLAIN.wire($("#card"), { target: s.t === "say" ? s.it.a : s.t === "qa" ? s.q.m : s.tn.m, said: SS.res.said, en: s.t === "say" ? s.it.en : s.t === "qa" ? s.q.en : s.tn.task, task: s.t === "say" ? "Make a sentence with the pattern " + JP.plain(s.d.pat) + " from the cue words: " + s.it.cue : s.t === "qa" ? "Answer this question about yourself, any true answer is fine: " + JP.plain(s.q.q) : "Role-play. They said: " + JP.plain(s.tn.npc) + " The learner's task: " + s.tn.task }, null);
    const say = $("#sp-say"), slow = $("#sp-slow"), ex = $("#sp-ex");
    const qText = s.t === "qa" ? s.q.q : s.t === "mis" ? s.tn.npc : null;
    if (say) say.onclick = () => A.speak(qText, false, null, s.t === "mis" ? { who: "女" } : undefined);
    if (slow) slow.onclick = () => A.speak(qText, true);
    if (ex) ex.onclick = () => A.speak(s.d.ex[0]);
    const nx = $("#sp-next"); if (nx) nx.onclick = () => { SS.i++; SS.res = null; render(); window.scrollTo({ top: 0 }); };
    const md = $("#sp-model"); if (md) md.onclick = () => A.speak(s.t === "say" ? s.it.a : s.t === "qa" ? s.q.m : s.tn.m);
    const rt = $("#sp-retry"); if (rt) rt.onclick = () => { SS.res = null; render(); };
    const mic = $("#mic"); if (mic) mic.onclick = () => { const d = A.dict; if (!d) return; if (d.active()) d.stop().catch(() => {}); else d.start({ language: "ja" }).catch(() => A.toast("The microphone didn't start. Use your keyboard's microphone instead.")); };
    const ck = $("#sp-check"); if (ck) ck.onclick = () => check(s, false);
    const sk = $("#sp-skip"); if (sk) sk.onclick = () => check(s, true);
    const ans = $("#ans"); if (ans) ans.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); check(s, false); } });
    if (!SS.res && qText && A.S.set.autoplay !== false && !s.played) { s.played = 1; setTimeout(() => A.speak(qText, false, null, s.t === "mis" ? { who: "女" } : undefined), 250); }
  }
  async function check(s, giveUp) {
    const d = A.dict; if (d && d.active()) { try { await d.stop(); } catch (e) {} }
    const said = giveUp ? "" : ($("#ans").value || "").trim();
    let ok = false, pct, chk = null, note = "";
    if (s.t === "say") { chk = JP.check(said, s.it.a); pct = Math.round(100 * chk.score); ok = !!said && chk.score >= .75;
      // Another wording that is just as right counts in full, with a note.
      if (said && pct < 100 && window.EXPLAIN) try { const l = EXPLAIN.typed(said, s.it.a, { en: s.it.en }); if (l.length && l.every(x => x.ok || x.soft)) { ok = true; pct = 100; note = l.map(x => x.t).join(" "); chk = null; } } catch (e) {} }
    else { const key = new RegExp(s.t === "qa" ? s.q.key : s.tn.key); const n = JP.normRec(said); ok = !!said && n.length >= 2 && key.test(n); }
    const first = SS.scores[SS.i] === undefined;
    SS.scores[SS.i] = Math.max(SS.scores[SS.i] || 0, ok ? (pct !== undefined ? pct / 100 : 1) : (pct || 0) / 100 * .7);
    if (first && said && s.t === "say" && pct < 100 && window.MINE && window.EXPLAIN) try { MINE.log(MINE.tagsOf(EXPLAIN.typed(said, s.it.a, { en: s.it.en, pat: s.d.pat })), { said, target: s.it.a, en: s.it.en }); } catch (e) {}
    SS.res = { said, ok, pct, check: chk, note };
    if (said || giveUp) {
      const xp = ok ? (first ? 5 : 2) : 1; SS.xp += xp; A.addXP(xp); A.logActivity("sp", ok ? 1 : 0, 1);
      try { navigator.vibrate && navigator.vibrate(ok ? 25 : [50, 60, 50]); } catch (e) {}
    }
    render();
    if (A.S.set.autoplay !== false) setTimeout(() => A.speak(s.t === "say" ? s.it.a : s.t === "qa" ? s.q.m : s.tn.m), 300);
    const f = $(".lx-fb.ok, .lx-fb.no"); if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function finish(early) {
    const s = SS; SS = null; A.focus(false);
    const scored = s ? s.scores.filter(x => x !== undefined) : [];
    if (!s || (early && !scored.length)) return A.route === "speak" ? home() : A.back();
    const avg = scored.length ? Math.round(100 * scored.reduce((a, b) => a + b, 0) / scored.length) : 0;
    const P = prog(), p = P[s.id] = P[s.id] || { n: 0, b: 0, d: 0 }; p.n++; p.b = Math.max(p.b, avg); p.d = A.rollDay();
    if (A.planEvent) A.planEvent({ type: "speak" });
    A.save(["meta"]); A.renderStats();
    $("#card").innerHTML = `<div class="lx-end"><div class="lx-stars" style="color:var(--ok)">話</div><h2 style="margin:4px 0">${esc(s.title)}: done</h2>
      <p>${avg >= 90 ? "すごい！ That sounded great." : avg >= 70 ? "よくできました！ Nearly all of it." : "がんばりましたね！ Do it again tomorrow and it'll come easier."}</p>
      <div class="lx-tiles"><div><b>${avg}%</b><span>average</span></div><div><b>${scored.length}</b><span>answered</span></div><div><b>+${s.xp}</b><span>XP</span></div></div>
      <div class="lx-row"><button class="pri" id="sp-again">Again</button><button id="sp-home">All drills</button><button id="sp-done">Done</button></div></div>`;
    $("#sp-again").onclick = () => s.kind === "sub" ? runSub(SD.sub.find(d => d.id === s.id)) : s.kind === "qa" ? runQA() : runMis(SD.mis.find(m => m.id === s.id));
    $("#sp-home").onclick = () => { A.setRoute("speak"); home(); };
    $("#sp-done").onclick = () => A.back();
  }
  function stop() { const d = A.dict; if (SS && d && d.active()) d.stop().catch(() => {}); SS = null; }
  window.SPEAK = { open, summary, stop, _load: load, _data: () => SD, run: id => load().then(() => runSub(SD.sub.find(d => d.id === id) || suggest())) };
})();
