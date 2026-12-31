/* Kanji: learn each N5 kanji (meaning, readings, parts, a memory hook, stroke order), then review it
   by meaning, by reading in a word and by telling look-alikes apart. Drawing has its own schedule and is built up
   in steps: trace it, draw it with half the guide, then from memory a little later. Each stroke is checked.
   Uses the main app through window.APP and the option and feedback styles from lessons.js. */
(function () {
  "use strict";
  const A = window.APP;
  if (!A) return;
  const { $, esc, ruby, JP } = A;
  let KD = null, KS = null;   // kanji.json, and the session in progress
  const NEW_A_DAY = 3;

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
.kj-pad.guided canvas{z-index:1}
.kj-pad svg path.done{stroke:var(--ink);opacity:1;stroke-width:5}
.kj-pad svg path.ghost{stroke:var(--mute);opacity:.32;stroke-width:5}
.kj-pad svg path.next{stroke:var(--shu);opacity:.55;stroke-width:5}
.kj-pad svg path.hint{stroke:var(--shu);opacity:.8;stroke-width:5}
.kj-pad svg.full path.done{stroke:var(--ok)}
.kj-pad svg path.st{stroke:var(--ok);opacity:.8}
.kj-pad svg path.st.miss{stroke:var(--shu);opacity:1;stroke-width:5.5}
.kj-pad svg text{font-size:7px;font-weight:700;fill:var(--shu)}
.kj-pad.guided svg .dot{fill:var(--shu)}
.kj-pad.guided>svg text{fill:var(--bg);text-anchor:middle;font-size:6.4px}
.kj-over{position:absolute;inset:0;z-index:2;background:var(--bg);border-radius:inherit}
.kj-over svg path.st{stroke:var(--ink);opacity:1;stroke-width:5}
.kj-say{text-align:center;font-weight:700;margin:8px 0 0;min-height:1.6em}
.kj-say.bad{color:var(--shu)}
.kj-res{margin:12px auto 0;max-width:34em;border:2px solid var(--shu);border-radius:12px;padding:8px 14px;text-align:center;font-weight:700}
.kj-res p{margin:2px 0}
.kj-res.good{border-color:var(--ok)}
.start.alt{margin-top:10px}
#kj-go,#kj-draw{display:block}
.tiles.sm.kj-tiles{grid-template-columns:1fr 1fr}
@media(min-width:620px){.tiles.sm.kj-tiles{grid-template-columns:repeat(4,1fr)}}
.kj-pad svg path.st.miss{stroke-width:4.4}
.kj-cue{font-size:22px;font-weight:800;text-align:center;margin:4px 0 0}
.kj-cue small{display:block;font-size:15px;font-weight:500;color:var(--mute)}
.kj-qk{font-size:clamp(64px,18vw,96px);font-weight:700;line-height:1.1;text-align:center;margin:6px 0 10px}
.kj-opt-k{font-size:34px;line-height:1.3}
`;
  document.head.appendChild(st);

  const today = () => A.rollDay();
  const cards = () => { const S = A.S; if (!S.kj || typeof S.kj !== "object") S.kj = {}; return S.kj; };
  // Drawing is remembered separately from recognising: its cards are kept beside the others under "w:" + the kanji.
  const known = () => Object.keys(cards()).filter(c => c.slice(0, 2) !== "w:");
  const wcard = c => cards()["w:" + c];
  const load = () => KD ? Promise.resolve(KD) : fetch("kanji.json").then(r => r.json()).then(d => (KD = d));
  const byC = c => KD.k.find(x => x.c === c);
  const readings = r => { const parts = String(r).split("、"); return { on: parts.filter(x => /[ァ-ヶ]/.test(x)).join("、"), kun: parts.filter(x => /[ぁ-ん]/.test(x)).map(x => x.toLowerCase()).join("、") }; };
  function newToday() { const t = today(), C = cards(); return known().filter(c => C[c].f === t).length; }
  function lists() {
    const C = cards(), t = today();
    const due = KD.k.filter(k => C[k.c] && C[k.c].d <= t).map(k => k.c);
    const fresh = KD.k.filter(k => !C[k.c]).map(k => k.c);
    const wdue = KD.k.filter(k => C[k.c] && (!wcard(k.c) || wcard(k.c).d <= t)).sort((a, b) => (wcard(a.c) ? wcard(a.c).d : 1e9) - (wcard(b.c) ? wcard(b.c).d : 1e9)).map(k => k.c);
    return { due, fresh, wdue, room: Math.max(0, NEW_A_DAY - newToday()) };
  }
  function summary() {
    if (!KD) { load().then(() => {}); const C = cards(), n = known().length, t = today(); return { due: known().filter(c => C[c].d <= t).length, fresh: Math.max(0, NEW_A_DAY - newToday()), known: known().filter(c => C[c].i >= 7).length, started: n, draw: 0, total: 102 }; }
    const l = lists(), C = cards(); return { known: known().filter(c => C[c].i >= 7).length, started: known().length, draw: l.wdue.length, due: l.due.length, fresh: Math.min(l.room, l.fresh.length), total: KD.k.length };
  }

  // ---------- stroke-order drawing ----------
  function strokeSVG(k, opts) {
    opts = opts || {};
    const nums = opts.nums ? k.n.map((p, i) => `<text x="${p[0]}" y="${p[1]}">${i + 1}</text>`).join("") : "";
    return `<svg viewBox="0 0 109 109" aria-label="${esc(k.c)} stroke order">${opts.ghost ? k.s.map(d => `<path class="ghost" d="${d}"/>`).join("") : ""}${k.s.map((d, i) => `<path class="st ${opts.miss && opts.miss.includes(i) ? "miss" : ""}" d="${d}"/>`).join("")}${nums}</svg>`;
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
    const well = KD.k.filter(k => C[k.c] && C[k.c].i >= 7).length, draw = KD.k.filter(k => wcard(k.c) && wcard(k.c).r > 0).length, wn = Math.min(6, l.wdue.length);
    $("#card").innerHTML = `<button class="back" data-go="learn">← Learn</button><h1 class="h1">Kanji</h1>
      <p class="lede">The ${KD.k.length} N5 kanji: meaning, readings, a memory hook and stroke order, then practice writing them.</p>
      <div class="tiles sm kj-tiles"><div class="tile"><b>${known().length}</b><span>started</span></div><div class="tile"><b>${well}</b><span>known well</span></div><div class="tile"><b>${draw}</b><span>drawn from memory</span></div><div class="tile"><b>${l.due.length}</b><span>due now</span></div></div>
      <button class="start" id="kj-go" ${l.due.length || n ? "" : "disabled"}><b>${l.due.length || n ? "Start a kanji session" : "All caught up"}</b><span>${l.due.length || n ? `${l.due.length} to review${n ? ` · ${n} new` : ""} · meanings, readings, look-alikes and drawing` : "New kanji unlock tomorrow. Tap any kanji below to study it."}</span></button>
      <button class="start alt" id="kj-draw" ${wn ? "" : "disabled"}><b>${wn ? "Practise drawing" : "No drawing due"}</b><span>${wn ? `${wn} kanji${l.wdue.length > wn ? ` of ${l.wdue.length} waiting` : ""} · trace, half the guide, then from memory` : known().length ? "Come back tomorrow, or tap a kanji below to draw it." : "Start a kanji session first."}</span></button>
      <h2 class="sech">All N5 kanji</h2><p class="note">Tap one to see it drawn stroke by stroke. Green: known well. Red outline: due. Dashed: not started.</p>
      <div class="kj-grid">${KD.k.map(k => { const c = C[k.c]; return `<button class="kj-t ${!c ? "new" : c.d <= t ? "due" : c.i >= 7 ? "known" : ""}" data-k="${esc(k.c)}" lang="ja" aria-label="${esc(k.c)}: ${esc(k.m)}">${esc(k.c)}</button>`; }).join("")}</div>
      <p class="note" style="margin-top:14px">${esc(KD.src)}</p>`;
    $("#kj-go").onclick = () => startSession();
    $("#kj-draw").onclick = () => startSession(drawing(l.wdue.slice(0, 6)));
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
    A.sub(k.c); $("#kj-back").onclick = () => A.up(home);
    $("#kj-write").onclick = () => startSession([...steps(c), qWrite(k)].map(q => Object.assign(q, { free: 1 })));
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
  const qWrite = k => ({ t: "write", c: k.c, m: "mem" });
  // The guided steps before drawing from memory. One- and two-stroke kanji only need the tracing.
  const steps = c => [{ t: "write", c, m: "trace" }].concat(byC(c).s.length > 2 ? [{ t: "write", c, m: "half" }] : []);
  // Drawing questions in threes, so that a couple of other kanji come between the guide and the blank pad.
  function drawing(cs) {
    const out = [], mem = c => qWrite(byC(c)), ready = c => wcard(c) && wcard(c).r > 0;
    for (let i = 0; i < cs.length; i += 3) { const g = cs.slice(i, i + 3); g.forEach(c => { if (!ready(c)) out.push(...steps(c)); }); g.forEach(c => out.push(mem(c))); }
    return out;
  }

  // ---------- session ----------
  function startSession(list) {
    let qs = list;
    if (!qs) {
      const l = lists(), C = cards(); qs = [];
      A.shuffle(l.due.slice()).slice(0, 15).forEach(c => { const k = byC(c), r = Math.random(), card = C[c];
        qs.push(r < .35 && card.i < 7 ? qMeaning(k) : r < .7 ? qReading(k) : qPick(k)); });
      qs.push(...drawing(l.wdue.slice(0, l.fresh.length && l.room ? 3 : 5)));
      const fresh = l.fresh.slice(0, Math.min(l.room, l.fresh.length));
      // New kanji: study it, trace it and draw it with half the guide. Meaning and drawing from memory come later, once it has had time to fade.
      fresh.forEach(c => { const k = byC(c); qs.push({ t: "learn", c }, ...steps(c), qMeaning(k)); });
      fresh.forEach(c => qs.push(qPick(byC(c))));
      fresh.forEach(c => qs.push(qWrite(byC(c))));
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
    if (q.t === "write") {
      const key = "w:" + q.c;
      if (C[q.c] && !KS.graded[key]) { KS.graded[key] = 1; C[key] = JP.grade(C[key], g, t); if (!ok) C[key].d = t + 1; }
      // Missed it: go through the guide again, then try once more after the next question or two.
      if (!ok && !q.again) { const at = Math.min(KS.qs.length, KS.i + 2), x = { free: q.free, again: 1 }; KS.qs.splice(at, 0, ...steps(q.c).slice(0, 1).map(s => Object.assign(s, x))); KS.qs.splice(Math.min(KS.qs.length, at + 3), 0, Object.assign(qWrite(byC(q.c)), x)); }
    } else if (!q.free) {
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
  // Compares strokes with the KanjiVG shapes. Points run from 0 to 1 across the pad.
  const shapes = {};
  const N = 20, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function model(k) {
    return shapes[k.c] || (shapes[k.c] = k.s.map(d => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); const L = p.getTotalLength(); return Array.from({ length: N }, (_, i) => { const q = p.getPointAtLength(L * i / (N - 1)); return [q.x / 109, q.y / 109]; }); }));
  }
  const len = l => l.reduce((s, p, i) => i ? s + dist(p, l[i - 1]) : 0, 0);
  function even(l) { // the same number of points, evenly spaced
    const T = len(l); if (!T) return Array.from({ length: N }, () => l[0]); const out = [l[0]]; let i = 1, run = 0, a = l[0];
    while (out.length < N - 1 && i < l.length) { const want = T * out.length / (N - 1), d = dist(a, l[i]); if (run + d >= want && d) { const f = (want - run) / d; a = [a[0] + (l[i][0] - a[0]) * f, a[1] + (l[i][1] - a[1]) * f]; out.push(a); run = want; } else { run += d; a = l[i++]; } }
    while (out.length < N) out.push(l[l.length - 1]); return out;
  }
  const apart = (a, b) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / N;
  function compare(line, m) {
    const u = even(line), f = apart(u, m), b = apart(u.slice().reverse(), m), r = len(line) / Math.max(.03, len(m));
    return { f, b, ok: f < .13 && f <= b * 1.1 && r > .45 && r < 2.2, back: b < .13 && b < f * .7 && len(m) > .1, r };
  }
  // One guided stroke: is it the next one, and if not, what to change?
  function check1(line, k, i) {
    const M = model(k), c = compare(line, M[i]), nearer = M.findIndex((m, x) => { if (x <= i) return false; const d = compare(line, m); return d.ok && d.f < c.f * .6; });
    if (nearer > 0) return { why: `That's stroke ${nearer + 1}. Stroke ${i + 1} comes first.` }; if (c.ok) return { ok: 1 };
    if (c.back) return { why: "Right line, but draw it the other way. Start at the dot." };
    const j = M.findIndex((m, x) => x > i && compare(line, m).ok); if (j > 0) return { why: `That's stroke ${j + 1}. Stroke ${i + 1} comes first.` };
    if (c.f < .2 && c.r <= .45) return { why: "Right place, but make it longer." };
    return { why: dist(line[0], M[i][0]) > .2 ? "It starts somewhere else. Start at the dot." : "Right start, but it goes a different way." };
  }
  // A whole drawing from memory. Size and position don't matter much, so it's tried as drawn, fitted to the whole
  // kanji, and fitted to as many strokes as were drawn (for an unfinished one); the best fit counts.
  const box = L => { const p = L.flat(), x = p.map(a => a[0]), y = p.map(a => a[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  function fitTo(U, M, to) {
    let F = U; if (to) { const a = box(U), b = box(to), z = Math.max(b[2] - b[0], b[3] - b[1]) / Math.max(a[2] - a[0], a[3] - a[1], .05), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, dx = (b[0] + b[2]) / 2, dy = (b[1] + b[3]) / 2; F = U.map(l => l.map(p => [(p[0] - cx) * z + dx, (p[1] - cy) * z + dy])); }
    const pairs = []; F.forEach((l, u) => M.forEach((m, i) => { const c = compare(l, m), d = Math.min(c.f, c.b); if (d < .14 && c.r > .45 && c.r < 2.2) pairs.push({ u, i, d, s: d + (u === i ? 0 : .02), back: c.b < c.f * .7 && len(m) > .1 }); }));
    pairs.sort((x, y) => x.s - y.s); const at = {}, used = {}; let sum = 0; pairs.forEach(p => { if (at[p.i] === undefined && used[p.u] === undefined) { at[p.i] = p; used[p.u] = 1; sum += p.d; } });
    const hit = Object.keys(at).length; return { at, used, cost: (sum + (M.length - hit + U.length - hit) * .3) / M.length };
  }
  const best = (U, M) => [null, M, U.length < M.length ? M.slice(0, U.length) : null].map((to, i) => i && !to ? null : fitTo(U, M, to)).filter(Boolean).sort((a, b) => a.cost - b.cost)[0];
  function checkAll(lines, k) {
    const M = model(k), U = lines.filter(l => l.length); if (!U.length) return { none: 1, miss: M.map((_, i) => i), text: ["Nothing drawn yet. Watch the strokes, then you'll get another go."], g: "again" };
    const B = best(U, M), at = B.at, used = B.used;
    const miss = M.map((_, i) => i).filter(i => !at[i]), extra = U.length - Object.keys(used).length, back = Object.values(at).filter(p => p.back).map(p => p.i + 1).sort((x, y) => x - y), seq = M.map((_, i) => at[i] && at[i].u).filter(x => x !== undefined), order = seq.some((x, i) => i && x < seq[i - 1]);
    // Does it look more like a different kanji? Only those with the same number of strokes as were drawn.
    const other = KD.k.filter(x => x.c !== k.c && x.s.length === U.length).map(x => ({ x, c: best(U, model(x)).cost })).sort((a, b) => a.c - b.c)[0];
    if (other && other.c < .09 && other.c < B.cost * .72) return { miss, like: other.x.c, text: [`That looks like ${other.x.c} (${other.x.m}). This one is made of: ${k.p}.`], g: "again" };
    const text = [], list = x => x.length > 1 ? x.slice(0, -1).join(", ") + " and " + x[x.length - 1] : x[0], n = M.length;
    if (miss.length) text.push(miss.length === n ? "The shape doesn't match yet." : miss.length > 3 ? `${n - miss.length} of ${n} strokes match. The rest are in red.` : `Stroke${miss.length > 1 ? "s" : ""} ${list(miss.map(i => i + 1))} ${miss.length > 1 ? "are" : "is"} missing or a different shape (in red).`);
    if (extra > 0 && U.length > n) text.push(`You drew ${U.length} strokes. It has ${n}.`); else if (U.length < n && miss.length) text.push(`You drew ${U.length} of ${n} strokes. Joining two into one counts as one.`);
    if (order) text.push("The strokes are there, but in a different order. Watch the numbers."); if (back.length) text.push(`Stroke${back.length > 1 ? "s" : ""} ${list(back)} went the other way.`);
    const g = !miss.length && !extra ? (order || back.length ? "hard" : "good") : n > 6 && miss.length < 2 && Math.abs(U.length - n) < 2 && miss.length + extra < 3 ? "hard" : "again";
    return { miss, text: text.length ? text : [n > 1 ? `All ${n} strokes, in the right order.` : "That's it."], g };
  }
  const half = k => Math.ceil(k.s.length / 2);
  function writeHTML(q, k) {
    const r = readings(k.r), n = k.s.length, guided = q.m !== "mem", kinds = { trace: "Trace it", half: "Half the guide", mem: q.again ? "Try it again from memory" : "Draw it from memory" };
    const cue = `<span class="lx-kind">${kinds[q.m]}</span><p class="kj-cue">“${esc(k.m)}”<small lang="ja">${esc([r.kun, r.on].filter(Boolean).join(" · "))}</small></p>`;
    if (guided) {
      const at = q.at || 0, done = at >= n, see = q.m === "trace" ? n : half(k);
      return `${cue}<div class="kj-pad guided" id="kj-pad"><svg viewBox="0 0 109 109" aria-hidden="true">${k.s.map((d, i) => i < at ? `<path class="done" d="${d}"/>` : i < see || (i === at && q.bad > 1) ? `<path class="${i === at ? "next" : "ghost"}" d="${d}"/>` : "").join("")}${!done && (at < see || q.bad) ? (() => { const p = model(k)[at][0]; return `<circle class="dot" cx="${p[0] * 109}" cy="${p[1] * 109}" r="4.6"/><text x="${p[0] * 109}" y="${p[1] * 109 + 2.2}">${at + 1}</text>`; })() : ""}</svg><canvas id="kj-cv"></canvas></div>
        <p class="kj-say ${q.why ? "bad" : ""}" role="status">${done ? "いいですね！ All the strokes, in order." : q.why ? esc(q.why) : at < see ? `Stroke ${at + 1} of ${n}. Start at the dot.` : `Stroke ${at + 1} of ${n}. This one's from memory.`}</p>
        <div class="kj-hook"><small>${esc(k.p)}</small>${esc(k.h)}</div>
        ${done ? `<button class="lx-go next" id="kj-next">${q.m === "trace" && n > 2 ? "Next: half the guide →" : "Continue →"}</button>` : `<div class="kj-tools"><button class="lx-play" id="kj-watch">▶ Watch it drawn</button><button class="btn ghostb" id="kj-skip">Skip</button></div>`}`;
    }
    const v = q.shown && q.v;
    return `${cue}<div class="kj-pad" id="kj-pad"><canvas id="kj-cv"></canvas>${q.shown ? strokeSVG(k, { miss: v ? v.miss : [], nums: 1 }) : q.hint > 1 ? `<svg viewBox="0 0 109 109" aria-hidden="true"><path class="hint" d="${k.s[Math.min(n - 1, q.hintAt)]}"/></svg>` : ""}</div>
      <div class="kj-tools">${q.shown ? `<button class="lx-play" id="kj-replay">▶ Draw it again</button>` : `<button class="btn" id="kj-show">Check</button><button class="btn ghostb" id="kj-hint">${q.hint ? "Next stroke" : "Hint"}</button><button class="btn ghostb" id="kj-undo" aria-label="Undo last stroke">↶ Undo</button><button class="btn ghostb" id="kj-clear">Clear</button>`}</div>
      ${q.shown ? `<div class="kj-res ${v.g}">${v.text.map(t => `<p>${esc(t)}</p>`).join("")}</div>` : q.hint ? `<div class="kj-hook"><small>${esc(k.p)}</small>${esc(k.h)}</div>` : `<p class="note" style="text-align:center;margin:6px 0 0">${n} stroke${n > 1 ? "s" : ""}. Picture its parts first. Stuck? A hint tells you what it's made of, then shows one stroke at a time.</p>`}
      ${q.shown ? `<div class="kj-hook"><small>${esc(k.p)}</small>${esc(k.h)}</div><p class="lx-ask" style="text-align:center;margin-top:12px">How did you do?</p><div class="grades">${[["again", "Couldn't"], ["hard", "Nearly"], ["good", "Got it"], ["easy", "Easy"]].map(([g, l]) => `<button data-g="${g}" class="${g === v.g ? "sug" : ""}">${l}</button>`).join("")}</div>${q.again ? "" : `<p class="note" style="text-align:center">“Couldn't” brings it back in a moment, with the guide.</p>`}` : ""}`;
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
    const guided = q.m !== "mem";
    // Guided drawing: the right stroke snaps into place; a wrong one fades and says what to change.
    const stroke = l => {
      if (len(l) < .02 && len(model(k)[q.at || 0]) > .1) { q.lines = []; return redraw(); }   // a stray tap
      const at = q.at || 0, v = check1(l, k, at); q.lines = [];
      if (v.ok) { q.at = at + 1; q.bad = 0; q.why = ""; try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} if (q.at >= k.s.length) { KS.xp += 1; A.addXP(1); A.save(["meta"]); A.renderStats(); } } else { q.bad = (q.bad || 0) + 1; q.why = q.bad > 1 ? v.why + " Follow the red line." : v.why; }
      const y = window.scrollY; render(); window.scrollTo(0, y);
    };
    let cur = null, active = null, startT = 0, startSize = 0;
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    const begin = e => { active = e.pointerId; penDown = true; startT = performance.now(); startSize = contact(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = [pt(e)]; q.lines.push(cur); redraw(); };
    const end = e => { if (e && e.pointerId !== active) return; const l = cur; active = null; cur = null; penDown = false; if (l && guided) stroke(l); };
    const drop = () => { if (cur) { const i = q.lines.lastIndexOf(cur); if (i >= 0) q.lines.splice(i, 1); } cur = null; end(); redraw(); };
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
    if (guided) {
      if ((q.at || 0) >= k.s.length) { cv.onpointerdown = e => e.preventDefault(); const p = pad.querySelector("svg"); if (p) p.classList.add("full"); }
      const w = $("#kj-watch"); if (w) w.onclick = () => { const o = document.createElement("div"); o.className = "kj-over"; o.innerHTML = strokeSVG(k, { nums: 1 }); pad.appendChild(o); animate(o.firstChild, 70); const T = k.s.reduce((t, d, i) => t + Math.max(.25, len(model(k)[i]) * 109 / 70) + .12, .9); setTimeout(() => o.remove(), T * 1000); o.onclick = () => o.remove(); };
      const sk = $("#kj-skip"); if (sk) sk.onclick = () => { KS.i++; render(); window.scrollTo({ top: 0 }); };
    }
    const un = $("#kj-undo"); if (un) un.onclick = () => { q.lines.pop(); redraw(); };
    const cl = $("#kj-clear"); if (cl) cl.onclick = () => { q.lines = []; redraw(); };
    const hb = $("#kj-hint"); if (hb) hb.onclick = () => { q.hint = (q.hint || 0) + 1; q.hintAt = q.lines.length; const y = window.scrollY; render(); window.scrollTo(0, y); };
    const sh = $("#kj-show"); if (sh) sh.onclick = () => { q.v = checkAll(q.lines, k); if (q.hint > 1 && /good/.test(q.v.g)) { q.v.g = "hard"; q.v.text.push("You used a stroke hint, so it comes back sooner."); } q.shown = 1; render(); setTimeout(() => animate($("#kj-pad svg"), 150), 60); };
    const rp = $("#kj-replay"); if (rp) rp.onclick = () => animate($("#kj-pad svg"), 150);
    $("#card").querySelectorAll("[data-g]").forEach(b => b.onclick = () => { q.graded = 1; mark(q, b.dataset.g); KS.i++; render(); window.scrollTo({ top: 0 }); });
    const nx = $("#kj-next"); if (nx) nx.onclick = () => { KS.i++; render(); window.scrollTo({ top: 0 }); };
    $("#kj-x").onclick = () => finish(true);
  }

  function finish(early) {
    const s = KS; KS = null; A.focus(false); penDown = false; document.body.classList.remove("kj-writing");
    if (!s || (!s.done && early)) return A.route === "kanji" ? home() : A.back();
    s.done = s.done || 0;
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
  window.KANJI = { detail: c => load().then(() => { A.go("kanji"); setTimeout(() => detail(c), 60); }), draw: () => load().then(() => startSession(drawing(lists().wdue.slice(0, 6)))), states: () => KD ? KD.k.map(k => { const C = cards(), a = C[k.c], b = wcard(k.c); return { c: k.c, m: k.m, r: !a ? 0 : a.i >= 7 ? 2 : 1, w: !b ? 0 : b.i >= 7 ? 2 : b.r > 0 ? 1 : 0 }; }) : [], open, summary, stop, _load: load, look: c => { const k = KD && byC(c); return k ? k.l : []; } };
})();
