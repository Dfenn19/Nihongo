/* Kanji: learn each N5 kanji (meaning, readings, parts, a memory hook, stroke order), then review it
   by meaning, by reading in a word, by telling look-alikes apart and by writing it from memory.
   Uses the main app through window.APP and the option and feedback styles from lessons.js. */
(function () {
  "use strict";
  const A = window.APP;
  if (!A) return;
  const { $, esc, ruby, JP } = A;
  let KD = null, KS = null;   // kanji.json, and the session in progress
  const NEW_A_DAY = 5;

  const st = document.createElement("style");
  st.textContent = `
.kj-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin:6px 0 12px}
.kj-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(3.6em,1fr));gap:6px;margin-top:8px}
.kj-t{position:relative;border:1.5px solid var(--line);background:var(--bg);border-radius:12px;min-height:58px;font-size:26px;font-weight:700;display:grid;place-items:center;line-height:1}
.kj-t.new{color:var(--mute);border-style:dashed}
.kj-t.due{border-color:var(--shu)}
.kj-t.known{background:color-mix(in srgb,var(--ok) 12%,var(--bg));border-color:color-mix(in srgb,var(--ok) 50%,var(--line))}
.kj-big{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}
.kj-svg{width:min(46vw,210px);aspect-ratio:1;flex:none;border:1.5px solid var(--line);border-radius:16px;background:var(--bg);background-image:linear-gradient(var(--line),var(--line)),linear-gradient(var(--line),var(--line));background-size:1px 100%,100% 1px;background-position:center;background-repeat:no-repeat}
.kj-svg svg{width:100%;height:100%}
.kj-svg path{fill:none;stroke:var(--ink);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.kj-svg path.ghost{stroke:var(--line)}
.kj-svg text{font-size:8px;fill:var(--shu);font-weight:700}
.kj-m{font-size:24px;font-weight:800;margin:0;line-height:1.2}
.kj-r{margin:6px 0 0;font-size:18px}
.kj-r b{display:inline-block;min-width:3.6em;font-size:13px;color:var(--mute);font-weight:700}
.kj-hook{border-left:3px solid var(--ai);background:var(--ai-soft);border-radius:0 12px 12px 0;padding:10px 12px;margin:14px 0 6px}
.kj-hook small{display:block;color:var(--mute);font-size:13px;margin-bottom:2px}
.kj-look{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.kj-look span{border:1.5px solid var(--line);border-radius:10px;padding:4px 10px;font-size:15px}
.kj-look b{font-size:22px;margin-right:6px}
.kj-pad{position:relative;width:min(100%,300px);aspect-ratio:1;margin:8px auto 6px;border:1.5px solid var(--ink);border-radius:16px;background:var(--bg);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain;background-image:linear-gradient(var(--line),var(--line)),linear-gradient(var(--line),var(--line));background-size:1px 100%,100% 1px;background-position:center;background-repeat:no-repeat}
.kj-pad canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:16px;touch-action:none}
.kj-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0 0}
.kj-tools .btn{min-height:48px}
.kj-tools .btn[disabled]{opacity:.4}
body.kj-writing{overscroll-behavior:none}
body.kj-writing .main{padding-left:6px;padding-right:6px}
body.kj-writing #card{padding-left:10px;padding-right:10px}
.kj-pad svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.kj-pad svg path{fill:none;stroke:var(--shu);stroke-width:4;stroke-linecap:round;stroke-linejoin:round;opacity:.75}
.kj-cue{font-size:22px;font-weight:800;text-align:center;margin:4px 0 0}
.kj-cue small{display:block;font-size:15px;font-weight:500;color:var(--mute)}
.kj-qk{font-size:clamp(64px,18vw,96px);font-weight:700;line-height:1.1;text-align:center;margin:6px 0 10px}
.kj-opt-k{font-size:34px;line-height:1.3}
`;
  document.head.appendChild(st);

  const today = () => A.rollDay();
  const cards = () => { const S = A.S; if (!S.kj || typeof S.kj !== "object") S.kj = {}; return S.kj; };
  const load = () => KD ? Promise.resolve(KD) : fetch("kanji.json").then(r => r.json()).then(d => (KD = d));
  const byC = c => KD.k.find(x => x.c === c);
  const readings = r => { const parts = String(r).split("、"); return { on: parts.filter(x => /[ァ-ヶ]/.test(x)).join("、"), kun: parts.filter(x => /[ぁ-ん]/.test(x)).map(x => x.toLowerCase()).join("、") }; };
  function newToday() { const t = today(); return Object.values(cards()).filter(c => c.f === t).length; }
  function lists() {
    const C = cards(), t = today();
    const due = KD.k.filter(k => C[k.c] && C[k.c].d <= t).map(k => k.c);
    const fresh = KD.k.filter(k => !C[k.c]).map(k => k.c);
    return { due, fresh, room: Math.max(0, NEW_A_DAY - newToday()) };
  }
  function summary() {
    if (!KD) { load().then(() => {}); const n = Object.keys(cards()).length, t = today(); return { due: Object.values(cards()).filter(c => c.d <= t).length, fresh: Math.max(0, NEW_A_DAY - newToday()), learnt: n, total: 102 }; }
    const l = lists(); return { due: l.due.length, fresh: Math.min(l.room, l.fresh.length), learnt: Object.keys(cards()).length, total: KD.k.length };
  }

  // ---------- stroke-order drawing ----------
  function strokeSVG(k, opts) {
    opts = opts || {};
    const nums = opts.nums ? k.n.map((p, i) => `<text x="${p[0]}" y="${p[1]}">${i + 1}</text>`).join("") : "";
    return `<svg viewBox="0 0 109 109" aria-label="${esc(k.c)} stroke order">${opts.ghost ? k.s.map(d => `<path class="ghost" d="${d}"/>`).join("") : ""}${k.s.map(d => `<path class="st" d="${d}"/>`).join("")}${nums}</svg>`;
  }
  function animate(svg, speed) {
    if (!svg) return;
    const ps = [...svg.querySelectorAll("path.st")]; let t = 0;
    ps.forEach(p => {
      const L = p.getTotalLength ? p.getTotalLength() : 100, dur = Math.max(.25, L / (speed || 70));
      p.style.transition = "none"; p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      p.getBoundingClientRect();
      p.style.transition = `stroke-dashoffset ${dur}s linear ${t}s`; p.style.strokeDashoffset = 0;
      t += dur + .12;
    });
  }

  // ---------- home ----------
  function open(startNow) {
    $("#card").innerHTML = `<p class="hint">Loading kanji…</p>`; $("#side").innerHTML = "";
    load().then(() => startNow ? startSession() : home()).catch(() => { $("#card").innerHTML = `<p class="hint">Couldn't load the kanji. Open the app once while online.</p>`; });
  }
  function home() {
    KS = null; A.focus(false);
    const C = cards(), t = today(), l = lists(), n = Math.min(l.room, l.fresh.length);
    const known = KD.k.filter(k => C[k.c] && C[k.c].i >= 7).length;
    $("#card").innerHTML = `<button class="back" data-go="learn">← Learn</button><h1 class="h1">Kanji</h1>
      <p class="lede">The ${KD.k.length} N5 kanji: meaning, readings, a memory hook and stroke order, then practice writing them.</p>
      <div class="tiles sm"><div class="tile"><b>${Object.keys(C).length}</b><span>started</span></div><div class="tile"><b>${known}</b><span>known well</span></div><div class="tile"><b>${l.due.length}</b><span>due now</span></div></div>
      <button class="start" id="kj-go" ${l.due.length || n ? "" : "disabled"}><b>${l.due.length || n ? "Start a kanji session" : "All caught up"}</b><span>${l.due.length || n ? `${l.due.length} to review${n ? ` · ${n} new` : ""} · meanings, readings, look-alikes and writing` : "New kanji unlock tomorrow. Tap any kanji below to study it."}</span></button>
      <h2 class="sech">All N5 kanji</h2><p class="note">Tap one to see it drawn stroke by stroke. Green: known well. Red outline: due. Dashed: not started.</p>
      <div class="kj-grid">${KD.k.map(k => { const c = C[k.c]; return `<button class="kj-t ${!c ? "new" : c.d <= t ? "due" : c.i >= 7 ? "known" : ""}" data-k="${esc(k.c)}" lang="ja" aria-label="${esc(k.c)}: ${esc(k.m)}">${esc(k.c)}</button>`; }).join("")}</div>
      <p class="note" style="margin-top:14px">${esc(KD.src)}</p>`;
    $("#kj-go").onclick = () => startSession();
    $("#card").querySelectorAll("[data-k]").forEach(b => b.onclick = () => detail(b.dataset.k));
  }
  function infoHTML(k, big) {
    const r = readings(k.r);
    return `<div class="kj-big"><div class="kj-svg" id="kj-svg">${strokeSVG(k, { ghost: 1, nums: 1 })}</div>
      <div style="flex:1;min-width:12em"><p class="kj-m">${esc(k.m)}</p>
        ${r.on ? `<p class="kj-r"><b>On</b><span lang="ja">${esc(r.on)}</span></p>` : ""}${r.kun ? `<p class="kj-r"><b>Kun</b><span lang="ja">${esc(r.kun)}</span></p>` : ""}
        <p class="note" style="margin:6px 0 0">${k.s.length} strokes</p>
        <button class="lx-play" id="kj-replay" style="margin-top:8px">▶ Draw it again</button></div></div>
      <div class="kj-hook"><small>${esc(k.p)}</small>${esc(k.h)}</div>
      <h3 style="font-size:15px;color:var(--mute);margin:14px 0 4px">Words${big ? " (tap to hear)" : ""}</h3>
      <ul class="lx-ex">${k.w.map((w, i) => `<li><div class="jp" lang="ja">${ruby(w[0])}</div><div class="e">${esc(w[1])}</div><button class="lx-play" data-w="${i}">▶ Play</button></li>`).join("")}</ul>
      ${k.l.length ? `<h3 style="font-size:15px;color:var(--mute);margin:14px 0 4px">Don't mix it up with</h3><div class="kj-look">${k.l.map(c => { const o = byC(c); return `<span><b lang="ja">${esc(c)}</b>${esc(o ? o.m : "")}</span>`; }).join("")}</div>` : ""}`;
  }
  function wireInfo(k) {
    const svg = $("#kj-svg svg"); setTimeout(() => animate(svg), 150);
    const r = $("#kj-replay"); if (r) r.onclick = () => animate($("#kj-svg svg"));
    $("#card").querySelectorAll("[data-w]").forEach(b => b.onclick = () => A.speak(k.w[+b.dataset.w][0]));
  }
  function detail(c) {
    const k = byC(c); if (!k) return;
    $("#card").innerHTML = `<button class="back" id="kj-back">← All kanji</button>${infoHTML(k, 1)}
      <div class="row"><button class="btn" id="kj-write">Practise writing it</button></div>`;
    $("#kj-back").onclick = home;
    $("#kj-write").onclick = () => startSession([{ c, t: "write", free: 1 }]);
    wireInfo(k); window.scrollTo({ top: 0 });
  }

  // ---------- questions ----------
  const others = (k, n, f) => {
    const pool = KD.k.filter(x => x.c !== k.c);
    const look = k.l.map(byC).filter(Boolean);
    const rest = A.shuffle(pool.filter(x => !k.l.includes(x.c)));
    const seen = new Set([f(k)]), out = [];
    for (const x of look.concat(rest)) { const v = f(x); if (!seen.has(v)) { seen.add(v); out.push(x); } if (out.length >= n) break; }
    return out;
  };
  function qMeaning(k) { const o = A.shuffle([k, ...others(k, 3, x => x.m)]); return { t: "meaning", c: k.c, opts: o.map(x => ({ h: esc(x.m), c: x.c })), ans: o.indexOf(k) }; }
  function qPick(k) { const o = A.shuffle([k, ...others(k, 3, x => x.c)]); return { t: "pick", c: k.c, opts: o.map(x => ({ h: `<span class="kj-opt-k" lang="ja">${esc(x.c)}</span>`, c: x.c })), ans: o.indexOf(k) }; }
  function qReading(k) {
    const w = k.w.filter(x => /\[/.test(x[0]));
    if (!w.length) return qMeaning(k);
    const word = w[Math.floor(Math.random() * w.length)], right = JP.toHira(JP.kana(word[0]));
    const pool = KD.k.flatMap(x => x.w).map(x => JP.toHira(JP.kana(x[0]))).filter(r => r !== right && Math.abs(r.length - right.length) <= 2);
    const wrong = [...new Set(A.shuffle(pool))].slice(0, 3);
    const opts = A.shuffle([right, ...wrong]);
    return { t: "reading", c: k.c, word, opts: opts.map(h => ({ h: esc(h) })), ans: opts.indexOf(right) };
  }
  const qWrite = k => ({ t: "write", c: k.c });

  // ---------- session ----------
  function startSession(list) {
    let qs = list;
    if (!qs) {
      const l = lists(), C = cards(); qs = [];
      A.shuffle(l.due.slice()).slice(0, 15).forEach(c => { const k = byC(c), r = Math.random(), card = C[c];
        qs.push(card.i >= 7 && r < .4 ? qWrite(k) : r < .45 ? qMeaning(k) : r < .7 ? qReading(k) : r < .85 ? qPick(k) : qWrite(k)); });
      const fresh = l.fresh.slice(0, Math.min(l.room, l.fresh.length));
      // New kanji: study card, then meaning and writing; they come back once more at the end.
      fresh.forEach(c => { const k = byC(c); qs.push({ t: "learn", c }, qMeaning(k), qWrite(k)); });
      fresh.forEach(c => qs.push(qPick(byC(c))));
    }
    if (!qs.length) { A.toast("No kanji to practise right now."); return; }
    KS = { qs, i: 0, right: 0, done: 0, xp: 0, graded: {} };
    $("#main").classList.remove("two"); $("#side").innerHTML = "";
    A.focus(true); render();
  }
  function bar() {
    const n = KS.qs.length;
    return `<div class="lx-bar"><button class="lx-x" id="kj-x" aria-label="Stop">✕</button><div class="lx-prog"><i style="width:${Math.round(100 * KS.i / n)}%"></i></div><span class="lx-combo">${Math.min(KS.i + 1, n)}/${n}</span></div>`;
  }
  function render() {
    document.body.classList.remove("kj-writing"); penDown = false;
    const q = KS.qs[KS.i];
    if (!q) return finish();
    const k = byC(q.c);
    let body = "";
    if (q.t === "learn") body = `<span class="lx-kind">New kanji</span>${infoHTML(k, 1)}<button class="lx-go next" id="kj-next" style="margin-top:16px">Got it →</button>`;
    else if (q.t === "write") body = writeHTML(q, k);
    else {
      const answered = q.pick !== undefined, ok = answered && q.pick === q.ans;
      const head = q.t === "meaning" ? `<span class="lx-kind">Meaning</span><p class="lx-ask">What does this kanji mean?</p><p class="kj-qk" lang="ja">${esc(k.c)}</p>`
        : q.t === "pick" ? `<span class="lx-kind">Look-alikes</span><p class="lx-ask">Which kanji means this?</p><p class="lx-q" style="text-align:center;font-weight:800">“${esc(k.m)}”</p>`
        : `<span class="lx-kind">Reading · ${esc(k.c)}</span><p class="lx-ask">How do you read this word?</p><p class="kj-qk" style="font-size:clamp(44px,12vw,64px)" lang="ja">${esc(JP.plain(q.word[0]))}</p><p class="lx-en" style="text-align:center">${esc(q.word[1])}</p>`;
      const fb = !answered ? "" : `<div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? "正解！ Correct" : "Not quite"}</h3>
        ${q.t === "reading" ? `<p class="sent" lang="ja">${ruby(q.word[0])}</p><button class="lx-play" id="kj-say">▶ Play</button>` : ""}
        ${!ok && q.t === "reading" && window.EXPLAIN ? EXPLAIN.html(EXPLAIN.reading(q.opts[q.pick].h, q.word[0], q.word[1])) : ""}<p><b lang="ja" style="font-size:22px">${esc(k.c)}</b> ${esc(k.m)}. ${esc(k.h)}</p>
        ${!ok && q.opts[q.pick].c ? (() => { const o = byC(q.opts[q.pick].c); return o ? `<p class="note"><b lang="ja">${esc(o.c)}</b> is “${esc(o.m)}”: ${esc(o.p)}.</p>` : ""; })() : ""}</div><button class="lx-go next" id="kj-next">Continue →</button>`;
      body = head + `<div class="lx-opts">${q.opts.map((o, i) => `<button class="lx-opt ${q.t === "meaning" ? "en" : ""} ${answered ? (i === q.ans ? "is" : i === q.pick ? "no" : "") : ""}" data-o="${i}" ${answered ? "disabled" : ""}><span class="k">${i + 1}</span><span>${o.h}</span></button>`).join("")}</div>${fb}`;
    }
    $("#card").innerHTML = bar() + body;
    $("#kj-x").onclick = () => finish(true);
    if (q.t === "learn") { wireInfo(k); $("#kj-next").onclick = () => { introduce(k.c); KS.i++; render(); window.scrollTo({ top: 0 }); }; return; }
    if (q.t === "write") return wireWrite(q, k);
    if (q.pick === undefined) $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; mark(q, q.pick === q.ans ? "good" : "again"); render(); if (q.t === "reading" && A.S.set.autoplay) A.speak(q.word[0]); const f = $(".lx-fb"); if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    else { $("#kj-next").onclick = () => { KS.i++; render(); window.scrollTo({ top: 0 }); }; const s = $("#kj-say"); if (s) s.onclick = () => A.speak(q.word[0]); }
  }
  function introduce(c) { const C = cards(); if (!C[c]) { C[c] = JP.grade(null, "again", today()); C[c].f = today(); C[c].s = 0; A.save(["meta"]); } }
  // The first answer for a kanji in a session sets its schedule; later questions on it are practice only.
  function mark(q, g) {
    const ok = g !== "again", C = cards(), t = today();
    if (!q.free) {
      if (!KS.graded[q.c]) { KS.graded[q.c] = 1; const f = C[q.c] && C[q.c].f; C[q.c] = JP.grade(C[q.c], g, t); if (f) C[q.c].f = f; if (!ok) C[q.c].d = t + 1; }
      else if (!ok && C[q.c]) { C[q.c].d = Math.min(C[q.c].d, t + 1); }
    }
    KS.done++; if (ok) KS.right++;
    const xp = ok ? 3 : 1; KS.xp += xp; A.addXP(xp);
    A.logActivity("kj", ok ? 1 : 0, 1);
    try { navigator.vibrate && navigator.vibrate(ok ? 25 : [50, 60, 50]); } catch (e) {}
    A.save(["meta"]); A.renderStats();
  }

  // ---------- writing ----------
  function writeHTML(q, k) {
    const r = readings(k.r);
    return `<span class="lx-kind">Write it${q.free ? "" : " from memory"}</span>
      <p class="kj-cue">“${esc(k.m)}”<small lang="ja">${esc([r.kun, r.on].filter(Boolean).join(" · "))}</small></p>
      <div class="kj-pad" id="kj-pad"><canvas id="kj-cv"></canvas>${q.shown ? strokeSVG(k) : ""}</div>
      <div class="kj-tools">${q.shown ? `<button class="lx-play" id="kj-replay">▶ Draw it again</button>` : `<button class="btn" id="kj-show">Check</button>`}<button class="btn ghostb" id="kj-undo" aria-label="Undo last stroke">↶ Undo</button><button class="btn ghostb" id="kj-clear">Clear</button></div>
      <p class="note" style="text-align:center;margin:6px 0 0">${q.shown ? `${k.s.length} strokes. Compare your shape and order with the red strokes.` : `${k.s.length} strokes. Write with a finger or stylus, then check.`}</p>
      ${q.shown ? `<div class="kj-hook"><small>${esc(k.p)}</small>${esc(k.h)}</div>` : ""}
      ${q.shown ? (q.graded ? `<button class="lx-go next" id="kj-next">Continue →</button>` : `<p class="lx-ask" style="text-align:center;margin-top:12px">How did you do?</p><div class="grades">${[["again", "Couldn't"], ["hard", "Nearly"], ["good", "Got it"], ["easy", "Easy"]].map(([g, l]) => `<button data-g="${g}">${l}</button>`).join("")}</div>`) : ""}`;
  }
  // One touch draws at a time: the phone sees a capacitive stylus as a finger, so a resting palm or a second
  // finger would otherwise draw too. Large contacts are treated as a palm and ignored.
  const PALM = 34;                       // contact width or height in CSS px above which a touch counts as a palm
  let penDown = false;
  const isPalm = e => e.pointerType === "touch" && ((e.width || 0) > PALM || (e.height || 0) > PALM);
  const contact = e => Math.max(e.width || 0, e.height || 0);
  // While a stroke is in progress, nothing else on the page may scroll or zoom (a palm below the pad, say).
  const block = e => { if (penDown) e.preventDefault(); };
  document.addEventListener("touchmove", block, { passive: false });
  document.addEventListener("touchstart", e => { if (penDown && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // The pad is as big as fits: the full width, but short enough that the tools under it stay on screen.
  function fitPad(pad) {
    const par = pad.parentElement, cs = getComputedStyle(par), top = pad.getBoundingClientRect().top + window.scrollY;
    const inner = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const below = 130, h = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    const size = Math.max(Math.min(220, inner), Math.min(inner, h - top - below, 760));
    pad.style.width = Math.floor(size) + "px";
  }
  function wireWrite(q, k) {
    const pad = $("#kj-pad"), cv = $("#kj-cv"), dpr = window.devicePixelRatio || 1;
    document.body.classList.add("kj-writing");
    const g = cv.getContext("2d");
    const ink = getComputedStyle(document.body).color;
    q.lines = q.lines || [];
    let lw = 7;
    const size = () => { fitPad(pad); const r = pad.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); lw = Math.max(5, r.width / 40); redraw(); };
    const redraw = () => {
      g.clearRect(0, 0, cv.width, cv.height); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = lw * dpr;
      q.lines.forEach(l => { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0] * cv.width, p[1] * cv.height) : g.moveTo(p[0] * cv.width, p[1] * cv.height)); if (l.length === 1) g.lineTo(l[0][0] * cv.width + .1, l[0][1] * cv.height); g.stroke(); });
      const u = $("#kj-undo"), c = $("#kj-clear"); if (u) u.disabled = !q.lines.length; if (c) c.disabled = !q.lines.length;
    };
    size();
    let lastW = pad.parentElement.clientWidth;
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!document.body.contains(pad)) return ro.disconnect(); const w = pad.parentElement.clientWidth; if (w !== lastW && !penDown) { lastW = w; size(); } }); ro.observe(pad.parentElement); }
    window.addEventListener("resize", function onR() { if (!document.body.contains(pad)) return window.removeEventListener("resize", onR); if (!penDown) size(); });
    let cur = null, active = null, startT = 0, startSize = 0;
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    const begin = e => { active = e.pointerId; penDown = true; startT = performance.now(); startSize = contact(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = [pt(e)]; q.lines.push(cur); redraw(); };
    const end = e => { if (e && e.pointerId !== active) return; active = null; cur = null; penDown = false; };
    const drop = () => { if (cur) { const i = q.lines.lastIndexOf(cur); if (i >= 0) q.lines.splice(i, 1); } end(); redraw(); };
    cv.onpointerdown = e => {
      e.preventDefault();
      if (e.button > 0 || isPalm(e)) return;
      if (active !== null) {
        // A second touch right after a stroke starts: if it's clearly the smaller contact, the first was a palm.
        if (cur && cur.length < 6 && performance.now() - startT < 250 && startSize && contact(e) && contact(e) < startSize * .6) { drop(); begin(e); }
        return;
      }
      begin(e);
    };
    cv.onpointermove = e => {
      if (e.pointerId !== active || !cur) return;
      e.preventDefault();
      if (isPalm(e) && cur.length < 8) return drop();    // the contact grew: a palm landing, not a pen
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(x => cur.push(pt(x)));
      redraw();
    };
    cv.onpointerup = e => end(e);
    cv.onpointercancel = e => { if (e.pointerId === active && cur && cur.length < 3) drop(); else end(e); };
    cv.onlostpointercapture = e => end(e);
    cv.oncontextmenu = e => e.preventDefault();
    pad.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
    pad.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
    $("#kj-undo").onclick = () => { q.lines.pop(); redraw(); };
    $("#kj-clear").onclick = () => { q.lines = []; redraw(); };
    const sh = $("#kj-show"); if (sh) sh.onclick = () => { q.shown = 1; render(); setTimeout(() => animate($("#kj-pad svg"), 60), 60); };
    const rp = $("#kj-replay"); if (rp) rp.onclick = () => animate($("#kj-pad svg"), 60);
    $("#card").querySelectorAll("[data-g]").forEach(b => b.onclick = () => { q.graded = 1; mark(q, b.dataset.g); if (q.free) { KS.i++; render(); } else { KS.i++; render(); } window.scrollTo({ top: 0 }); });
    const nx = $("#kj-next"); if (nx) nx.onclick = () => { KS.i++; render(); };
    $("#kj-x").onclick = () => finish(true);
  }

  function finish(early) {
    const s = KS; KS = null; A.focus(false); penDown = false; document.body.classList.remove("kj-writing");
    if (!s || (!s.done && early)) return A.route === "kanji" ? home() : A.back();
    const pct = s.done ? Math.round(100 * s.right / s.done) : 0;
    if (A.planEvent) A.planEvent({ type: "kanji" });
    $("#card").innerHTML = `<div class="lx-end"><div class="lx-stars" style="color:var(--ok)">字</div><h2 style="margin:4px 0">Kanji session done</h2>
      <p>${pct >= 90 ? "すごい！ Excellent." : pct >= 70 ? "よくできました！ Well done." : "がんばりましたね！ The ones you missed come back tomorrow."}</p>
      <div class="lx-tiles"><div><b>${pct}%</b><span>right</span></div><div><b>+${s.xp}</b><span>XP</span></div><div><b>${s.done}</b><span>answers</span></div></div>
      <div class="lx-row"><button class="pri" id="kj-home">All kanji</button><button id="kj-done">Done</button></div></div>`;
    $("#kj-home").onclick = () => { A.setRoute("kanji"); home(); };
    $("#kj-done").onclick = () => A.back();
  }
  function stop() { KS = null; penDown = false; document.body.classList.remove("kj-writing"); }
  window.KANJI = { open, summary, stop, _load: load, look: c => { const k = KD && byC(c); return k ? k.l : []; } };
})();
