/* Two drills for being put on the spot.
   QUICK: a recorded question at natural speed, a countdown, and the time until you start talking. The answer is checked for the form
   the question needs; in the Claude version Claude corrects it too.
   DICTATE: the recorded two-voice conversations, line by line. You type what you hear and see which kinds of sound you miss. */
(function () {
  "use strict";
  const A = window.APP; if (!A) return;
  const { $, esc, ruby, JP } = A, now = () => performance.now();
  const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const s1 = ms => (ms / 1000).toFixed(1) + " s", median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const stopMic = async () => { const d = A.dict; if (d && d.active && d.active()) { try { await d.stop(); } catch (e) {} } };
  const bar = (i, n) => `<div class="lx-bar"><button class="lx-x" id="dr-x" aria-label="Stop">✕</button><div class="lx-prog"><i style="width:${Math.round(100 * i / n)}%"></i></div><span class="lx-combo">${Math.min(i + 1, n)}/${n}</span></div>`;
  const segs = (id, cur, opts) => `<div class="in-segs" role="group" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`;
  const wireSegs = (id, f) => $("#" + id).querySelectorAll("button").forEach(b => b.onclick = () => { $("#" + id).querySelectorAll("button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); f(b.dataset.v); });
  const wait = f => f().catch(() => { $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><p class="hint">Couldn't load this drill. Open the app once while online, then try again.</p>`; });
  const dl = (u, o) => { let p = null; return () => p || (p = fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); }).then(o || (x => x)).catch(e => { p = null; throw e; })); };

  // ================= quick response =================
  const Q = (() => {
    const load = dl("quick.json", d => d.map((q, i) => Object.assign(q, { who: i % 2 ? "女" : "男", mwho: i % 2 ? "男" : "女" })));
    let R = null, raf = 0, quiet = 0, seq = 0, noMic = false;
    const st = () => A.S.qr, useAI = () => { try { return localStorage.getItem("jp-qr-ai") !== "0"; } catch (e) { return true; } }, inClaude = !window.APP_STANDALONE;
    const line = () => { const h = st().hist, l = h[h.length - 1]; return l ? `Answer out loud against the clock. Last round: ${s1(l.med)} to start talking, ${l.ok} of ${l.n} right.` : "Hear a question, answer out loud before the clock runs out"; };
    function choose(all) {
      const seen = st().seen, t = A.rollDay(), L = +A.S.set.lesson || 35;
      return all.filter(q => q.l <= L).map(q => { const s = seen[q.id]; return { q, w: (!s ? 30 : s.miss ? 60 : Math.min(28, t - s.d)) + Math.random() * 25 }; }).sort((a, b) => b.w - a.w).slice(0, 10).map(x => x.q);
    }
    function open() { stop(); return wait(async () => { await load(); home(); }); }
    function home() {
      A.focus(false); const c = st(), h = c.hist.slice(-12), last = h[h.length - 1], mx = Math.max(1, ...h.map(x => x.med), c.t * 1000), seen = Object.values(c.seen), miss = seen.filter(x => x.miss).length;
      $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">Quick response</h1><p class="lede">You hear a question once, at natural speed. Start answering out loud before the clock runs out. Short answers are fine.</p>
        <button class="btn dr-go" id="qr-go">Start 10 questions</button>
        <h2 class="sech">Time to start talking</h2>${segs("qr-t", c.t, [[8, "8 seconds"], [5, "5 seconds"], [3, "3 seconds"]])}
        ${inClaude ? `<label class="dr-ck"><input type="checkbox" id="qr-ai" ${useAI() ? "checked" : ""}> Have Claude correct my answers</label>` : `<p class="note">Here the app checks that your answer has the form the question needs. In the Claude version, Claude also corrects particles and grammar.</p>`}
        ${h.length ? `<h2 class="sech">Your last ${h.length === 1 ? "round" : h.length + " rounds"}</h2><div class="dr-hist" role="img" aria-label="Median response time by round: ${h.map(x => s1(x.med)).join(", ")}">${h.map((x, i) => `<div><b>${i === h.length - 1 || h.length < 7 ? s1(x.med) : ""}</b><i style="height:${Math.max(4, Math.round(90 * x.med / mx))}px"></i></div>`).join("")}</div><p class="note">Median time before you started talking. ${last.on} of ${last.n} were on time last round, and ${last.ok} had the right form.${miss ? ` ${miss} missed question${miss === 1 ? "" : "s"} will come back first.` : ""}</p>` : ""}`;
      $("#side").innerHTML = ""; $("#main").classList.remove("two");
      $("#qr-go").onclick = () => start(); wireSegs("qr-t", v => { c.t = +v; A.save(["meta"]); });
      if ($("#qr-ai")) $("#qr-ai").onchange = e => { try { localStorage.setItem("jp-qr-ai", e.target.checked ? "1" : "0"); } catch (x) {} };
    }
    function start(list) { return wait(async () => { const all = await load(); R = { qs: list || choose(all), i: 0, out: [], t: st().t, redo: !!list }; noMic = false; A.focus(true); ask(); }); }
    function ask() {
      const q = R.qs[R.i], my = ++seq; if (!q) return finish(); clear();
      R.first = 0; R.t0 = 0; R.late = false; R.phase = "listen"; R.heard = 0;
      const auto = A.dict && !noMic;
      $("#card").innerHTML = bar(R.i, R.qs.length) + `<div class="qr-board" id="qr-b"><small id="qr-s">Listen</small><div class="qr-n" id="qr-n" aria-live="off">${R.t.toFixed(1)}</div><div class="qr-l"><i id="qr-l"></i></div></div>
        <div class="paper"><label for="ans" class="note" style="padding:0 4px">Your answer</label><textarea id="ans" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${auto ? "話してください…" : "Answer with your keyboard's microphone"}"></textarea><div class="ghost" id="ghost"></div></div>
        <p class="qr-h" id="qr-h" hidden></p>
        <div class="row"><button class="mic" id="mic" aria-label="Speak your answer" ${A.dict ? "" : "hidden"}>${MIC}</button><span class="miclabel" id="miclabel">${auto ? "The microphone opens after the question" : A.dict ? "Tap to speak after the question" : ""}</span></div>
        <div class="row"><button class="btn" id="qr-ok">Done</button><button class="btn ghostb" id="qr-re">Hear it again</button><button class="btn ghostb" id="qr-sk">Show answer</button></div>`;
      $("#dr-x").onclick = () => finish(true); $("#qr-ok").onclick = () => check(false); $("#qr-sk").onclick = () => check(true);
      $("#qr-re").onclick = async () => { await stopMic(); if (my !== seq) return; A.speak(q.q, false, () => { if (my === seq && R && R.phase === "answer") openMic(my); }, { who: q.who, fail: () => {} }); };
      $("#mic").onclick = () => { const d = A.dict; if (!d) return; if (d.active()) return check(false); openMic(my, true); };
      const a = $("#ans"); a.addEventListener("input", () => { if (a.value) speechStart(); }); a.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); check(false); } });
      const go = () => { if (my === seq && R && R.phase === "listen") answer(my); };
      setTimeout(() => { if (my !== seq) return; A.speak(q.q, false, go, { who: q.who, fail: go }); }, 350);
      setTimeout(go, 14000); // never get stuck if the audio doesn't report its end
    }
    function openMic(my, tapped) {
      const d = A.dict; if (!d || (noMic && !tapped) || d.active()) return;
      d.start({ language: "ja" }).then(() => { if (my === seq && $("#miclabel")) $("#miclabel").textContent = "Listening. It checks by itself when you stop"; }).catch(() => { noMic = true; if (my === seq && $("#miclabel")) $("#miclabel").textContent = "Tap the red button to speak"; });
    }
    function answer(my) {
      R.phase = "answer"; R.t0 = now(); $("#qr-s").textContent = "Answer now"; $("#qr-b").classList.add("go"); buzz(15); openMic(my);
      const T = R.t * 1000, tick = () => { if (my !== seq || !R || R.phase !== "answer" || R.first) return; const el = now() - R.t0, left = T - el; $("#qr-n").textContent = Math.max(0, left / 1000).toFixed(1); $("#qr-l").style.width = Math.max(0, 100 * left / T) + "%";
        if (left <= 0) { late(); return; } raf = requestAnimationFrame(tick); }; tick();
    }
    function late() { R.late = true; $("#qr-b").classList.add("late"); $("#qr-s").textContent = "Take your time now"; const q = R.qs[R.i], h = $("#qr-h"); h.hidden = false; h.innerHTML = `One way to start: <b lang="ja">${ruby(q.m.split(/\s+/)[0].replace(/[。、]$/, ""))} …</b>`; }
    function speechStart() { if (!R || R.phase !== "answer" || R.first) return; R.first = Math.max(100, now() - R.t0); cancelAnimationFrame(raf); $("#qr-n").textContent = (R.first / 1000).toFixed(1); $("#qr-s").textContent = R.late ? "Started after" : "You started in"; if (!R.late) $("#qr-b").classList.add("hit"); }
    document.addEventListener("jp-heard", e => { if (!R || R.phase !== "answer" || !e.detail.text) return; speechStart(); clearTimeout(quiet); const my = seq; quiet = setTimeout(() => { if (my === seq && R && R.phase === "answer") check(false); }, e.detail.fin ? 1500 : 2600); });
    async function check(giveUp) {
      if (!R || R.phase === "result" || R.phase === "check") return; const my = seq, wasListen = R.phase === "listen", q = R.qs[R.i];
      if (wasListen && !giveUp && !($("#ans").value || "").trim()) return;
      R.phase = "check"; cancelAnimationFrame(raf); clearTimeout(quiet); const ghost = $("#ghost") ? $("#ghost").textContent : ""; await stopMic(); if (my !== seq || !R) return;
      const said = giveUp ? "" : ($("#ans").value || ghost || "").trim();
      if (!said && !giveUp) { R.phase = "answer"; $("#miclabel").textContent = "I didn't catch that. Tap the red button and say it again"; return; }
      A.stopAudio(); const n = JP.normRec(said), ok = !!said && n.length >= 2 && new RegExp(q.key).test(n), on = !!said && !!R.first && R.first <= R.t * 1000, sec = R.first ? Math.round(R.first / 100) / 10 : 0;
      R.phase = "result"; if (!R.again) { R.out.push({ q, ok, on, ms: said ? R.first : 0, said });
        const e = st().seen[q.id] = st().seen[q.id] || { n: 0, ok: 0, b: 0, d: 0, miss: 0 }; e.n++; if (ok) e.ok++; e.d = A.rollDay(); e.miss = ok && on ? 0 : 1; if (ok && sec && (!e.b || sec < e.b)) e.b = sec;
        A.addXP(ok ? (on ? 5 : 3) : 1); A.logActivity("qr", ok ? 1 : 0, 1, sec); A.save(["meta"]); }
      R.again = false; buzz(ok ? 25 : [40, 50, 40]); result(q, said, ok, on);
    }
    function result(q, said, ok, on) {
      const my = seq, ai = inClaude && useAI() && said && window.CONVO && CONVO.checkOne;
      $("#card").innerHTML = bar(R.i, R.qs.length) + `<div class="qr-board ${said ? (on ? "hit" : "late") : "late"}"><small>${said ? (on ? "On time" : "After the clock") : "No answer"}</small><div class="qr-n">${said && R.first ? (R.first / 1000).toFixed(1) : "–"}</div><span>${said ? "seconds to start talking" : "Have a look, then try it again"}</span></div>
        <div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? "正解！ Right form" : said ? "Check the form" : "Answer"}</h3><span class="lab">The question</span><p class="sent" lang="ja">${ruby(q.q)}</p><p class="note" style="margin:0">${esc(q.en)}</p>
        ${said ? `<p style="margin-top:8px">You said: <b lang="ja">${esc(said)}</b></p>` : ""}${!ok ? `<div class="why"><b class="why-h">Why it's not right</b><p>${esc(q.why || `It needs ${q.kn}.`)}</p></div>` : ""}<div id="qr-ai-out">${ai ? `<p class="note">Claude is checking your answer…</p>` : ""}</div>
        <span class="lab">One good answer</span><p class="sent" lang="ja">${ruby(q.m)}</p><p class="note" style="margin:0">${esc(q.me)}</p><button class="lx-play" id="qr-pq">▶ Question</button><button class="lx-play" id="qr-pm">▶ Answer</button><button class="lx-play" id="qr-ag">Try it again</button></div>
        <button class="lx-go next" id="qr-nx">${R.i + 1 < R.qs.length ? "Next question →" : "Finish"}</button>`;
      $("#dr-x").onclick = () => finish(true); $("#qr-pq").onclick = () => A.speak(q.q, false, null, { who: q.who }); $("#qr-pm").onclick = () => A.speak(q.m, false, null, { who: q.mwho });
      $("#qr-ag").onclick = () => { R.again = true; ask(); }; $("#qr-nx").onclick = () => { R.again = false; R.i++; ask(); scrollTo(0, 0); };
      if (!ok) A.speak(q.m, false, null, { who: q.mwho, fail: () => {} });
      if (ai) CONVO.checkOne(q.q, said).then(c => { const o = $("#qr-ai-out"); if (my !== seq || !o) return; if (!c) { o.innerHTML = ""; return; }
        if (c.fixes.length && ok) $(".lx-fb h3").textContent = c.fixes.length > 1 ? "Right form, two things to fix" : "Right form, one thing to fix";
        o.innerHTML = c.fixes.length ? c.fixes.map((f, i) => `<div class="qr-fx">${f.wrong ? `<s lang="ja">${esc(f.wrong)}</s> → ` : ""}<b lang="ja">${ruby(f.right)}</b> <button class="lx-play" data-fx="${i}" aria-label="Hear the corrected sentence">▶</button><p class="note" style="margin:0">${esc(f.why)}</p></div>`).join("") : `<p class="note"><b>Claude:</b> correct and natural.${c.better ? ` You could also say: <span lang="ja">${ruby(c.better)}</span>` : ""}</p>`;
        o.querySelectorAll("[data-fx]").forEach(b => b.onclick = () => A.speak(c.fixes[+b.dataset.fx].right, false, null, { who: "女" })); }).catch(() => { const o = $("#qr-ai-out"); if (my === seq && o) o.innerHTML = `<p class="note">Claude couldn't check this one.</p>`; });
    }
    function finish(early) {
      const r = R; clear(); stopMic(); A.stopAudio(); R = null; seq++; A.focus(false);
      if (!r || !r.out.length) return early && A.route !== "quick" ? A.back() : home();
      const n = r.out.length, ok = r.out.filter(o => o.ok).length, on = r.out.filter(o => o.on).length, ms = r.out.map(o => o.ms).filter(Boolean), med = Math.round(median(ms)), c = st(), prev = c.hist.filter(h => h.med).slice(-5), pm = prev.length ? median(prev.map(h => h.med)) : 0, bad = r.out.filter(o => !o.ok || !o.on);
      if (n >= 5 && !r.redo) { c.hist.push({ ts: Date.now(), d: A.rollDay(), n, ok, on, med, t: r.t }); c.hist = c.hist.slice(-80); if (A.planEvent) A.planEvent({ type: "speak" }); }
      A.save(["meta"]); A.renderStats();
      const next = r.t === 8 ? 5 : r.t === 5 ? 3 : 0, ready = next && n >= 8 && on / n >= .8 && ok / n >= .7;
      $("#card").innerHTML = `<h1 class="h1">Round done</h1><div class="in-board"><div><b>${med ? s1(med) : "–"}</b><span>to start talking</span></div><div><b>${on}/${n}</b><span>on time</span></div><div><b>${ok}/${n}</b><span>right form</span></div><div><b>${ms.length ? s1(Math.min(...ms)) : "–"}</b><span>fastest</span></div></div>
        ${med && pm ? `<p>${med < pm * .92 ? `Faster than your recent rounds, which had a median of ${s1(pm)}.` : med > pm * 1.1 ? `A little slower than your recent rounds (${s1(pm)}). Harder questions do that.` : `About the same as your recent rounds (${s1(pm)}).`}</p>` : ""}
        ${ready ? `<p>You beat the clock on most of these. <button class="in-lk" id="qr-up">Try ${next} seconds next</button></p>` : ""}
        ${bad.length ? `<h2 class="sech">Worth another go</h2><ul class="dr-list">${bad.map(o => `<li><b lang="ja">${ruby(o.q.q)}</b><span>${o.ok ? "Right, but after the clock" : o.said ? `Needs ${esc(o.q.kn)}` : "No answer"}</span></li>`).join("")}</ul><button class="btn" id="qr-redo">Redo these ${bad.length}</button>` : ""}
        <div class="row" style="margin-top:12px"><button class="btn ${bad.length ? "ghostb" : ""}" id="qr-more">Another 10</button><button class="btn ghostb" id="qr-fin">Done</button></div>`;
      if ($("#qr-up")) $("#qr-up").onclick = () => { c.t = next; A.save(["meta"]); start(); }; if ($("#qr-redo")) $("#qr-redo").onclick = () => start(bad.map(o => o.q));
      $("#qr-more").onclick = () => start(); $("#qr-fin").onclick = () => A.back();
    }
    function clear() { cancelAnimationFrame(raf); clearTimeout(quiet); }
    function stop() { clear(); if (R) { seq++; R = null; stopMic(); } }
    return { open, start: () => start(), stop, line, _load: load };
  })();

  // ================= dictation from the conversations =================
  const D = (() => {
    const load = async () => { const [a, b] = await Promise.all([L1(), L2()]); return a.dlg.map((d, i) => ({ id: "e" + i, lv: "N5", d })).concat(b.items.map((d, i) => ({ id: "n" + i, lv: d.lv || "N4", d }))).filter(x => x.d.lines.length > 1); };
    const L1 = dl("exam5.json"), L2 = dl("listening.json"), st = () => A.S.dc, NAMES = { p: "Particles", e: "Verb and です endings", n: "Numbers and times", w: "Words" };
    let R = null;
    const who = w => w === "男" ? "Man" : w === "女" ? "Woman" : "Teacher";
    // A line is written in phrases separated by spaces. Each phrase is a word, a number, a verb ending, or a word plus a particle.
    const PT = /(から|まで|より|には|では|とは|でも|にも|は|が|を|に|で|へ|と|も|の|や)$/, END = /(ます|ました|ません|ませんでした|ましょう|です|でした|ください|たい|ない|なかった|[てたるだ])(か|ね|よ|よね|が|から|けど|ので|し)?$/;
    function kind(chunk) { const t = JP.plain(chunk).replace(/[、。！？?!「」]/g, ""); if (/[0-9０-９]/.test(t)) return ["n", 0]; const e = END.test(t), m = t.match(PT); if (m && t.length > m[0].length && !/(ん|ます|です|ました|でした|ません)$/.test(t.slice(0, -m[0].length))) return ["p", m[0].length]; return [e ? "e" : "w", 0]; }
    const phrases = l => l.trim().split(/\s+/);
    function open() { return wait(async () => { await load(); home(); }); }
    function home() {
      A.focus(false); R = null; const c = st(), done = Object.keys(c.best).length, ks = Object.entries(c.m).filter(([, v]) => v[1] >= 5).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]), last = c.hist[c.hist.length - 1];
      $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">Dictation</h1><p class="lede">Hear a conversation one line at a time and type what you hear. Kana or kanji both count.</p>
        <button class="btn dr-go" id="dc-go">Start a conversation</button>
        <h2 class="sech">How much to type</h2>${segs("dc-m", c.mode, [["gap", "Fill the gaps"], ["line", "The whole line"]])}
        <p class="note">Start with gaps. Move to whole lines once you're getting most of them.</p>
        ${done ? `<h2 class="sech">So far</h2><p>${done} of 180 conversations done.${last ? ` Last one: ${last.ok} of ${last.n} lines right.` : ""}</p>` : ""}
        ${ks.length ? `<h2 class="sech">What your ear misses</h2>${missBars(c.m)}` : ""}`;
      $("#side").innerHTML = ""; $("#main").classList.remove("two"); $("#dc-go").onclick = () => start(); wireSegs("dc-m", v => { c.mode = v; A.save(["meta"]); });
    }
    const missBars = m => Object.entries(m).filter(([, v]) => v[1]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, v]) => `<div class="in-bar wide"><span>${NAMES[k]}</span><div><i class="o" style="width:${Math.round(100 * v[0] / v[1])}%"></i></div><b>${Math.round(100 * v[0] / v[1])}%</b></div>`).join("") + `<p class="note">Share you missed, out of ${Object.values(m).reduce((s, v) => s + v[1], 0)} phrases.</p>`;
    function start(id) { return wait(async () => {
      const all = await load(), c = st(), fresh = all.filter(x => !(x.id in c.best)), pool = fresh.length ? fresh : all.slice().sort((a, b) => (c.best[a.id] || 0) - (c.best[b.id] || 0)).slice(0, 20);
      const n5 = pool.filter(x => x.lv === "N5"), pick = id ? all.find(x => x.id === id) : A.shuffle((n5.length ? n5 : pool).slice())[0];
      R = { x: pick, i: 0, out: [], m: {}, mode: c.mode, rep: 0, phase: "" }; A.focus(true); line();
    }); }
    function gaps(ps) { // up to two phrases, the kinds you miss most first
      const m = st().m, w = k => { const v = m[k]; return v && v[1] >= 5 ? v[0] / v[1] : .3; }, idx = ps.map((p, i) => ({ i, s: w(kind(p)[0]) + Math.random() * .5 })).sort((a, b) => b.s - a.s);
      return idx.slice(0, ps.length > 3 ? 2 : 1).map(x => x.i).sort((a, b) => a - b);
    }
    function line() {
      const l = R.x.d.lines[R.i]; if (!l) return finish(); const ps = phrases(l[1]); R.ps = ps; R.gap = R.mode === "gap" ? gaps(ps) : null; R.phase = "ask"; R.plays = 0;
      $("#card").innerHTML = bar(R.i, R.x.d.lines.length) + `<div class="dc-top"><b class="who ${l[0] === "女" ? "w" : l[0] === "男" ? "m" : "o"}">${who(l[0])}</b><button class="big" id="dc-p">▶ Play</button><button class="big alt" id="dc-s">Slow</button></div>
        ${R.gap ? `<p class="lx-ask">Type the missing part${R.gap.length > 1 ? "s" : ""}.</p><p class="dc-line" lang="ja">${ps.map((p, i) => R.gap.includes(i) ? `<input class="dc-in" data-g="${i}" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="${i === R.gap[R.gap.length - 1] ? "done" : "next"}" aria-label="Missing part ${R.gap.indexOf(i) + 1}" style="width:${Math.min(12, Math.max(4.5, JP.kana(p).length * 1.15 + 1))}em">` : `<span>${ruby(p)}</span>`).join(" ")}</p>`
          : `<p class="lx-ask">Type the whole line.</p><div class="paper"><textarea id="dc-t" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="What you heard"></textarea></div>`}
        <div class="row"><button class="btn" id="dc-ok">Check</button><button class="btn ghostb" id="dc-sk">Show it</button></div><div id="dc-r"></div>`;
      const play = slow => { if (R && R.phase === "ask") R.plays++; A.speak(l[1], slow, null, { who: l[0] }); };
      $("#dr-x").onclick = () => finish(true); $("#dc-p").onclick = () => play(false); $("#dc-s").onclick = () => play(true); $("#dc-ok").onclick = () => check(false); $("#dc-sk").onclick = () => check(true);
      const ins = [...$("#card").querySelectorAll(".dc-in")]; ins.forEach((x, i) => x.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ins[i + 1] ? ins[i + 1].focus() : check(false); } }));
      if ($("#dc-t")) $("#dc-t").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); check(false); } });
      const me = R, at = R.i; setTimeout(() => { if (R === me && R.i === at && R.phase === "ask") play(false); }, 350);
    }
    // Which of a phrase's sounds were missed, and what kind of phrase it was.
    function tally(p, marks) { const [k, tail] = kind(p), miss = marks.map(x => x === "miss"), add = (t, bad) => { const v = R.now[t] = R.now[t] || [0, 0]; v[1]++; if (bad) v[0]++; };
      if (k === "p") { add("p", miss.slice(-tail).some(Boolean)); add("w", miss.slice(0, -tail).some(Boolean)); } else add(k, miss.some(Boolean)); }
    const markHTML = c => c.units.map((u, i) => { const h = u.r ? `<ruby>${esc(u.t)}<rt>${esc(u.r)}</rt></ruby>` : esc(u.t); return c.marks[i] === "miss" ? `<span class="dc-x">${h}</span>` : h; }).join("");
    function check(giveUp) {
      if (!R || R.phase !== "ask") return; const l = R.x.d.lines[R.i]; R.now = {}; let html = "", ok = true, typed = [];
      const phraseCheck = (said, p) => { const c = JP.check(said, p), keep = c.units.map((u, i) => u.punct ? null : c.marks[i]).filter(Boolean); return { c, keep }; };
      if (R.gap) html = R.ps.map((p, i) => { if (!R.gap.includes(i)) return ruby(p); const said = giveUp ? "" : ($(`[data-g="${i}"]`).value || "").trim(); typed.push(said || "–"); const { c, keep } = phraseCheck(said, p), good = !!said && !keep.includes("miss") && !c.extra; if (!good) { ok = false; if (!keep.includes("miss")) keep[keep.length - 1] = "miss"; } tally(p, keep); return `<span class="dc-g ${good ? "ok" : ""}">${good ? ruby(p) : said && c.marks.includes("miss") ? markHTML(c) : `<span class="dc-x">${ruby(p)}</span>`}</span>`; }).join(" ");
      else { const said = giveUp ? "" : ($("#dc-t").value || "").trim(); typed.push(said || "–"); const c = JP.check(said, l[1]); ok = !!said && c.score >= .95; let cur = [], pi = 0; const flush = () => { if (cur.length && R.ps[pi]) tally(R.ps[pi], cur); pi++; cur = []; };
        c.units.forEach((u, i) => { if (/^\s+$/.test(u.t)) return flush(); if (!u.punct) cur.push(c.marks[i]); }); flush(); html = markHTML(c); }
      if (!giveUp && typed.every(t => t === "–")) { A.toast("Type what you heard first, or tap Show it."); return; }
      R.phase = "done"; R.rep += Math.max(0, R.plays - 1); buzz(ok ? 25 : [40, 50, 40]);
      const commit = (good, m) => { R.out.push(good); const c = st(); for (const [k, v] of Object.entries(m)) { const a = c.m[k] = c.m[k] || [0, 0], b = R.m[k] = R.m[k] || [0, 0]; a[0] += v[0]; a[1] += v[1]; b[0] += v[0]; b[1] += v[1]; } A.addXP(good ? 4 : 1); A.logActivity("dc", good ? 1 : 0, 1); A.save(["meta"]); };
      let pending = true; const mine = R.now, settle = good => { if (!pending) return; pending = false; if (good && !ok) for (const v of Object.values(mine)) v[0] = 0; commit(good, mine); };
      R.settle = () => settle(ok);
      $("#dc-ok").parentElement.style.display = "none"; $("#card").querySelectorAll(".dc-in,#dc-t").forEach(x => x.disabled = true); if ($(".dc-line")) $(".dc-line").hidden = true; if ($("#dc-t")) $("#dc-t").parentElement.hidden = true; if ($(".lx-ask")) $(".lx-ask").hidden = true;
      let why = ""; if (!ok && !giveUp && window.EXPLAIN) try { why = EXPLAIN.html(R.gap ? R.gap.flatMap((g, n) => typed[n] === "–" ? [] : EXPLAIN.typed(typed[n], R.ps.slice(g).join(" ").split(" ")[0], { exact: 1 })) : EXPLAIN.typed(typed[0], l[1], { en: l[2], exact: 1 }), { h: "What was different", target: l[1] }); } catch (e) {}
      $("#dc-r").innerHTML = `<div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? "正解！ You heard it" : giveUp ? "Here it is" : "Not quite"}</h3><p class="sent" lang="ja">${html}</p>${l[2] ? `<p class="note" style="margin:0">${esc(l[2])}</p>` : ""}${!ok && !giveUp ? `<p class="said" style="margin-top:8px">You typed: <b lang="ja">${esc(typed.join(" / "))}</b></p>${why}<p class="note" style="margin-top:8px">Play it again and listen for the underlined parts.</p>${`<button class="lx-play" id="dc-fix">I heard it right, it was a typo</button>`}` : ""}</div><button class="lx-go next" id="dc-nx">${R.i + 1 < R.x.d.lines.length ? "Next line →" : "Finish"}</button>`;
      if ($("#dc-fix")) $("#dc-fix").onclick = () => { settle(true); $("#dc-fix").textContent = "Counted as right"; $("#dc-fix").disabled = true; };
      $("#dc-nx").onclick = () => { settle(ok); R.settle = null; R.i++; line(); scrollTo(0, 0); };
      $("#dc-nx").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    function finish(early) {
      const r = R; if (r && r.settle) { r.settle(); r.settle = null; } A.stopAudio(); R = null; A.focus(false);
      if (!r || !r.out.length) return early && A.route !== "dictation" ? A.back() : home();
      const n = r.out.length, ok = r.out.filter(Boolean).length, full = n === r.x.d.lines.length, c = st(), pct = Math.round(100 * ok / n);
      if (full) { c.best[r.x.id] = Math.max(c.best[r.x.id] || 0, pct); c.hist.push({ ts: Date.now(), d: A.rollDay(), n, ok, p: pct, rep: r.rep }); c.hist = c.hist.slice(-80); if (A.planEvent) A.planEvent({ type: "listen" }); }
      A.save(["meta"]); A.renderStats(); const rec = c.hist.slice(-4), up = c.mode === "gap" && rec.length === 4 && rec.reduce((s, h) => s + h.p, 0) / 4 >= 85;
      $("#card").innerHTML = `<h1 class="h1">Conversation done</h1><div class="in-board"><div><b>${ok}/${n}</b><span>lines right</span></div><div><b>${r.rep}</b><span>extra plays</span></div><div><b>${Object.keys(c.best).length}</b><span>conversations done</span></div><div><b>${180 - Object.keys(c.best).length}</b><span>still new</span></div></div>
        ${up ? `<p>You're getting most of the gaps. <button class="in-lk" id="dc-up">Try whole lines next</button></p>` : ""}
        <h2 class="sech">The conversation</h2><button class="big" id="dc-all">▶ Play it all</button><p class="note" style="margin-top:8px">Tap a word to see what it means.</p><ul class="dr-list">${r.x.d.lines.map(l => `<li><b lang="ja">${window.EXPLAIN ? EXPLAIN.tap(l[1]) : ruby(l[1])}</b><span>${who(l[0])}${l[2] ? ": " + esc(l[2]) : ""}</span></li>`).join("")}</ul>
        ${Object.values(r.m).some(v => v[0]) ? `<h2 class="sech">What you missed here</h2>${missBars(r.m)}` : ""}
        <div class="row" style="margin-top:12px"><button class="btn" id="dc-more">Another conversation</button><button class="btn ghostb" id="dc-ag">Same one again</button><button class="btn ghostb" id="dc-fin">Done</button></div>`;
      const key = r.x.id, page = $("#dc-all"); page.onclick = () => { const go = i => { if (!document.body.contains(page)) return; const l = r.x.d.lines[i]; if (l) A.speak(l[1], false, () => setTimeout(() => go(i + 1), 600), { who: l[0] }); }; go(0); };
      if ($("#dc-up")) $("#dc-up").onclick = () => { c.mode = "line"; A.save(["meta"]); start(); }; $("#dc-more").onclick = () => start(); $("#dc-ag").onclick = () => start(key); $("#dc-fin").onclick = () => A.back();
    }
    function stop() { if (R && R.settle) R.settle(); R = null; }
    return { open, start: () => start(), stop, missBars, _kind: kind, _load: load };
  })();

  document.head.insertAdjacentHTML("beforeend", `<style id="drills-css">
.dr-go{width:100%;min-height:56px;font-size:19px;margin:4px 0 6px}.dr-ck{display:flex;align-items:center;gap:10px;min-height:44px;font-size:15px}.dr-ck input{width:22px;height:22px;accent-color:var(--ai)}
.qr-board{background:var(--board);color:#c9ced4;border-radius:14px;padding:14px;margin:8px 0 12px;text-align:center;border:3px solid transparent}.qr-board small{display:block;font-size:15px;font-weight:700;color:#fff}
.qr-n{font-family:var(--lat);font-weight:700;font-size:64px;line-height:1.1;color:var(--amber);font-variant-numeric:tabular-nums;padding-top:6px}.qr-l{height:6px;border-radius:3px;background:#2b3036;overflow:hidden}.qr-l i{display:block;height:100%;width:100%;background:var(--amber)}.qr-board span{font-size:14px}
.qr-board.go{border-color:var(--amber)}.qr-board.hit{border-color:#3ddc84}.qr-board.hit .qr-n{color:#3ddc84}.qr-board.late{border-color:transparent}.qr-board.late .qr-n{color:#c9ced4}
.qr-h{margin:8px 0;padding:8px 12px;border-left:4px solid var(--amber);background:var(--panel);border-radius:0 10px 10px 0}.qr-fx{margin:8px 0;padding:8px 10px;border-left:4px solid var(--shu);background:var(--bg);border-radius:0 10px 10px 0}.qr-fx s{color:var(--shu)}
.dr-hist{display:flex;align-items:flex-end;gap:6px;height:124px;padding-top:4px}.dr-hist div{flex:1;max-width:46px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}.dr-hist i{display:block;width:100%;max-width:24px;background:var(--ai);border-radius:4px 4px 0 0}.dr-hist b{font-size:13px;white-space:nowrap}
.dr-list{list-style:none;margin:10px 0 14px;padding:0;display:grid;gap:10px}.dr-list b{display:block;font-family:var(--jp);font-weight:400;font-size:17px;line-height:1.8}.dr-list span{font-size:14px;color:var(--mute)}
.dc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 10px}.dc-top .who{padding:3px 10px;border-radius:5px;font-size:13px;color:#fff;background:#5b636c}.dc-top .who.m{background:#1f5fae}.dc-top .who.w{background:#a8296a}
.dc-line{font-family:var(--jp);font-size:21px;line-height:2.5;margin:0 0 6px}.dc-in{font-family:var(--jp);font-size:19px;height:44px;max-width:100%;padding:4px 8px;border:0;border-bottom:3px solid var(--ai);border-radius:8px 8px 0 0;background:var(--bg);color:var(--ink);vertical-align:middle}.dc-in:focus{outline:2.5px solid var(--shu)}
.dc-x{color:var(--shu);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;font-weight:700}.dc-g.ok{color:var(--ok);font-weight:700}
.sy{list-style:none;counter-reset:s;margin:14px 0;padding:0;display:grid;gap:12px}.sy li{counter-increment:s;background:var(--bg);border:1.5px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:10px;justify-items:start}.sy h2{margin:0;font-size:19px}.sy h2::before{content:counter(s);display:inline-grid;place-items:center;width:28px;height:28px;margin-right:8px;border-radius:6px;border:2.5px solid var(--ai);font-size:15px}.sy .note{margin:0}.sy a.btn{text-decoration:none;display:inline-flex;align-items:center}.sy textarea{width:100%;min-height:52px;padding:10px;font-size:16px}
.sy-ok{border:1.5px solid var(--ok);background:var(--ai-soft);border-radius:12px;padding:12px 14px;margin:10px 0}.sy-ok p{margin:4px 0 0}
</style>`);
  window.QUICK = Q; window.DICTATE = D;
})();
