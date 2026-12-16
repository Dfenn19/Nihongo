/* Lessons: interactive Minna no Nihongo lessons and homework with instant feedback.
   Uses the main app through window.APP (set up in index.html). */
(function () {
  "use strict";
  const A = window.APP;
  if (!A) return;
  const { $, esc, ruby, JP } = A;

  let LD = null;   // lessons.json
  let R = null;    // the lesson run in progress

  // ---------- styles ----------
  const st = document.createElement("style");
  st.textContent = `
.lx-hero{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:flex-end;justify-content:space-between;margin-bottom:6px}
.lx-hero h2{font-size:28px;margin:0;line-height:1.1}
.lx-hero p{margin:4px 0 0;color:var(--mute)}
.lx-pills{display:flex;gap:8px;flex-wrap:wrap}
.lx-pill{border-radius:999px;padding:6px 12px;background:var(--panel,var(--ai-soft));font-weight:700;font-variant-numeric:tabular-nums}
.lx-cont{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15em),1fr));gap:10px;margin:16px 0 6px}
.lx-cbtn{text-align:left;border:2px solid var(--shu);background:var(--shu-soft);border-radius:16px;padding:14px 16px;min-height:84px}
.lx-cbtn b{display:block;font-size:20px}.lx-cbtn span{color:var(--mute);font-size:14px}
.lx-sec{font-size:15px;color:var(--mute);margin:20px 0 8px;font-weight:700}
.lx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(4.6em,1fr));gap:8px}
.lx-tile{position:relative;border:1.5px solid var(--line);background:var(--bg);border-radius:14px;padding:8px 4px 6px;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.lx-tile b{font-size:20px;line-height:1}
.lx-tile .s{font-size:12px;letter-spacing:1px;color:var(--line)}
.lx-tile .s i{font-style:normal;color:#e0a100}
.lx-tile.later{opacity:.55}
.lx-tile.now{border-color:var(--shu);border-width:2px}
.lx-tile.learnt{background:color-mix(in srgb,var(--ok) 10%,var(--bg))}
.lx-tile .hw{position:absolute;top:4px;right:5px;width:7px;height:7px;border-radius:50%;background:var(--ai)}
.lx-note{color:var(--mute);font-size:14px;margin:10px 0 0}
.lx-back{border:0;background:none;color:var(--ai);font-weight:700;padding:6px 0;min-height:40px}
.lx-pts{list-style:none;padding:0;margin:12px 0 18px;display:grid;gap:8px}
.lx-pts li{border:1px solid var(--line);border-radius:12px;padding:10px 14px}
.lx-pts b{font-size:18px}.lx-pts span{display:block;color:var(--mute);font-size:14px}
.lx-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15em),1fr));gap:10px}
.lx-act{text-align:left;border:2px solid var(--ink);background:var(--ink);color:var(--bg);border-radius:16px;padding:16px;min-height:90px}
.lx-act.alt{background:var(--bg);color:var(--ink)}
.lx-act b{display:block;font-size:21px}.lx-act span{font-size:14px;opacity:.8}
.lx-bar{display:flex;align-items:center;gap:10px;margin:-4px 0 16px}
.lx-x{border:0;background:none;font-size:22px;line-height:1;min-width:40px;min-height:40px;color:var(--mute)}
.lx-prog{flex:1;height:12px;border-radius:999px;background:var(--line);overflow:hidden}
.lx-prog i{display:block;height:100%;background:var(--ok);border-radius:999px;transition:width .35s}
.lx-combo{font-weight:800;color:var(--shu);min-width:3.2em;text-align:right;font-variant-numeric:tabular-nums}
.lx-combo.pop{animation:lxpop .4s}
@keyframes lxpop{50%{transform:scale(1.35)}}
.lx-kind{display:inline-block;border-radius:999px;padding:3px 11px;background:var(--ai-soft);color:var(--ai);font-weight:700;font-size:14px;margin-bottom:10px}
.lx-ask{font-size:15px;color:var(--mute);margin:0 0 6px}
.lx-q{font-size:clamp(22px,4.6vw,28px);line-height:1.9;margin:4px 0 6px}
.lx-en{color:var(--mute);margin:0 0 14px}
.lx-blank{display:inline-block;min-width:3.5em;border-bottom:3px solid var(--ai);margin:0 3px;text-align:center;color:var(--ai);font-weight:700}
.lx-blank.ok{border-color:var(--ok);color:var(--ok)}.lx-blank.no{border-color:var(--shu);color:var(--shu)}
.lx-opts{display:grid;gap:10px}
.lx-opt{display:flex;align-items:center;gap:12px;text-align:left;border:2px solid var(--line);border-bottom-width:4px;background:var(--bg);border-radius:14px;padding:10px 14px;min-height:56px;font-size:20px;line-height:1.7;transition:transform .08s}
.lx-opt:active{transform:translateY(2px)}
.lx-opt .k{flex:none;width:28px;height:28px;border-radius:8px;border:1.5px solid var(--line);display:grid;place-items:center;font-size:14px;color:var(--mute);font-weight:700}
.lx-opt.en{font-size:17px;line-height:1.4}
.lx-opt.is{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,var(--bg))}
.lx-opt.no{border-color:var(--shu);background:var(--shu-soft);animation:lxshake .35s}
.lx-opt[disabled]{cursor:default}
@keyframes lxshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.lx-play{border:1.5px solid var(--line);background:var(--bg);border-radius:12px;min-height:44px;padding:0 14px;font-weight:700;margin:0 6px 8px 0}
.lx-big{font-size:22px;min-height:64px;padding:0 26px;border-color:var(--ai);color:var(--ai)}
.lx-line{min-height:64px;border:2px dashed var(--line);border-radius:14px;padding:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 14px}
.lx-line:empty::before{content:"Tap the words in order";color:var(--mute);font-size:15px;padding:0 6px}
.lx-bank{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.lx-tok{border:2px solid var(--line);border-bottom-width:4px;background:var(--bg);border-radius:12px;padding:4px 12px;font-size:20px;line-height:1.8;min-height:48px}
.lx-tok.used{visibility:hidden}
.lx-tok.bad{border-color:var(--shu);background:var(--shu-soft)}
.lx-tok.good{border-color:var(--ok)}
.lx-go{width:100%;min-height:54px;border-radius:14px;border:0;background:var(--ok);color:#fff;font-weight:800;font-size:18px;margin-top:6px}
.lx-go[disabled]{background:var(--line);color:var(--mute);cursor:default}
.lx-go.next{background:var(--ink);color:var(--bg)}
.lx-fb{border-radius:16px;padding:14px 16px;margin:14px 0 4px;animation:lxup .25s ease-out}
.lx-fb.ok{background:color-mix(in srgb,var(--ok) 14%,var(--bg));border:1.5px solid var(--ok)}
.lx-fb.no{background:var(--shu-soft);border:1.5px solid var(--shu)}
.lx-fb h3{margin:0 0 6px;font-size:20px}
.lx-fb.ok h3{color:var(--ok)}.lx-fb.no h3{color:var(--shu)}
.lx-fb p{margin:6px 0}
.lx-fb .lab{display:block;font-weight:800;font-size:14px;color:var(--mute);margin-top:8px}
.lx-fb .sent{font-size:20px;line-height:1.9;margin:8px 0 2px}
.lx-xp{position:fixed;left:50%;top:38%;transform:translate(-50%,0);font-size:34px;font-weight:900;color:var(--ok);pointer-events:none;animation:lxfloat .9s ease-out forwards;z-index:20}
@keyframes lxfloat{to{transform:translate(-50%,-70px);opacity:0}}
@keyframes lxup{from{transform:translateY(10px);opacity:0}}
.lx-intro .pat{font-size:clamp(26px,5vw,34px);font-weight:900;line-height:1.4;margin:4px 0}
.lx-intro .mean{font-size:19px;color:var(--mute);margin:0 0 14px}
.lx-intro h4{margin:14px 0 4px;font-size:14px;color:var(--mute)}
.lx-intro .watch{border-left:3px solid var(--shu);padding:6px 12px;border-radius:0 10px 10px 0;background:var(--shu-soft)}
.lx-ex{list-style:none;padding:0;margin:6px 0 0;display:grid;gap:8px}
.lx-ex li{border:1px solid var(--line);border-radius:12px;padding:8px 12px}
.lx-ex .jp{font-size:20px;line-height:1.9}.lx-ex .e{color:var(--mute);font-size:15px}
.lx-end{text-align:center}
.lx-stars{font-size:46px;letter-spacing:6px;margin:6px 0;color:var(--line)}
.lx-stars i{font-style:normal;color:#e0a100;display:inline-block;animation:lxpop .5s backwards}
.lx-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
.lx-tiles div{border:1px solid var(--line);border-radius:14px;padding:10px 6px}
.lx-tiles b{display:block;font-size:24px}.lx-tiles span{font-size:13px;color:var(--mute)}
.lx-miss{text-align:left;list-style:none;padding:0;margin:8px 0 16px;display:grid;gap:8px}
.lx-miss li{border:1px solid var(--line);border-left:4px solid var(--shu);border-radius:10px;padding:8px 12px}
.lx-miss .jp{font-size:18px;line-height:1.8}
.lx-miss .why{color:var(--mute);font-size:14px}
.lx-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:10px}
.lx-row button{min-height:50px;border-radius:12px;padding:0 18px;font-weight:700;border:1.5px solid var(--ink);background:var(--bg)}
.lx-row button.pri{background:var(--ink);color:var(--bg)}
`;
  document.head.appendChild(st);

  // ---------- helpers ----------
  const KINDS = ["g", "v", "p", "d", "w", "k"];
  const pts = l => A.G.filter(p => p.l === l);
  const items = id => (LD && LD.items || []).filter(i => i.g === id);
  const hasHW = l => pts(l).some(p => items(p.id).length);
  const store = () => { const S = A.S; if (!S.lessons || typeof S.lessons !== "object") S.lessons = {}; return S.lessons; };
  const classLesson = () => +A.S.set.lesson || 35;
  const sayable = s => String(s).replace(/（[^）]*）/g, "").replace(/(^|\s)[AB]:\s*/g, "$1").trim();
  const fill = it => it.q.replace("＿＿", it.a);
  const blankHTML = (q, inner, cls) => ruby(q).replace("＿＿", `<span class="lx-blank ${cls || ""}">${inner || "&nbsp;"}</span>`);
  function starsTxt(n) { return "★".repeat(n) + "☆".repeat(3 - n); }
  function stars(n) { return Array.from({ length: 3 }, (_, i) => i < n ? `<i style="animation-delay:${i * .15}s">★</i>` : "★").join(""); }
  function streak() {
    const L = A.S.log || {}, t = A.rollDay();
    const any = e => e && (KINDS.some(k => e[k] && e[k][1]) || e.xp);
    let n = 0, d = any(L[t]) ? t : t - 1;
    while (any(L[d])) { n++; d--; }
    return n;
  }
  function loadData() {
    if (LD) return Promise.resolve(LD);
    return fetch("lessons.json").then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })).then(d => (LD = d));
  }

  // Short chime for right, low buzz for wrong.
  let ac = null;
  function sfx(ok) {
    if (A.S.set.sfx !== false) {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const t = ac.currentTime;
        (ok ? [[660, 0], [990, .09]] : [[200, 0], [160, .13]]).forEach(([f, d]) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = ok ? "sine" : "triangle"; o.frequency.value = f;
          g.gain.setValueAtTime(.0001, t + d);
          g.gain.exponentialRampToValueAtTime(ok ? .2 : .15, t + d + .02);
          g.gain.exponentialRampToValueAtTime(.0001, t + d + .2);
          o.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + .22);
        });
      } catch (e) {}
    }
    if (!ok && navigator.vibrate) { try { navigator.vibrate(70); } catch (e) {} }
  }
  function floatXP(n) {
    const d = document.createElement("div"); d.className = "lx-xp"; d.textContent = "+" + n + " XP";
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }

  // ---------- questions ----------
  function qChoice(it, p) { return { t: "choice", p, it, opts: A.shuffle([it.a, ...it.x.map(x => x[0])]) }; }
  function exPool(l) { return A.G.filter(p => Math.abs(p.l - l) <= 4).flatMap(p => p.ex.map(e => ({ e, p }))); }
  function qMeaning(p, e, l, listen) {
    const seen = new Set([e[1]]);
    const others = A.shuffle(exPool(l)).filter(x => !seen.has(x.e[1]) && seen.add(x.e[1])).slice(0, 3);
    if (others.length < 3) return null;
    const opts = A.shuffle([{ e, p }, ...others]);
    return { t: listen ? "listen" : "meaning", p, e, opts, ans: opts.findIndex(o => o.e === e) };
  }
  function qBuild(p, e) {
    const toks = e[0].split(" ").filter(Boolean);
    if (toks.length < 3 || toks.length > 9) return null;
    let tiles = toks.map((t, i) => ({ t, i }));
    for (let n = 0; n < 10; n++) { tiles = A.shuffle(tiles); if (tiles.map(x => x.t).join("|") !== toks.join("|")) break; }
    return { t: "build", p, e, toks, tiles };
  }
  function autoFor(p, l, both) {
    const ex = A.shuffle(p.ex.slice()), out = [];
    const b = qBuild(p, ex[0]); if (b) out.push(b);
    const m = qMeaning(p, ex[1] || ex[0], l, true); if (m) out.push(m);
    if (both) { const m2 = qMeaning(p, ex[2] || ex[0], l, false); if (m2) out.push(m2); }
    return out;
  }
  function learnSeq(l) {
    const out = [];
    pts(l).forEach(p => {
      out.push({ t: "intro", p });
      const au = A.shuffle(items(p.id)).slice(0, 2).map(it => qChoice(it, p));
      out.push(...au, ...autoFor(p, l, !au.length));
    });
    return out;
  }
  function hwSeq(l) {
    const out = [];
    pts(l).forEach(p => {
      const au = items(p.id).map(it => qChoice(it, p));
      out.push(...au, ...autoFor(p, l, au.length < 2));
    });
    return A.shuffle(out).slice(0, 24);
  }
  function copyQ(q) {
    const c = Object.assign({}, q, { retry: (q.retry || 0) + 1, pick: undefined, line: undefined });
    if (q.t === "choice") c.opts = A.shuffle(q.opts.slice());
    if (q.t === "build") c.tiles = A.shuffle(q.tiles.slice());
    if (q.t === "meaning" || q.t === "listen") { c.opts = A.shuffle(q.opts.slice()); c.ans = c.opts.findIndex(o => o.e === q.e); }
    return c;
  }

  // ---------- screens ----------
  function open() {
    R = null;
    $("#card").innerHTML = `<p class="hint">Loading lessons…</p>`;
    $("#side").innerHTML = "";
    loadData().then(home);
  }

  function home() {
    R = null;
    const S = A.S, done = store(), now = classLesson();
    const tile = l => {
      const d = done[l] || {}, s = d.s || 0;
      const first = pts(l)[0];
      return `<button class="lx-tile ${l > now ? "later" : ""} ${l === now ? "now" : ""} ${d.lr || s ? "learnt" : ""}" data-l="${l}" aria-label="Lesson ${l}${first ? ": " + esc(JP.plain(first.t)) : ""}${s ? ", " + s + " stars" : ""}">
        ${hasHW(l) ? '<span class="hw" title="Homework set"></span>' : ""}<b>${l}</b><span class="s">${stars(s)}</span></button>`;
    };
    const cont = [now - 1, now].filter(l => l >= 1 && l <= 50).map(l => {
      const d = done[l] || {};
      const what = !d.lr ? "Learn it, then do the homework" : d.s ? `Best ${d.b}% · try for ${d.s < 3 ? "3 stars" : "a perfect score"}` : "Do the homework";
      return `<button class="lx-cbtn" data-l="${l}"><b>Lesson ${l} ${d.s ? starsTxt(d.s) : ""}</b><span>${esc(what)}</span></button>`;
    }).join("");
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map(tile).join("");
    $("#card").innerHTML = `<div class="lx-hero"><div><h2>Lessons</h2><p>Learn each Minna no Nihongo lesson, then do its homework. Every answer gets explained.</p></div>
      <div class="lx-pills"><span class="lx-pill">${S.xp || 0} XP</span><span class="lx-pill">${streak()} day streak</span></div></div>
      <p class="lx-sec" style="margin-top:14px">Your class</p><div class="lx-cont" style="margin-top:0">${cont}</div>
      <p class="lx-sec">N5 · lessons 1 to 25</p><div class="lx-grid">${range(1, 25)}</div>
      <p class="lx-sec">N4 · lessons 26 to 50</p><div class="lx-grid">${range(26, 50)}</div>
      <p class="lx-note">A blue dot means the lesson has a full homework set. Your class is at lesson ${now}; change it in Settings → Grammar up to lesson.</p>`;
    $("#card").querySelectorAll("[data-l]").forEach(b => b.onclick = () => lesson(+b.dataset.l));
  }

  function lesson(l) {
    R = null;
    const d = store()[l] || {}, ps = pts(l), hwN = hwSeq(l).length, lrN = learnSeq(l).filter(q => q.t !== "intro").length;
    $("#card").innerHTML = `<button class="lx-back" id="lx-home">← All lessons</button>
      <h2 style="font-size:28px;margin:4px 0 0">第${l}課 · Lesson ${l}</h2>
      ${d.s ? `<p class="lx-note" style="margin-top:2px">${starsTxt(d.s)} best homework score ${d.b}%</p>` : ""}
      <ul class="lx-pts">${ps.map(p => `<li><b>${ruby(p.t)}</b><span>${esc(p.m)}</span></li>`).join("")}</ul>
      <div class="lx-acts">
        <button class="lx-act" data-go="learn"><b>${d.lr ? "Learn it again" : "Learn it"}</b><span>Each grammar point explained, then ${lrN} quick questions with feedback</span></button>
        <button class="lx-act alt" data-go="hw"><b>Homework</b><span>${hwN} questions${hasHW(l) ? ", written for this lesson" : ""} · scored with stars</span></button>
      </div>`;
    $("#lx-home").onclick = home;
    $("#card").querySelectorAll("[data-go]").forEach(b => b.onclick = () => start(l, b.dataset.go));
    window.scrollTo({ top: 0 });
  }

  function start(l, kind, qs) {
    qs = qs || (kind === "learn" ? learnSeq(l) : hwSeq(l));
    if (!qs.length) { A.toast("No questions for this lesson yet."); return; }
    R = { l, kind, qs, i: 0, scored: 0, right: 0, combo: 0, best: 0, xp: 0, miss: [], missedPts: new Set(), total: qs.filter(q => q.t !== "intro").length };
    render();
  }

  function header() {
    const done = R.i, n = R.qs.length;
    return `<div class="lx-bar"><button class="lx-x" id="lx-quit" aria-label="Stop the lesson">✕</button>
      <div class="lx-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}"><i style="width:${Math.round(100 * done / n)}%"></i></div>
      <span class="lx-combo" id="lx-combo">${R.combo >= 2 ? "🔥" + R.combo : ""}</span></div>`;
  }

  function render() {
    const q = R.qs[R.i];
    if (!q) return finish();
    let body = "";
    if (q.t === "intro") body = introHTML(q.p);
    else if (q.t === "choice") body = choiceHTML(q);
    else if (q.t === "build") body = buildHTML(q);
    else body = meaningHTML(q);
    $("#card").innerHTML = header() + body;
    $("#lx-quit").onclick = quit;
    if (q.t === "intro") wireIntro(q);
    else if (q.t === "choice") wireChoice(q);
    else if (q.t === "build") wireBuild(q);
    else wireMeaning(q);
    if (q.t === "listen" && q.pick === undefined && A.S.set.autoplay) setTimeout(() => A.speak(q.e[0]), 250);
  }

  function quit() {
    if (R && R.i > 0 && R.xp) { saveXP(R.xp); R.xp = 0; A.save(["meta"]); }
    lesson(R.l);
  }

  // ---- intro card ----
  function introHTML(p) {
    return `<div class="lx-intro"><span class="lx-kind">New grammar · lesson ${p.l}</span>
      <p class="pat">${ruby(p.t)}</p><p class="mean">${esc(p.m)}</p>
      <h4>How to make it</h4><p>${esc(p.f)}</p>
      <h4>What it does</h4><p>${esc(p.n)}</p>
      ${p.v ? `<h4>Watch out</h4><p class="watch">${esc(p.v)}</p>` : ""}
      <h4>Examples (tap to hear)</h4>
      <ul class="lx-ex">${p.ex.map((e, i) => `<li><div class="jp">${ruby(e[0])}</div><div class="e">${esc(e[1])}</div><button class="lx-play" data-ex="${i}">▶ Play</button><button class="lx-play" data-ex="${i}" data-slow="1">Slow</button></li>`).join("")}</ul>
      <button class="lx-go next" id="lx-next" style="margin-top:16px">Got it, quiz me →</button></div>`;
  }
  function wireIntro(q) {
    $("#card").querySelectorAll("[data-ex]").forEach(b => b.onclick = () => A.speak(q.p.ex[+b.dataset.ex][0], !!b.dataset.slow));
    $("#lx-next").onclick = () => { R.i++; render(); window.scrollTo({ top: 0 }); };
  }

  // ---- fill the blank ----
  function choiceHTML(q) {
    const it = q.it, answered = q.pick !== undefined, ok = answered && q.opts[q.pick] === it.a;
    const blank = answered ? blankHTML(it.q, ruby(ok ? it.a : q.opts[q.pick]), ok ? "ok" : "no") : blankHTML(it.q);
    return `<span class="lx-kind">${q.retry ? "Try again" : "Fill the gap"} · ${ruby(q.p.t)}</span>
      <p class="lx-q" lang="ja">${blank}</p><p class="lx-en">${esc(it.en)}</p>
      <div class="lx-opts">${q.opts.map((o, i) => {
        const cls = answered ? (o === it.a ? "is" : i === q.pick ? "no" : "") : "";
        return `<button class="lx-opt ${cls}" data-o="${i}" ${answered ? "disabled" : ""} lang="ja"><span class="k">${i + 1}</span><span>${ruby(o)}</span></button>`;
      }).join("")}</div>
      ${answered ? feedbackChoice(q, ok) : ""}`;
  }
  function feedbackChoice(q, ok) {
    const it = q.it, s = fill(it);
    const sent = `<p class="sent" lang="ja">${ruby(sayable(s))}</p><button class="lx-play" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>`;
    if (ok) return `<div class="lx-fb ok"><h3>正解！ Correct</h3><p>${esc(it.ok)}</p>${sent}</div>${nextBtn()}`;
    const picked = q.opts[q.pick], why = (it.x.find(x => x[0] === picked) || [, ""])[1];
    return `<div class="lx-fb no"><h3>Not quite</h3>
      <span class="lab">Why「${ruby(picked)}」is wrong</span><p>${esc(why)}</p>
      <span class="lab">The answer is「${ruby(it.a)}」</span><p>${esc(it.ok)}</p>${sent}
      <p class="lx-note" style="margin-top:8px">This one comes back at the end of the lesson.</p></div>${nextBtn()}`;
  }
  function wireChoice(q) {
    const it = q.it;
    if (q.pick === undefined) {
      $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; answer(q, q.opts[q.pick] === it.a); });
    } else wireAfter(sayable(fill(it)));
  }

  // ---- put the words in order ----
  function buildHTML(q) {
    const answered = q.pick !== undefined;
    q.line = q.line || [];
    const ok = answered && q.pick;
    let lineHTML;
    if (answered) {
      const firstBad = q.line.findIndex((ti, i) => q.tiles[ti].t !== q.toks[i]);
      lineHTML = q.line.map((ti, i) => `<span class="lx-tok ${ok ? "good" : i >= firstBad ? "bad" : "good"}" lang="ja">${ruby(q.tiles[ti].t)}</span>`).join("");
    } else lineHTML = q.line.map((ti, i) => `<button class="lx-tok" data-back="${i}" lang="ja">${ruby(q.tiles[ti].t)}</button>`).join("");
    return `<span class="lx-kind">${q.retry ? "Try again" : "Build the sentence"} · ${ruby(q.p.t)}</span>
      <p class="lx-ask">Put the words in order to say:</p><p class="lx-q" style="font-size:22px;line-height:1.4">“${esc(q.e[1])}”</p>
      <div class="lx-line" id="lx-line">${lineHTML}</div>
      ${answered ? "" : `<div class="lx-bank">${q.tiles.map((x, i) => `<button class="lx-tok ${q.line.includes(i) ? "used" : ""}" data-t="${i}" lang="ja">${ruby(x.t)}</button>`).join("")}</div>
      <button class="lx-go" id="lx-check" ${q.line.length === q.tiles.length ? "" : "disabled"}>Check</button>`}
      ${answered ? feedbackBuild(q, ok) : ""}`;
  }
  function feedbackBuild(q, ok) {
    const sent = `<p class="sent" lang="ja">${ruby(q.e[0])}</p><button class="lx-play" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>`;
    if (ok) return `<div class="lx-fb ok"><h3>正解！ Correct</h3><p>That's the ${esc(JP.plain(q.p.t))} pattern: ${esc(q.p.f)}</p>${sent}</div>${nextBtn()}`;
    const firstBad = q.line.findIndex((ti, i) => q.tiles[ti].t !== q.toks[i]);
    const shouldBe = q.toks[firstBad], gotTok = q.tiles[q.line[firstBad]].t;
    return `<div class="lx-fb no"><h3>Not quite</h3>
      <span class="lab">What went wrong</span><p>${firstBad === 0 ? `You started with「${ruby(gotTok)}」, but the sentence starts with「${ruby(shouldBe)}」.` : `Your first ${firstBad === 1 ? "word was" : firstBad + " words were"} right. Then you put「${ruby(gotTok)}」where「${ruby(shouldBe)}」goes.`} The red words are out of place.</p>
      <span class="lab">The right order</span>${sent}
      <p>${esc(JP.plain(q.p.t))}: ${esc(q.p.f)}. Remember that Japanese puts the main verb last, and each particle comes straight after the word it marks.</p>
      <p class="lx-note">This one comes back at the end of the lesson.</p></div>${nextBtn()}`;
  }
  function wireBuild(q) {
    if (q.pick !== undefined) return wireAfter(q.e[0]);
    $("#card").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const i = +b.dataset.t; if (!q.line.includes(i)) { q.line.push(i); render(); } });
    $("#card").querySelectorAll("[data-back]").forEach(b => b.onclick = () => { q.line.splice(+b.dataset.back, 1); render(); });
    $("#lx-check").onclick = () => {
      const ok = q.line.map(ti => q.tiles[ti].t).join("|") === q.toks.join("|");
      q.pick = ok; answer(q, ok);
    };
  }

  // ---- meaning / listening ----
  function meaningHTML(q) {
    const answered = q.pick !== undefined, ok = answered && q.pick === q.ans, listen = q.t === "listen";
    const prompt = listen
      ? `<p class="lx-ask">Listen, then choose what it means.</p><button class="lx-play lx-big" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>${answered ? `<p class="lx-q" lang="ja">${ruby(q.e[0])}</p>` : ""}`
      : `<p class="lx-ask">What does this mean?</p><p class="lx-q" lang="ja">${ruby(q.e[0])}</p><button class="lx-play" id="lx-say">▶ Play</button>`;
    return `<span class="lx-kind">${q.retry ? "Try again" : listen ? "Listening" : "Meaning"} · ${ruby(q.p.t)}</span>${prompt}
      <div class="lx-opts" style="margin-top:8px">${q.opts.map((o, i) => {
        const cls = answered ? (i === q.ans ? "is" : i === q.pick ? "no" : "") : "";
        return `<button class="lx-opt en ${cls}" data-o="${i}" ${answered ? "disabled" : ""}><span class="k">${i + 1}</span><span>${esc(o.e[1])}</span></button>`;
      }).join("")}</div>${answered ? feedbackMeaning(q, ok) : ""}`;
  }
  function feedbackMeaning(q, ok) {
    const p = q.p, listen = q.t === "listen";
    const uses = `It uses ${esc(JP.plain(p.t))} (${esc(p.m)}): ${esc(p.f)}.`;
    if (ok) return `<div class="lx-fb ok"><h3>正解！ Correct</h3><p>「${ruby(q.e[0])}」means “${esc(q.e[1])}”. ${uses}</p></div>${nextBtn()}`;
    const w = q.opts[q.pick];
    return `<div class="lx-fb no"><h3>Not quite</h3>
      <span class="lab">Why that answer is wrong</span><p>“${esc(w.e[1])}” would be「${ruby(w.e[0])}」. That's a different sentence${w.p.id !== p.id ? `, using ${esc(JP.plain(w.p.t))}` : ""}.</p>
      <span class="lab">The right answer</span><p>${listen ? "You heard" : "The sentence was"}「${ruby(q.e[0])}」: “${esc(q.e[1])}”. ${uses}</p>
      <p class="lx-note">This one comes back at the end of the lesson.</p></div>${nextBtn()}`;
  }
  function wireMeaning(q) {
    const say = $("#lx-say"), slow = $("#lx-slow");
    if (say) say.onclick = () => A.speak(q.e[0]);
    if (slow) slow.onclick = () => A.speak(q.e[0], true);
    if (q.pick === undefined) $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; answer(q, q.pick === q.ans); });
    else wireNext();
  }

  // ---- shared answer handling ----
  function nextBtn() { return `<button class="lx-go next" id="lx-next">Continue →</button>`; }
  function wireNext() { const n = $("#lx-next"); if (n) { n.onclick = advance; setTimeout(() => n.focus({ preventScroll: true }), 50); } }
  function wireAfter(text) {
    const say = $("#lx-say"), slow = $("#lx-slow");
    if (say) say.onclick = () => A.speak(text);
    if (slow) slow.onclick = () => A.speak(text, true);
    wireNext();
  }
  function answer(q, ok) {
    sfx(ok);
    const first = !q.retry;
    if (first) { R.scored++; A.logReview("g", ok); }
    if (ok) {
      R.combo++; R.best = Math.max(R.best, R.combo);
      const gain = first ? 10 + (R.combo >= 3 ? 5 : 0) : 5;
      R.xp += gain; if (first) R.right++;
      floatXP(gain);
    } else {
      R.combo = 0;
      R.missedPts.add(q.p.id);
      if (first) R.miss.push(q);
      if ((q.retry || 0) < 2) R.qs.push(copyQ(q));
    }
    render();
    const c = $("#lx-combo"); if (c && ok && R.combo >= 2) c.classList.add("pop");
    if (A.S.set.autoplay && q.t !== "listen") {
      const text = q.t === "choice" ? sayable(fill(q.it)) : q.e[0];
      setTimeout(() => A.speak(text), 350);
    }
    const fb = $(".lx-fb"); if (fb && fb.scrollIntoView) fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function advance() { R.i++; render(); window.scrollTo({ top: 0 }); }
  document.addEventListener("keydown", e => {
    if (!R || !$("#card") || !document.querySelector(".lx-bar")) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const q = R.qs[R.i]; if (!q) return;
    if (e.key === "Enter") { const n = $("#lx-next") || $("#lx-check"); if (n && !n.disabled) { e.preventDefault(); n.click(); } return; }
    if (/^[1-4]$/.test(e.key) && q.pick === undefined) { const b = $(`#card [data-o="${+e.key - 1}"]`); if (b) b.click(); }
  });

  function saveXP(n) {
    const S = A.S, d = A.rollDay();
    S.xp = (S.xp || 0) + n;
    S.log = S.log || {}; const e = S.log[d] = S.log[d] || {}; e.xp = (e.xp || 0) + n;
  }

  // ---- end of lesson ----
  function finish() {
    const S = A.S, l = R.l, d = store()[l] = store()[l] || {};
    const pct = R.scored ? Math.round(100 * R.right / R.scored) : 100;
    const earned = R.kind === "learn" ? (pct >= 90 ? 2 : 1) : pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    const bonus = R.kind === "hw" && pct === 100 ? 30 : 20;
    R.xp += bonus; saveXP(R.xp);
    d.n = (d.n || 0) + 1; d.d = A.rollDay();
    if (R.kind === "learn") d.lr = 1;
    if (R.kind === "hw") { d.b = Math.max(d.b || 0, pct); d.s = Math.max(d.s || 0, earned); d.lr = 1; }
    // Grammar points you missed come back in the Grammar reviews today.
    const t = A.rollDay();
    R.missedPts.forEach(id => { const k = "g:" + id, c = S.srs.g[k]; if (c) c.d = Math.min(c.d, t); else S.srs.g[k] = JP.grade(null, "again", t); });
    A.save(["g", "meta"]); A.renderStats();
    const shownStars = R.kind === "hw" ? earned : 0;
    const msg = pct >= 90 ? "すごい！ Brilliant work." : pct >= 70 ? "よくできました！ Well done." : "がんばりましたね！ Good effort. The misses below are worth a second look.";
    const missHTML = R.miss.length ? `<p class="lx-sec" style="text-align:left">Worth another look</p><ul class="lx-miss">${R.miss.map(q => {
      if (q.t === "choice") return `<li><div class="jp" lang="ja">${ruby(sayable(fill(q.it)))}</div><div class="why">${esc(q.it.ok)}</div></li>`;
      return `<li><div class="jp" lang="ja">${ruby(q.e[0])}</div><div class="why">${esc(q.e[1])} · ${esc(JP.plain(q.p.t))}</div></li>`;
    }).join("")}</ul>` : "";
    const nextL = Math.min(50, l + 1);
    $("#card").innerHTML = `<div class="lx-end">
      ${shownStars ? `<div class="lx-stars" aria-label="${shownStars} stars">${stars(shownStars)}</div>` : `<div class="lx-stars" style="color:var(--ok)">✓</div>`}
      <h2 style="margin:4px 0">${R.kind === "learn" ? `Lesson ${l} learnt` : `Lesson ${l} homework done`}</h2><p>${msg}</p>
      <div class="lx-tiles"><div><b>${pct}%</b><span>right first time</span></div><div><b>+${R.xp}</b><span>XP</span></div><div><b>${R.best}</b><span>best streak</span></div></div>
      ${missHTML}
      ${R.missedPts.size ? `<p class="lx-note">The grammar points you missed have been added to today's Grammar reviews.</p>` : ""}
      <div class="lx-row">
        ${R.kind === "learn" ? `<button class="pri" data-x="hw">Do the homework</button>` : R.miss.length ? `<button class="pri" data-x="redo">Redo the ${R.miss.length} I missed</button>` : `<button class="pri" data-x="next">Lesson ${nextL}</button>`}
        ${R.kind === "hw" ? `<button data-x="again">New homework set</button>` : ""}
        <button data-x="home">All lessons</button></div></div>`;
    const miss = R.miss;
    $("#card").querySelectorAll("[data-x]").forEach(b => b.onclick = () => {
      const x = b.dataset.x;
      if (x === "hw" || x === "again") start(l, "hw");
      else if (x === "redo") start(l, "redo", miss.map(q => Object.assign(copyQ(q), { retry: 0 })));
      else if (x === "next") lesson(nextL);
      else home();
      window.scrollTo({ top: 0 });
    });
    window.scrollTo({ top: 0 });
  }

  window.LESSONS = { open, lesson, _seq: { learnSeq, hwSeq, loadData } };
})();
