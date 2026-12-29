/* Progress as data: personal findings with sample sizes, a race against last week, a burn-up with a forecast,
   recall by gap, a lesson map, miss rates, study times, and CSV export. All of it comes from the person's own history.
   Charts are plain SVG. Every chart has tap/hover/focus values, and the daily figures are also in a table. */
(function () {
  "use strict";
  const A = window.APP; if (!A) return;
  const { $, esc } = A, X = A.data;
  const ui = { mg: "all", md: 30, mt: "", tab: "over", range: 30, measure: "n", grow: "w", miss: "form", lesson: 0 };
  try { Object.assign(ui, JSON.parse(localStorage.getItem("jp-insights") || "{}")); } catch (e) {}
  if (!["over", "trend", "mem", "miss", "data"].includes(ui.tab)) ui.tab = "over";
  if (![30, 90, 365].includes(ui.range)) ui.range = 30;
  const keep = () => { try { localStorage.setItem("jp-insights", JSON.stringify(ui)); } catch (e) {} };

  // ---------- figures ----------
  const L = () => A.S.log || {}, today = () => A.rollDay(), mon = d => d - (d + 3) % 7;
  const cnt = d => A.dayTotal(L()[d]);
  const ACCK = () => X.LOGK.filter(k => k !== "cv"); // conversation is scored differently ("no fixes needed"), so it stays out of overall accuracy
  const rn = (d, ks) => { const e = L()[d]; let r = 0, n = 0; if (e) (ks || ACCK()).forEach(k => { if (e[k]) { r += e[k][0]; n += e[k][1]; } }); return [r, n]; };
  const span = (a, b, f) => { let s = 0; for (let d = a; d <= b; d++) s += f(d); return s; };
  const accSpan = (a, b, ks) => { let r = 0, n = 0; for (let d = a; d <= b; d++) { const v = rn(d, ks); r += v[0]; n += v[1]; } return [r, n]; };
  const mins = d => Math.round(((L()[d] || {}).sec || 0) / 60);
  const xp = d => (L()[d] || {}).xp || 0;
  const firstDay = () => { const k = Object.keys(L()).map(Number).filter(d => A.dayTotal(L()[d])); return k.length ? Math.min(...k) : today(); };
  const D = (d, o) => new Date(d * 864e5).toLocaleDateString("en-AU", Object.assign({ timeZone: "UTC", day: "numeric", month: "short" }, o || {}));
  const pct = (r, n) => n ? Math.round(100 * r / n) : null;
  const fmt = n => Number(n).toLocaleString("en-AU");
  const pl = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
  const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  // 95% Wilson interval for a proportion
  const wilson = (r, n) => { if (!n) return [0, 1]; const z = 1.96, p = r / n, q = 1 + z * z / n, c = (p + z * z / (2 * n)) / q, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / q; return [Math.max(0, c - h), Math.min(1, c + h)]; };
  const zTest = (r1, n1, r2, n2) => { const p = (r1 + r2) / (n1 + n2), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2)); return se ? (r1 / n1 - r2 / n2) / se : 0; };

  function week(m) { return Array.from({ length: 7 }, (_, i) => cnt(m + i)); }
  function race() {
    const t = today(), m = mon(t), i = t - m, cum = a => { let s = 0; return a.map(v => s += v); };
    const now = cum(week(m)), last = cum(week(m - 7));
    return { i, now: now.slice(0, i + 1), last, diff: now[i] - last[i], left: Math.max(0, last[6] - now[i]), has: last[6] > 0 };
  }
  function records() {
    const t = today(), ds = Object.keys(L()).map(Number).filter(d => d <= t && A.dayTotal(L()[d])).sort((a, b) => a - b);
    let day = null, run = 0, best = 0, prev = null; const wk = {};
    ds.forEach(d => { const n = cnt(d); if (!day || n > day[1]) day = [d, n]; run = prev === d - 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; wk[mon(d)] = (wk[mon(d)] || 0) + n; });
    const w = Object.entries(wk).sort((a, b) => b[1] - a[1])[0];
    let acc = null; Object.keys(wk).forEach(m => { const [r, n] = accSpan(+m, +m + 6); if (n >= 50 && (!acc || r / n > acc[1])) acc = [+m, r / n, n]; });
    return { day, streak: Math.max(best, A.streak()), week: w ? [+w[0], w[1]] : null, acc };
  }
  // what's known over time: each day's snapshot, carried forward over days without reviews
  const GROW = () => ({ w: ["N5 words", X.N5.words.length], k: ["N5 kanji words", X.N5.kanji.reduce((s, k) => s + k[3].length, 0)], g: ["Grammar points", A.G.filter(p => p.l <= A.S.set.lesson).length], v: ["Verb forms", X.verbTotal()] });
  function growth(kind) {
    const t = today(), snaps = Object.keys(L()).map(Number).filter(d => L()[d].kn && d <= t).sort((a, b) => a - b), pts = []; let v = 0;
    if (snaps.length) for (let d = snaps[0]; d <= t; d++) { const e = L()[d]; if (e && e.kn) v = e.kn[kind] || 0; pts.push([d, v]); }
    const now = A.knownNow()[kind] || 0; if (pts.length) pts[pts.length - 1][1] = now; else pts.push([t, now]);
    const [name, total] = GROW()[kind], days = Math.min(28, pts.length - 1), rate = days >= 7 ? Math.max(0, (now - pts[pts.length - 1 - days][1]) / days) : null;
    const wk = []; for (let k = 0; k < 4 && pts.length - 1 - 7 * (k + 1) >= 0; k++) wk.push((pts[pts.length - 1 - 7 * k][1] - pts[pts.length - 1 - 7 * (k + 1)][1]) / 7);
    const lo = wk.length > 1 ? Math.max(0, Math.min(...wk)) : null, hi = wk.length > 1 ? Math.max(0, ...wk) : null;
    const step = total > 300 ? 50 : total > 100 ? 25 : 10, stop = Math.min(total, (Math.floor(now / step) + 1) * step);
    return { name, total, now, pts, rate, lo, hi, stop, days };
  }
  function cards() { const o = []; X.ALLK.forEach(kind => Object.entries(A.S.srs[kind] || {}).forEach(([k, c]) => { if (c.s && X.inScope(k)) o.push(Object.assign({ k, kind }, c)); })); return o; }
  function missBy(mode) {
    const m = {}; const add = (k, name, c, go) => { const e = m[k] = m[k] || { name, n: 0, l: 0, go }; e.n += c.s; e.l += Math.min(c.l, c.s); };
    cards().forEach(c => {
      const p = c.k.split(":");
      if (mode === "form" && c.kind === "v") add(p[2], X.FL[p[2]] || p[2], c);
      else if (mode === "lesson" && c.kind === "g" && A.GI[p[1]]) add(A.GI[p[1]].l, "Lesson " + A.GI[p[1]].l, c, A.GI[p[1]].l);
      else if (mode === "area") add(c.kind, X.KINDS[c.kind], c);
    });
    return Object.entries(m).map(([k, e]) => Object.assign(e, { k, p: e.l / e.n, lo: wilson(e.l, e.n)[0] })).filter(e => e.n >= (mode === "area" ? 5 : 8)).sort((a, b) => b.p - a.p);
  }
  const ev = () => X.events();
  const since = () => { const e = ev()[0]; return D(e ? X.dayOf(e[0]) : today(), { month: "long" }); };
  function byHour() { // answers by weekday and two-hour block
    const g = Array.from({ length: 7 }, () => Array.from({ length: 12 }, () => [0, 0])); let n = 0;
    ev().forEach(e => { const dt = new Date(e[0] * 6e4), w = (dt.getDay() + 6) % 7, h = dt.getHours() >> 1, c = g[w][h], k = e[5] || 1; c[1] += k; c[0] += e[5] ? e[2] : (e[2] > 0 ? 1 : 0); n += k; });
    return { g, n };
  }
  const GAPS = [[1, 1, "1 day"], [2, 3, "2–3"], [4, 7, "4–7"], [8, 14, "8–14"], [15, 30, "15–30"], [31, 9999, "31+"]];
  function recall() { const b = GAPS.map(g => ({ l: g[2], r: 0, n: 0 })); ev().forEach(e => { if (e[5] || e[3] < 1) return; const i = GAPS.findIndex(g => e[3] >= g[0] && e[3] <= g[1]); if (i >= 0) { b[i].n++; if (e[2] > 0) b[i].r++; } }); return b; }
  function speed(a, b) { return ev().filter(e => e[4] > 0 && !e[1].startsWith("a:") && X.dayOf(e[0]) >= a && X.dayOf(e[0]) <= b).map(e => e[4]); }

  // ---------- findings: plain statements, each with the numbers behind it ----------
  function findings() {
    const t = today(), out = [], push = (tone, h, d, act) => out.push({ tone, h, d, act });
    const [r1, n1] = accSpan(t - 13, t), [r2, n2] = accSpan(t - 41, t - 14);
    if (n1 >= 40 && n2 >= 40) {
      const z = zTest(r1, n1, r2, n2), a = pct(r1, n1), b = pct(r2, n2);
      if (z > 1.96) push("up", `Your accuracy is up from ${b}% to ${a}%`, `Last 14 days (${fmt(n1)} answers) against the four weeks before (${fmt(n2)}). The change is bigger than chance alone would explain.`);
      else if (z < -1.96) push("down", `Your accuracy has slipped from ${b}% to ${a}%`, `Last 14 days (${fmt(n1)} answers) against the four weeks before (${fmt(n2)}). New material often does this. If it lasts, add fewer new items a day.`, ["Settings", () => A.go("settings")]);
      else push("flat", `Your accuracy is steady at ${a}%`, `It was ${b}% in the four weeks before. With ${fmt(n1)} recent answers, that difference could be chance.`);
    }
    const f = missBy("form").filter(x => x.n >= 12), fa = f.reduce((s, x) => [s[0] + x.l, s[1] + x.n], [0, 0]);
    if (f.length > 2 && f[0].lo > fa[0] / fa[1]) push("down", `${cap(f[0].name)} is your hardest verb form`, `Missed ${Math.round(100 * f[0].p)}% of the time (${f[0].l} of ${f[0].n}), against ${Math.round(100 * fa[0] / fa[1])}% across all forms.`, ["Drill it", () => X.drill(cards().filter(c => c.kind === "v" && c.k.endsWith(":" + f[0].k)).sort((a, b) => b.l / b.s - a.l / a.s).slice(0, 10).map(c => c.k))]);
    const ls = missBy("lesson").filter(x => x.n >= 10), la = ls.reduce((s, x) => [s[0] + x.l, s[1] + x.n], [0, 0]);
    if (ls.length > 2 && ls[0].lo > la[0] / la[1]) push("down", `Lesson ${ls[0].k} grammar needs another pass`, `Missed ${Math.round(100 * ls[0].p)}% of the time (${ls[0].l} of ${ls[0].n}), against ${Math.round(100 * la[0] / la[1])}% across your lessons.`, ["Open lesson " + ls[0].k, () => openLesson(+ls[0].k)]);
    if (window.MINE && MINE.first() && (Date.now() - MINE.first()) / 864e5 > 40) { const d = MINE.patterns(30).filter(p => p.n + p.was >= 8), a1 = MINE.answers(0, 30), a0 = MINE.answers(30, 60); const c = d.map(p => [p, a0 && a1 ? zTest(p.n, Math.max(a1, p.n), p.was, Math.max(a0, p.was)) : 0]).sort((x, y) => x[1] - y[1]);
      if (c.length && c[0][1] < -1.96) push("up", `Fewer mistakes: ${c[0][0].name}`, `${c[0][0].n} in the last 30 days, down from ${c[0][0].was} in the 30 before, allowing for how much you practised.`); const w = c[c.length - 1]; if (w && w[1] > 1.96) push("down", `More mistakes: ${w[0].name}`, `${w[0].n} in the last 30 days, up from ${w[0].was} in the 30 before, allowing for how much you practised.`, ["Drill it", () => MINE.start(w[0].tag)]); }
    const g7 = ["w", "k", "g", "v"].map(k => { const g = growth(k); return [k, g.pts.length > 7 ? g.now - g.pts[g.pts.length - 8][1] : 0, g]; }).sort((a, b) => b[1] - a[1])[0];
    if (g7 && g7[1] > 0) push("up", `${pl(g7[1], g7[0] === "w" ? "more N5 word" : g7[0] === "k" ? "more kanji word" : g7[0] === "g" ? "more grammar point" : "more verb form")} known than a week ago`, `That makes ${fmt(g7[2].now)} of ${fmt(g7[2].total)}. An item counts as known once you've got it right with a gap of a week or more.`);
    const w1 = accSpan(t - 13, t, ["lc"]), w0 = accSpan(t - 41, t - 14, ["lc"]);
    if (w1[1] >= 8) push(w0[1] >= 8 && zTest(w1[0], w1[1], w0[0], w0[1]) > 1.96 ? "up" : "flat", `You got ${pct(...w1)}% of listening conversations right`, `${w1[0]} of ${w1[1]} in the last 14 days${w0[1] >= 8 ? `, against ${pct(...w0)}% in the four weeks before` : ""}.`, ["Listen now", () => window.LESSONS && LESSONS.listen()]);
    const qh = A.S.qr.hist.filter(h => h.med), qa = qh.slice(-5), qb = qh.slice(-10, -5); if (qa.length === 5 && qb.length === 5) { const a = median(qa.map(h => h.med)) / 1000, b = median(qb.map(h => h.med)) / 1000; if (Math.abs(a - b) / b > .1) push(a < b ? "up" : "flat", a < b ? `You start answering sooner: ${a.toFixed(1)} s, down from ${b.toFixed(1)} s` : `You're taking longer to start answering: ${a.toFixed(1)} s, up from ${b.toFixed(1)} s`, "Quick response, your last five rounds against the five before.", ["Do a round", () => A.go("quick")]); }
    const dm = Object.entries(A.S.dc.m).filter(([, v]) => v[1] >= 15), dt = dm.reduce((s, [, v]) => [s[0] + v[0], s[1] + v[1]], [0, 0]); if (dm.length > 1) { const w = dm.sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1])[0]; if (wilson(...w[1])[0] > dt[0] / dt[1]) push("down", { p: "Particles are what your ear misses most", e: "Verb endings are what your ear misses most", n: "Numbers and times are what your ear misses most", w: "Words are what your ear misses most" }[w[0]], `Missed ${pct(...w[1])}% of the time in dictation (${w[1][0]} of ${w[1][1]}), against ${pct(...dt)}% overall.`, ["Do a dictation", () => A.go("dictation")]); }
    const s1 = speed(t - 6, t), s0 = speed(t - 34, t - 7);
    if (s1.length >= 20 && s0.length >= 20) { const a = median(s1), b = median(s0); if (Math.abs(a - b) / b > .12) push(a < b ? "up" : "flat", a < b ? `You're answering faster: ${a.toFixed(1)} s, down from ${b.toFixed(1)} s` : `Answers are taking a little longer: ${a.toFixed(1)} s, up from ${b.toFixed(1)} s`, `Median time to answer a review card, this week against the four weeks before.`); }
    const { g, n } = byHour(); if (n >= 200) { const h = Array.from({ length: 12 }, (_, i) => g.reduce((s, w) => [s[0] + w[i][0], s[1] + w[i][1]], [0, 0])).map((v, i) => [i, v[0], v[1]]).filter(v => v[2] >= 40), tot = h.reduce((s, v) => [s[0] + v[1], s[1] + v[2]], [0, 0]); const b = h.sort((x, y) => y[1] / y[2] - x[1] / x[2])[0]; if (b && h.length > 1 && zTest(b[1], b[2], tot[0] - b[1], tot[1] - b[2]) > 1.96) push("up", `You do best between ${hr(b[0] * 2)} and ${hr(b[0] * 2 + 2)}`, `${pct(b[1], b[2])}% right from ${fmt(b[2])} answers, against ${pct(tot[0] - b[1], tot[1] - b[2])}% at other times.`); }
    return out;
  }
  const openLesson = l => { if (!window.LESSONS) return; A.go("lessons"); setTimeout(() => { LESSONS.lesson(l); scrollTo(0, 0); }, 60); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const hr = h => { h = h % 24; return h === 0 ? "midnight" : h === 12 ? "noon" : (h % 12) + (h < 12 ? " am" : " pm"); };

  // ---------- drawing ----------
  let obs = null; const drawn = new Map();
  function chart(id, h, draw) { const el = document.getElementById(id); if (!el) return; el.style.height = h + "px"; const go = () => { const W = el.clientWidth; if (W > 40) el.innerHTML = `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(el.dataset.label || "")}">${draw(W, h)}</svg>`; }; drawn.set(el, go); obs.observe(el); }
  const hit = (x, y, w, h, tip) => `<rect class="hit" tabindex="0" x="${x}" y="${y}" width="${Math.max(1, w)}" height="${Math.max(1, h)}" data-tip="${esc(tip)}"><title>${esc(tip)}</title></rect>`;
  const nice = m => { if (m <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= m) || m; };
  const col = (x, y, w, h, c) => { const r = Math.min(4, w / 2, h); return h <= 0 ? "" : `<path class="${c}" d="M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z"/>`; };
  const grid = (W, m, ys, y, lab) => ys.map(v => `<line class="gl" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${lab ? lab(v) : fmt(v)}</text>`).join("");
  const path = p => p.length ? "M" + p.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join("L") : "";
  const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function drawRace(W, H) {
    const R = race(), m = { l: 38, r: 46, t: 12, b: 24 }, top = nice(Math.max(R.last[6], R.now[R.i], 10)), x = i => m.l + (W - m.l - m.r) * i / 6, y = v => H - m.b - (H - m.t - m.b) * v / top, bw = (W - m.l - m.r) / 6;
    const a = R.last.map((v, i) => [x(i), y(v)]), b = R.now.map((v, i) => [x(i), y(v)]), e = b[b.length - 1];
    return grid(W, m, [0, top / 2, top], y) + WD.map((d, i) => `<text class="ax ${i === R.i ? "on" : ""}" x="${x(i)}" y="${H - 6}" text-anchor="middle">${d}</text>`).join("")
      + (R.has ? `<path class="ln was" d="${path(a)}"/><circle class="dt was" r="4" cx="${a[6][0]}" cy="${a[6][1]}"/><text class="vl" x="${a[6][0] + 8}" y="${a[6][1] + 4}">${fmt(R.last[6])}</text>` : "")
      + `<path class="ln now" d="${path(b)}"/><circle class="dt now" r="6" cx="${e[0]}" cy="${e[1]}"/><text class="vl big" x="${R.i < 6 ? e[0] + 10 : e[0] - 10}" y="${e[1] + (R.diff >= 0 ? -10 : 22)}" text-anchor="${R.i < 6 ? "start" : "end"}">${fmt(R.now[R.i])}</text>`
      + WD.map((d, i) => hit(x(i) - bw / 2, m.t, bw, H - m.t - m.b, `${d}: ${i <= R.i ? fmt(R.now[i]) + " this week" : "still to come"}${R.has ? ", " + fmt(R.last[i]) + " last week" : ""}`)).join("");
  }
  function drawGrow(W, H) {
    const g = growth(ui.grow), t = today(), goal = A.S.goal && A.S.goal.date ? Math.round(Date.parse(A.S.goal.date + "T00:00:00Z") / 864e5) : null;
    const m = { l: 40, r: 14, t: 16, b: 24 }, back = Math.min(120, g.pts.length), p = g.pts.slice(-back), d0 = p[0][0];
    const ahead = !g.rate ? 0 : goal && goal > t ? Math.min(400, goal - t) : 90, d1 = Math.max(t + ahead, d0 + 14, !ahead && goal && goal > t ? Math.min(goal, t + 400) : 0);
    const proj = r => Math.min(g.total, g.now + r * ahead), top = nice(Math.max(g.stop, g.hi !== null ? proj(g.hi) : g.rate !== null ? proj(g.rate) : g.now) * 1.02);
    const T = Math.min(top, Math.max(g.total, 5)), x = d => m.l + (W - m.l - m.r) * (d - d0) / (d1 - d0), y = v => H - m.b - (H - m.t - m.b) * v / T;
    let s = grid(W, m, [0, T / 2, T].map(v => Math.round(v)), y);
    if (ahead && g.lo !== null) s += `<path class="cone" d="M${x(t)},${y(g.now)}L${x(t + ahead)},${y(proj(g.hi))}L${x(t + ahead)},${y(proj(g.lo))}Z"/>`;
    if (ahead) s += `<path class="ln fc" d="M${x(t)},${y(g.now)}L${x(t + ahead)},${y(proj(g.rate))}"/>`;
    s += `<path class="wash" d="${path(p.map(q => [x(q[0]), y(q[1])]))}L${x(t)},${y(0)}L${x(d0)},${y(0)}Z"/><path class="ln now" d="${path(p.map(q => [x(q[0]), y(q[1])]))}"/><circle class="dt now" r="5" cx="${x(t)}" cy="${y(g.now)}"/>`;
    if (goal && goal > t && goal <= d1) s += `<line class="mark" x1="${x(goal)}" x2="${x(goal)}" y1="${m.t}" y2="${H - m.b}"/><text class="vl" x="${x(goal) - 5}" y="${m.t + 4}" text-anchor="end">Test day</text>`;
    s += `<text class="ax" x="${m.l}" y="${H - 6}">${D(d0)}</text><text class="ax on" x="${Math.min(W - m.r - 80, Math.max(m.l + 64, x(t)))}" y="${H - 6}" text-anchor="middle">Today</text>${d1 - t > 20 ? `<text class="ax" x="${W - m.r}" y="${H - 6}" text-anchor="end">${D(d1)}</text>` : ""}`;
    const st = Math.max(1, Math.ceil(p.length / 40)); p.forEach((q, i) => { if (i % st && i !== p.length - 1) return; s += hit(x(q[0]) - Math.max(2, x(d0 + st) - x(d0)) / 2, m.t, Math.max(2, x(d0 + st) - x(d0)), H - m.t - m.b, `${D(q[0])}: ${fmt(q[1])} known`); });
    if (ahead) s += hit(x(t) + 6, m.t, x(t + ahead) - x(t) - 6, H - m.t - m.b, `At your last ${g.days} days' pace: about ${fmt(Math.round(proj(g.rate)))} by ${D(t + ahead)}${g.lo !== null ? `. Slowest to fastest recent week: ${fmt(Math.round(proj(g.lo)))} to ${fmt(Math.round(proj(g.hi)))}` : ""}`);
    return s;
  }
  const MEAS = { n: ["Answers", cnt, v => pl(v, "answer")], a: ["Accuracy", d => { const [r, n] = rn(d); return n ? 100 * r / n : null; }, v => Math.round(v) + "% right"], m: ["Minutes", mins, v => pl(v, "minute")], x: ["XP", xp, v => fmt(v) + " XP"] };
  function drawDaily(W, H) {
    const t = today(), M = MEAS[ui.measure], f0 = Math.max(t - ui.range + 1, Math.min(firstDay(), t - 13)); let bars = [];
    const wk = t - f0 > 100; // long ranges are drawn by week
    if (!wk) for (let d = f0; d <= t; d++) bars.push([d, M[1](d), D(d, { weekday: "short" })]);
    else for (let m = mon(f0); m <= t; m += 7) { const e = Math.min(t, m + 6); let v; if (ui.measure === "a") { const [r, n] = accSpan(m, e); v = n ? 100 * r / n : null; } else v = span(m, e, d => M[1](d) || 0); bars.push([m, v, "Week of " + D(m)]); }
    const goal = ui.measure === "n" && !wk && A.S.goal ? A.S.goal.daily : null, m = { l: 40, r: 6, t: 12, b: 24 };
    const top = ui.measure === "a" ? 100 : nice(Math.max(goal || 0, ...bars.map(b => b[1] || 0), 5)), bw = (W - m.l - m.r) / bars.length, y = v => H - m.b - (H - m.t - m.b) * v / top, w = Math.min(24, Math.max(1.5, bw - 2)), cx = i => m.l + bw * (i + .5);
    let s = grid(W, m, [0, top / 2, top], y, ui.measure === "a" ? v => v + "%" : null);
    if (goal) s += `<line class="mark" x1="${m.l}" x2="${W - m.r}" y1="${y(goal)}" y2="${y(goal)}"/>`;
    const from = ui.measure === "m" ? Math.min(...Object.keys(L()).map(Number).filter(d => L()[d].sec), t) : firstDay();
    bars.forEach((b, i) => { if (ui.measure === "a") { if (b[1] !== null) s += `<circle class="dt now" r="${bw > 8 ? 4 : 2.5}" cx="${cx(i)}" cy="${y(b[1])}"/>`; } else if (b[1]) s += col(cx(i) - w / 2, y(b[1]), w, y(0) - y(b[1]), "br" + (b[0] === t && !wk ? " today" : "")); });
    if (!wk) { const av = bars.map((b, i) => { let r = 0, n = 0; for (let k = 0; k < 7; k++) { const d = b[0] - k; if (ui.measure === "a") { const v = rn(d); r += v[0]; n += v[1]; } else if (d >= from) { r += M[1](d) || 0; n++; } } return n ? [cx(i), y(ui.measure === "a" ? 100 * r / n : r / n)] : null; }).filter(Boolean); s += `<path class="ln halo" d="${path(av)}"/><path class="ln avg" d="${path(av)}"/>`; }
    const tick = Math.ceil(bars.length / (W > 520 ? 8 : 4)); bars.forEach((b, i) => { if ((bars.length - 1 - i) % tick === 0 && cx(i) > m.l + 14) s += `<text class="ax" x="${Math.min(cx(i), W - m.r - 18)}" y="${H - 6}" text-anchor="middle">${D(b[0])}</text>`; });
    return s + bars.map((b, i) => hit(m.l + bw * i, m.t, bw, H - m.t - m.b, `${b[2]}: ${b[1] === null ? "no answers" : M[2](b[1])}`)).join("");
  }
  function drawRecall(W, H) {
    const b = recall(), m = { l: 40, r: 6, t: 22, b: 40 }, bw = (W - m.l - m.r) / b.length, y = v => H - m.b - (H - m.t - m.b) * v / 100, w = Math.min(24, bw - 8);
    return grid(W, m, [0, 50, 100], y, v => v + "%") + `<line class="mark" x1="${m.l}" x2="${W - m.r}" y1="${y(85)}" y2="${y(85)}"/>` + b.map((g, i) => {
      const x = m.l + bw * (i + .5), ok = g.n >= 5, p = pct(g.r, g.n), ci = wilson(g.r, g.n).map(v => Math.round(100 * v));
      return (ok ? col(x - w / 2, y(p), w, y(0) - y(p), "br") + `<line class="ci" x1="${x}" x2="${x}" y1="${y(ci[1])}" y2="${y(ci[0])}"/>` + `<text class="vl" x="${x}" y="${Math.max(12, y(ci[1]) - 5)}" text-anchor="middle">${p}%</text>` : "") + `<text class="ax" x="${x}" y="${H - 22}" text-anchor="middle">${g.l}</text><text class="ax sm" x="${x}" y="${H - 7}" text-anchor="middle">n ${fmt(g.n)}</text>`
        + hit(m.l + bw * i, m.t, bw, H - m.t - m.b, g.n ? `After ${g.l.replace(" day", "")} day${g.l === "1 day" ? "" : "s"}: ${p}% right (${g.r} of ${g.n}), likely range ${ci[0]}–${ci[1]}%` : `After ${g.l} days: no reviews yet`);
    }).join("");
  }
  function drawHours(W, H) {
    const { g } = byHour(), m = { l: 34, t: 4, b: 22 }, cw = (W - m.l) / 12, ch = (H - m.t - m.b) / 7, mx = Math.max(1, ...g.flat().map(c => c[1]));
    return g.map((r, i) => `<text class="ax" x="${m.l - 6}" y="${m.t + ch * (i + .5) + 4}" text-anchor="end">${WD[i]}</text>` + r.map((c, j) => { const l = c[1] ? Math.min(4, Math.ceil(4 * c[1] / mx)) : 0, tip = `${WD[i]} ${hr(j * 2)} to ${hr(j * 2 + 2)}: ${c[1] ? `${pl(c[1], "answer")}, ${pct(c[0], c[1])}% right` : "no answers"}`; return `<rect class="hc s${l}" rx="3" x="${m.l + cw * j + 1}" y="${m.t + ch * i + 1}" width="${cw - 2}" height="${ch - 2}"/>` + hit(m.l + cw * j, m.t + ch * i, cw, ch, tip); }).join("")).join("")
      + [0, 3, 6, 9].map(j => `<text class="ax" x="${m.l + cw * j}" y="${H - 6}">${hr(j * 2).replace("midnight", "12 am").replace("noon", "12 pm")}</text>`).join("");
  }
  function spark(k, W, H) { // weekly accuracy for one area
    const t = today(), w = Array.from({ length: 12 }, (_, i) => { const m = mon(t) - 7 * (11 - i); return [m, ...accSpan(m, m + 6, [k])]; }), x = i => 4 + (W - 12) * i / 11, y = v => H - 5 - (H - 10) * (Math.max(40, v) - 40) / 60, p = w.map((v, i) => v[2] ? [x(i), y(100 * v[1] / v[2])] : null).filter(Boolean);
    const e = p[p.length - 1];
    return `<line class="mark" x1="0" x2="${W}" y1="${y(80)}" y2="${y(80)}"/>` + (p.length > 1 ? `<path class="ln now" d="${path(p)}"/>` : "") + (e ? `<circle class="dt now" r="4" cx="${e[0]}" cy="${e[1]}"/>` : "") + w.map((v, i) => hit(x(i) - W / 24, 0, W / 12, H, `Week of ${D(v[0])}: ${v[2] ? `${pct(v[1], v[2])}% of ${v[2]}` : "none"}`)).join("");
  }

  function drawResp(W, H) { // median time to start talking, round by round
    const h = A.S.qr.hist.slice(-30), m = { l: 40, r: 44, t: 14, b: 24 }, top = nice(Math.max(...h.map(x => x.med), ...h.map(x => x.t * 1000)) / 1000), x = i => h.length === 1 ? (W - m.r + m.l) / 2 : m.l + (W - m.l - m.r) * i / (h.length - 1), y = v => H - m.b - (H - m.t - m.b) * v / top, p = h.map((v, i) => [x(i), y(v.med / 1000)]), bw = (W - m.l - m.r) / Math.max(1, h.length - 1), e = p[p.length - 1];
    return grid(W, m, [0, top / 2, top], y, v => v + " s") + `<path class="ln tgt" d="${h.map((v, i) => (i ? `H${x(i)}V` : `M${x(0)},`) + y(v.t)).join("")}"/><path class="ln now" d="${path(p)}"/>` + p.map(v => `<circle class="dt now" r="${h.length > 15 ? 3 : 4.5}" cx="${v[0]}" cy="${v[1]}"/>`).join("") + `<text class="vl" x="${e[0] + 9}" y="${e[1] + 4}">${(h[h.length - 1].med / 1000).toFixed(1)}</text><text class="ax" x="${m.l}" y="${H - 6}">${D(h[0].d)}</text>${h.length > 1 ? `<text class="ax" x="${W - m.r}" y="${H - 6}" text-anchor="end">${D(h[h.length - 1].d)}</text>` : ""}`
      + h.map((v, i) => hit(Math.max(0, x(i) - bw / 2), m.t, h.length === 1 ? 40 : bw, H - m.t - m.b, `${D(v.d)}: ${(v.med / 1000).toFixed(1)} s to start talking. ${v.on} of ${v.n} on time (${v.t} s), ${v.ok} right`)).join("");
  }

  // ---------- pieces ----------
  const segs = (k, opts, label) => `<div class="in-segs" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button data-seg="${k}" data-v="${v}" class="${String(ui[k]) === String(v) ? "on" : ""}" aria-pressed="${String(ui[k]) === String(v)}">${esc(l)}</button>`).join("")}</div>`;
  const card = (h, sub, body, cls) => `<section class="in-card ${cls || ""}"><h2>${h}</h2>${sub ? `<p class="in-sub">${sub}</p>` : ""}${body}</section>`;
  const box = (id, label) => `<div class="in-ch" id="${id}" data-label="${esc(label)}"></div>`;
  const later = (have, need, what) => `<div class="in-wait"><div class="in-wb"><i style="width:${Math.min(100, Math.round(100 * have / need))}%"></i></div><p>${what} ${fmt(have)} of ${fmt(need)} so far.</p></div>`;

  function over() {
    const t = today(), R = race(), rec = records(), F = findings(), g = growth(ui.grow), m = mon(t), wkN = R.now[R.i], a7 = accSpan(m, t), mm = span(m, t, mins);
    const todayN = cnt(t), stopLeft = g.stop - g.now, eta = g.rate > 0 ? Math.ceil(stopLeft / g.rate) : null, end = g.rate > 0 && g.now < g.total ? Math.ceil((g.total - g.now) / g.rate) : null;
    return `<div class="in-board"><div><b>${fmt(wkN)}</b><span>answers this week</span></div><div><b>${a7[1] ? pct(...a7) + "%" : "–"}</b><span>right this week</span></div><div><b>${mm ? fmt(mm) : "–"}</b><span>minutes this week</span></div><div><b>${A.streak()}</b><span>day streak</span></div></div>
    <div class="in-grid">
    ${card(R.has ? (R.diff > 0 ? `You're ${fmt(R.diff)} ahead of last week` : R.diff < 0 ? `You're ${fmt(-R.diff)} behind last week` : "You're level with last week") : "This week so far", R.has ? (R.left ? `${pl(R.left, "more answer")} by Sunday would match last week's total.` : `You've already passed last week's total of ${fmt(R.last[6])}.`) : "Next week you can race against this one.", box("in-race", "Running total of answers this week and last week, by day") + (R.has ? `<p class="in-key"><span><i class="k-now"></i>This week</span><span><i class="k-was"></i>Last week</span></p>` : ""))}
    ${card("What your data says", "", F.length ? `<ul class="in-find">${F.map((f, i) => `<li class="${f.tone}"><span class="in-ar" aria-hidden="true">${f.tone === "up" ? "▲" : f.tone === "down" ? "▼" : "■"}</span><div><b>${esc(f.h)}</b><p>${esc(f.d)}</p>${f.act ? `<button class="chip" data-act="${i}">${esc(f.act[0])}</button>` : ""}</div></li>`).join("")}</ul>` : `<p class="in-sub">Findings appear once there's enough data to be fair about it: about 40 answers in the last two weeks, and 40 before that.</p>`, "a-find")}
    ${card(`${esc(g.name)}: ${fmt(g.now)} of ${fmt(g.total)} known`, g.now >= g.total ? "All of them. Keep the reviews going so they stay." : `<span class="in-stop"><b lang="ja">次は</b> ${fmt(g.stop)} known</span> ${pl(stopLeft, "item")} to go${eta ? `, around ${D(t + eta)} at your current pace` : ""}.`, segs("grow", [["w", "Words"], ["k", "Kanji"], ["g", "Grammar"], ["v", "Verbs"]], "What to show") + box("in-grow", "Items known over time, with a forecast") + `<p class="in-key"><span><i class="k-now"></i>Known</span>${g.rate ? `<span><i class="k-fc"></i>Forecast at your last ${g.days} days' pace</span>${g.lo !== null ? `<span><i class="k-cone"></i>Slowest to fastest recent week</span>` : ""}` : ""}</p><p class="in-sub" style="margin-top:10px">${g.rate === null ? "The forecast starts after a week of reviews." : end && end < 1500 ? `At this pace you'd know all ${fmt(g.total)} around ${D(t + end, { year: "numeric" })}. That assumes the pace holds.` : g.rate <= 0 ? "No growth lately, so there's no forecast. A few new cards a day will start the line moving." : ""}${A.S.goal && A.S.goal.date ? "" : ` <button class="in-lk" id="in-goal">Set your test date</button> to see where you'll be on the day.`}</p>`, "wide")}
    ${card("Personal bests", "", `<dl class="in-rec">${[["Best day", rec.day ? pl(rec.day[1], "answer") : "–", rec.day ? D(rec.day[0]) + (rec.day[0] === t ? " (today!)" : todayN ? ` · ${fmt(rec.day[1] - todayN + 1)} more today beats it` : "") : ""], ["Best week", rec.week ? pl(rec.week[1], "answer") : "–", rec.week ? (rec.week[0] === m ? "This week" : `Week of ${D(rec.week[0])} · ${fmt(rec.week[1] - wkN + 1)} more this week beats it`) : ""], ["Longest streak", pl(rec.streak, "day"), A.streak() >= rec.streak ? "You're on it now" : `You're on ${A.streak()}`], ["Most accurate week", rec.acc ? Math.round(100 * rec.acc[1]) + "%" : "–", rec.acc ? `Week of ${D(rec.acc[0])} · ${fmt(rec.acc[2])} answers` : "Needs a week with 50 answers"]].map(r => `<div><dt>${r[0]}</dt><dd><b>${r[1]}</b><span>${r[2]}</span></dd></div>`).join("")}</dl>`, "a-rec")}
    </div>`;
  }
  function trend() {
    const M = MEAS[ui.measure], byWk = ui.range > 100 && today() - Math.min(firstDay(), today() - 13) > 100, H = byHour(), ks = [...X.LOGK, "lc"].filter(k => accSpan(mon(today()) - 77, today(), [k])[1]), mk = (A.S.mock || []).filter(m => !m.lv), qz = A.S.quiz || [], t = today();
    const lvl = n => n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : n < 60 ? 3 : 4, st = mon(t) - 7 * 17;
    let cells = ""; for (let d = st; d <= t; d++) { const n = cnt(d); cells += `<i class="c${lvl(n)} hit" tabindex="0" data-tip="${esc(D(d, { weekday: "short" }))}: ${pl(n, "answer")}"></i>`; }
    return `<div class="in-ctl">${segs("range", [[30, "30 days"], [90, "90 days"], [365, "A year"]], "Date range")}${segs("measure", Object.entries(MEAS).map(([k, v]) => [k, v[0]]), "Measure")}</div>
    <div class="in-grid">
    ${card(`${M[0]} ${byWk ? "by week" : "by day"}`, ui.measure === "m" ? "Time spent answering. Breaks longer than 90 seconds aren't counted. Recorded since " + since() + "." : ui.measure === "a" ? "Share of answers you got right." : "", box("in-daily", M[0] + " over time") + `<p class="in-key"><span><i class="${ui.measure === "a" ? "k-dot" : "k-bar"}"></i>${M[0]}</span>${byWk ? "" : `<span><i class="k-avg"></i>7-day average</span>${ui.measure === "n" && A.S.goal ? `<span><i class="k-mark"></i>Daily goal (${A.S.goal.daily})</span>` : ""}`}</p>`, "wide")}
    ${card("Being put on the spot", "Median time before you start talking, for each quick-response round.", A.S.qr.hist.length ? box("in-resp", "Response time by round") + `<p class="in-key"><span><i class="k-now"></i>Your time</span><span><i class="k-mark"></i>The clock you chose</span></p>` : `<p class="in-sub">Do a round of Quick response and your times will be charted here.</p>`)}
    ${effort()}
    ${card("Accuracy by area", "Last 12 weeks. Each line runs from 40% to 100%, and the orange line is 80%. The number is this week's, or your latest.", ks.length ? `<div class="in-sp">${ks.map(k => { let v = [0, 0]; for (let w = mon(t); w >= mon(t) - 77 && !v[1]; w -= 7) v = accSpan(w, w + 6, [k]); return `<div class="in-spr"><span>${esc(k === "lc" ? "Listening conversations" : X.LOGNAME[k])}</span><div class="in-ch" id="in-sp-${k}" data-label="${esc(k === "lc" ? "Listening conversations" : X.LOGNAME[k])}, weekly accuracy"></div><b>${pct(...v)}%</b><small>of ${fmt(v[1])}</small></div>`; }).join("")}</div>` : `<p class="in-sub">Answer a few cards and your areas will appear here.</p>`)}
    ${card("When you study", "Darker means more answers. Tap a square for its accuracy.", H.n >= 30 ? box("in-hours", "Answers by weekday and time of day") : later(H.n, 30, `Times have been recorded since ${since()}. This fills in after 30 answers:`))}
    ${card("Practice calendar", "The last 18 weeks. Tap a day for its count.", `<div class="cal">${cells}</div><p class="legend note">Fewer <i class="c0"></i><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i> more answers</p>`)}
    ${card("Tests and quizzes", "Average of your last five quizzes in each section.", [["vocab", "Vocabulary"], ["grammar", "Grammar"], ["reading", "Reading"], ["listening", "Listening"]].map(([g, l]) => { const r = qz.filter(q => q.g === g).slice(-5), p = r.length ? pct(r.reduce((a, q) => a + q.r, 0), r.reduce((a, q) => a + q.n, 0)) : null; return `<div class="in-bar"><span>${l}</span><div><i style="width:${p || 0}%"></i></div><b>${p === null ? "–" : p + "%"}</b></div>`; }).join("") + (mk.length ? `<h3>Full practice tests</h3><figure class="fig trend" id="trend"><svg></svg></figure><p class="legend note"><span><i class="k1"></i> Knowledge and reading</span>　<span><i class="k2"></i> Listening</span>　<span>Dashed line: section minimum</span></p>` : ""))}
    </div>`;
  }
  const STAGE = [["new", "Not started"], ["learn", "Learning"], ["solid", "Known"], ["strong", "Strong"]];
  function mem() {
    const t = today(), G = GROW(), cs = cards(), rb = recall(), rN = rb.reduce((s, b) => s + b.n, 0);
    const rows = ["g", "w", "k", "v"].map(k => { const c = cs.filter(x => x.kind === k), strong = c.filter(x => x.i >= 21).length, solid = c.filter(x => x.i >= 7 && x.i < 21).length, learn = c.length - strong - solid, tot = Math.max(G[k][1], c.length); return { n: G[k][0], tot, v: { new: tot - c.length, learn, solid, strong } }; });
    const due = Array(7).fill(0); X.ALLK.forEach(kind => Object.entries(A.S.srs[kind]).forEach(([k, c]) => { if (!X.inScope(k)) return; const i = Math.max(0, c.d - t); if (i < 7) due[i]++; })); const dm = Math.max(1, ...due);
    const les = Array.from({ length: 50 }, (_, i) => { const l = i + 1, ps = A.G.filter(p => p.l === l), kn = ps.filter(p => (A.S.srs.g["g:" + p.id] || {}).i >= 7).length, d = (A.S.lessons || {})[l] || {}; return { l, tot: ps.length, kn, st: d.s || 0, seen: ps.some(p => A.S.srs.g["g:" + p.id]) || !!d.s }; });
    const sel = les[(ui.lesson || Math.min(50, A.S.set.lesson)) - 1], sm = missBy("lesson").find(x => +x.k === sel.l);
    return `<div class="in-grid">
    ${card("How strong your memory is", "Known means right after a gap of a week or more. Strong means three weeks or more.", `<div class="in-st">${rows.map(r => `<div class="in-str"><div class="in-sth"><span>${r.n}</span><b>${pct(r.v.solid + r.v.strong, r.tot)}% known</b></div><div class="in-stk">${STAGE.slice().reverse().map(([k, l]) => r.v[k] ? `<i class="st-${k} hit" tabindex="0" style="flex:${r.v[k]}" data-tip="${r.n}, ${l.toLowerCase()}: ${fmt(r.v[k])} of ${fmt(r.tot)}"></i>` : "").join("")}</div></div>`).join("")}</div><p class="in-key">${STAGE.slice().reverse().map(([k, l]) => `<span><i class="k-sq st-${k}"></i>${l}</span>`).join("")}</p>`)}
    ${card("How well you remember after a gap", "Share right, by days since you last saw the card. The thin line on each bar is the likely range, and the orange line is 85%, a healthy level.", rN >= 20 ? box("in-recall", "Recall by days since last review") : later(rN, 20, `Your own forgetting curve. It needs 20 reviews with a gap of a day or more, recorded since ${since()}:`))}
    ${card("Lesson map", "Darker means more of the lesson's grammar is known. A dot means three homework stars. Tap a lesson.", `<div class="in-map">${les.map(x => { const p = x.tot ? x.kn / x.tot : 0, s = !x.seen ? 0 : p === 0 ? 1 : p < .5 ? 2 : p < 1 ? 3 : 4; return `<button class="s${s} ${x.l === sel.l ? "sel" : ""} ${x.st === 3 ? "star" : ""}" data-les="${x.l}" aria-label="Lesson ${x.l}: ${x.kn} of ${x.tot} grammar points known, ${x.st} stars">${x.l}</button>`; }).join("")}</div><p class="in-key"><span><i class="k-sq hs0"></i>Not started</span><span><i class="k-sq hs1"></i>None known</span><span><i class="k-sq hs2"></i>Under half</span><span><i class="k-sq hs3"></i>Half or more</span><span><i class="k-sq hs4"></i>All</span></p><div class="in-les"><div><b>Lesson ${sel.l}</b><p>${sel.kn} of ${sel.tot} grammar points known · ${sel.st} of 3 stars${sm ? ` · missed ${Math.round(100 * sm.p)}% of the time (${sm.l} of ${sm.n})` : ""}</p></div><button class="btn" id="in-les">Open</button></div>`)}
    ${kanjiGrid()}
    ${card("Reviews coming up", "Today includes anything overdue. New items aren't counted.", due.map((n, i) => `<div class="in-bar"><span>${i === 0 ? "Today" : i === 1 ? "Tomorrow" : D(t + i, { weekday: "short" })}</span><div><i style="width:${Math.round(100 * n / dm)}%"></i></div><b>${n}</b></div>`).join(""))}
    </div>`;
  }
  const SETS = [["daily", "Daily totals", "One row per day and area: right, total, plus that day's minutes and XP"], ["reviews", "Every answer", "One row per answer since the app began recording them: time, item, grade, days since last seen, seconds"], ["items", "Every item", "One row per card you've started: attempts, misses, current gap, next due date"], ["mistakes", "Every mistake", "One row per mistake with a clear cause: the pattern, what you said, the answer, and whether you've since fixed it"], ["listening", "Every conversation", "One row per listening question: plays, transcript opened, result"]];
  function csv(which) {
    const q = v => { let s = String(v === null || v === undefined ? "" : v); if (/^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, iso = d => new Date(d * 864e5).toISOString().slice(0, 10), rows = [];
    if (which === "daily") { rows.push(["date", "weekday", "area", "right", "total", "day_minutes", "day_xp"]); Object.keys(L()).map(Number).sort((a, b) => a - b).forEach(d => [...X.LOGK, "lc"].forEach(k => { const e = L()[d][k]; if (e && e[1]) rows.push([iso(d), WD[(d + 3) % 7], k === "lc" ? "Listening conversations (also in Grammar)" : X.LOGNAME[k], e[0], e[1], mins(d), xp(d)]); })); }
    if (which === "reviews") { const GR = ["missed", "hard", "got it", "easy"], p2 = n => String(n).padStart(2, "0"); rows.push(["local_time", "area", "item", "result", "right", "answers", "days_since_last", "seconds"]); ev().forEach(e => { const dt = new Date(e[0] * 6e4), act = e[1].startsWith("a:"), a = act ? e[1].slice(2) : e[1][0]; rows.push([`${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())} ${p2(dt.getHours())}:${p2(dt.getMinutes())}`, X.LOGNAME[a] || a, act ? "" : A.JP.plain(X.labelFor(e[1])), e[5] ? "" : act ? (e[2] > 0 ? "right" : "wrong") : GR[e[2]], e[5] ? e[2] : e[2] > 0 ? 1 : 0, e[5] || 1, e[3] >= 0 ? e[3] : "", e[4] || ""]); }); }
    if (which === "items") { rows.push(["area", "item", "lesson", "attempts", "misses", "miss_rate", "gap_days", "ease", "next_due"]); cards().forEach(c => { const g = c.kind === "g" ? A.GI[c.k.split(":")[1]] : null; rows.push([X.KINDS[c.kind], A.JP.plain(X.labelFor(c.k)), g ? g.l : "", c.s, c.l, (c.l / c.s).toFixed(3), c.i, c.e, iso(c.d)]); }); }
    const p3 = n => String(n).padStart(2, "0"), at = ms => { const d = new Date(ms); return `${d.getFullYear()}-${p3(d.getMonth() + 1)}-${p3(d.getDate())} ${p3(d.getHours())}:${p3(d.getMinutes())}`; };
    if (which === "mistakes") { rows.push(["local_time", "group", "pattern", "item", "said", "answer", "english", "fixed_since"]); const GN = Object.fromEntries(GRP); (A.S.mk || []).forEach(e => rows.push([at(e[0]), GN[MINE.group(e[1])], MINE.name(e[1]), e[2] ? A.JP.plain(X.labelFor(e[2])) : "", e[3], A.JP.plain(e[4]), e[5], e[6]])); }
    if (which === "listening") { rows.push(["local_time", "conversation", "plays", "transcript_opened", "right"]); (A.S.le || []).forEach(e => rows.push([at(e[0]), e[1], e[2], e[3], e[4]])); }
    return { n: rows.length - 1, text: rows.map(r => r.map(q).join(",")).join("\r\n") };
  }
  // ---------- kanji: reading against drawing ----------
  function kanjiGrid() {
    const K = window.KANJI && KANJI.states ? KANJI.states() : []; if (!K.length) return "";
    const st = k => !k.r && !k.w ? 0 : k.r === 2 && k.w === 2 ? 4 : k.r === 2 && k.w < 2 ? 3 : k.w === 2 ? 2 : 1, N = [0, 0, 0, 0, 0]; K.forEach(k => N[st(k)]++);
    const R = ["not started", "learning", "known"], W = ["not drawn yet", "drawn from memory once or twice", "known"];
    return card("Reading kanji against drawing them", N[3] ? `${pl(N[3], "kanji").replace("kanjis", "kanji")} you can read but can't draw reliably yet. Tap one to practise it.` : "Known means right after a gap of a week or more. Tap a kanji to study it.", `<div class="in-kj">${K.map(k => `<button class="q${st(k)}" data-kj="${k.c}" lang="ja" aria-label="${esc(k.c)}, ${esc(k.m)}. Reading: ${R[k.r]}. Drawing: ${W[k.w]}.">${k.c}</button>`).join("")}</div><p class="in-key">${[[4, "Read and draw"], [3, "Read only"], [2, "Draw only"], [1, "Learning"], [0, "Not started"]].filter(([i]) => N[i]).map(([i, l]) => `<span><i class="k-sq q${i}"></i>${l} (${N[i]})</span>`).join("")}</p>`, "wide");
  }
  // ---------- mistakes ----------
  const GRP = [["all", "All"], ["p", "Particles"], ["f", "Verbs"], ["g", "Grammar"], ["w", "Words"], ["s", "Sounds"]];
  const per100 = () => { const t = today(), o = []; for (let i = 11; i >= 0; i--) { const m = mon(t) - 7 * i, n = span(m, Math.min(t, m + 6), cnt), k = (A.S.mk || []).filter(e => { const d = X.dayOf(e[0] / 6e4); return d >= m && d <= m + 6; }).length; o.push([m, k, n, n >= 10 ? 100 * k / n : null]); } return o; };
  function drawPer(W, H) {
    const p = per100(), f = p.filter(x => x[3] !== null && (x[1] || X.dayOf(MINE.first() / 6e4) <= x[0] + 6)), m = { l: 34, r: 40, t: 14, b: 24 }, top = nice(Math.max(5, ...f.map(x => x[3]))), x = i => m.l + (W - m.l - m.r) * (f.length === 1 ? .5 : i / (f.length - 1)), y = v => H - m.b - (H - m.t - m.b) * v / top, q = f.map((v, i) => [x(i), y(v[3])]), e = q[q.length - 1]; if (!e) return "";
    return grid(W, m, [0, top / 2, top], y) + `<path class="ln now" d="${path(q)}"/>` + q.map(v => `<circle class="dt now" r="4" cx="${v[0]}" cy="${v[1]}"/>`).join("") + `<text class="vl" x="${e[0] + 8}" y="${e[1] + 4}">${f[f.length - 1][3].toFixed(1)}</text>` + f.map((v, i) => (i === 0 || i === f.length - 1 ? `<text class="ax" x="${x(i)}" y="${H - 6}" text-anchor="${f.length === 1 ? "middle" : i ? "end" : "start"}">${D(v[0])}</text>` : "") + hit(x(i) - 14, m.t, 28, H - m.t - m.b, `Week of ${D(v[0])}: ${pl(v[1], "mistake")} in ${pl(v[2], "answer")}, ${v[3].toFixed(1)} per 100`)).join("");
  }
  function matrix() { // which particle was said, against the one needed
    const m = {}, S = {}, N = {}; MINE.patterns(ui.md, "p").forEach(p => { const [a, b] = p.tag.slice(2).split(">"); m[a + ">" + b] = p.n; S[a] = (S[a] || 0) + p.n; N[b] = (N[b] || 0) + p.n; });
    const rs = Object.keys(S).sort((a, b) => S[b] - S[a]).slice(0, 7), cs = Object.keys(N).sort((a, b) => N[b] - N[a]).slice(0, 7), mx = Math.max(1, ...Object.values(m)); if (!rs.length) return "";
    return `<div class="in-tb"><table class="in-mx"><thead><tr><th><span class="note">You said ↓ needed →</span></th>${cs.map(c => `<th lang="ja">${c}</th>`).join("")}</tr></thead><tbody>${rs.map(a => `<tr><th lang="ja">${a === "-" ? "left out" : a}</th>${cs.map(b => { const v = m[a + ">" + b] || 0; return `<td class="m${v ? Math.min(4, Math.ceil(4 * v / mx)) : 0} hit" ${v ? `tabindex="0" data-tip="${a === "-" ? "Left out" : "Said " + a + " for"} ${b}: ${pl(v, "time")}"` : ""}>${v || ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function miss() {
    const ws = X.weakSpots(10), mb = missBy(ui.miss).slice(0, 12), mxp = Math.max(.01, ...mb.map(b => b.p)), M = window.MINE, P = M ? M.patterns(ui.md, ui.mg) : [], mx = Math.max(1, ...P.map(p => Math.max(p.n, p.was))), old = M && M.first() && (Date.now() - M.first()) / 864e5 > ui.md * 1.2, sel = P.find(p => p.tag === ui.mt), total = P.reduce((s, p) => s + p.n, 0), per = M && M.first() ? per100().filter(x => x[3] !== null && x[1]) : [];
    const dl = p => !old ? "" : p.n === p.was ? "same" : p.n < p.was ? `▼ ${p.was - p.n}` : `▲ ${p.n - p.was}`;
    return `<div class="in-grid">
    ${card("Your mistake patterns", M && M.first() ? `${pl(total, "mistake")} with a clear cause in the last ${ui.md} days, recorded since ${D(X.dayOf(M.first() / 6e4))}.${old ? ` The arrow compares with the ${ui.md} days before.` : " Comparisons start once there's an earlier period to compare with."} Tap a row for your examples.` : "", `<div class="in-ctl">${segs("mg", GRP, "Kind of mistake")}${segs("md", [[30, "30 days"], [90, "90 days"]], "Period")}</div>` + (P.length ? `<div class="in-ms">${P.slice(0, 10).map(p => `<button class="in-bar mk ${sel === p ? "sel" : ""}" data-mt="${esc(p.tag)}" aria-expanded="${sel === p}"><span>${esc(p.name)}</span><div><i class="o" style="width:${Math.round(100 * p.n / mx)}%"></i>${old && p.was ? `<u style="left:${Math.round(100 * p.was / mx)}%"></u>` : ""}</div><b>${p.n}</b><small class="${p.n < p.was ? "dn" : p.n > p.was ? "up" : ""}">${dl(p)}</small></button>${sel === p ? `<div class="in-mk">${p.ex.length ? `<ul>${p.ex.slice(0, 4).map(e => `<li>${e[3] ? `<s lang="ja">${esc(e[3])}</s>` : ""}<b lang="ja">${A.ruby(e[4])}</b>${e[5] ? `<span>${esc(e[5])}</span>` : ""}</li>`).join("")}</ul>` : `<p class="in-sub">No example sentences for this one.</p>`}<button class="btn" data-mdrill="${esc(p.tag)}">Drill this</button></div>` : ""}`).join("")}</div>${old ? `<p class="in-key"><span><i class="k-sq o"></i>Last ${ui.md} days</span><span><i class="k-mark"></i>The ${ui.md} days before</span></p>` : ""}<button class="btn" id="in-mist" style="margin-top:12px">Start a mistakes session</button>` : `<p class="in-sub">${M && M.first() ? "Nothing here for this period." : "The app has just started recording why an answer was wrong: the particle, the verb form, a long vowel. Your patterns will build up here as you practise."}</p>`), "wide")}
    ${per.length > 1 ? card("Mistakes per 100 answers", "By week. This is the line to push down: it allows for weeks when you simply practised more.", box("in-per", "Mistakes per 100 answers by week")) : ""}
    ${M && M.patterns(ui.md, "p").length ? card("Particle mix-ups", "Each cell is how often you said one particle where another belonged.", matrix()) : ""}
    ${card("What you miss most often", "Share of attempts missed. Rows with very few attempts are left out.", segs("miss", [["form", "Verb forms"], ["lesson", "Lessons"], ["area", "Areas"]], "Group by") + (mb.length ? `<div class="in-ms">${mb.map(b => `<div class="in-bar wide hit" tabindex="0" data-tip="${esc(cap(b.name))}: missed ${b.l} of ${b.n}, likely range ${wilson(b.l, b.n).map(v => Math.round(100 * v)).join("–")}%"><span>${esc(cap(b.name))}</span><div><i class="o" style="width:${Math.round(100 * b.p / mxp)}%"></i></div><b>${Math.round(100 * b.p)}%</b></div>`).join("")}</div>` : `<p class="in-sub">Not enough attempts here yet.</p>`))}
    ${card("What your ear misses", "From dictation: the share of each kind of phrase you missed.", Object.values(A.S.dc.m).reduce((s, v) => s + v[1], 0) >= 10 && window.DICTATE ? DICTATE.missBars(A.S.dc.m) : `<p class="in-sub">Do a few conversations in Dictation and this will show whether particles, endings, numbers or words trip you up.</p>`)}
    ${card("Weak spots", "The items you've missed most.", ws.length ? `<ol class="weak">${ws.map(w => `<li><span class="chip">${esc(X.KINDS[w.kind])}</span> ${esc(X.labelFor(w.k))}<small>missed ${w.l}×</small></li>`).join("")}</ol><button class="btn" id="in-weak">Practise these ${ws.length}</button>` : `<p class="in-sub">Nothing yet. Items you miss will collect here.</p>`)}
    </div>`;
  }
  // ---------- listening effort ----------
  const EFF = [["one", "Right first time"], ["more", "Right after more plays"], ["peek", "Right with the transcript"], ["no", "Wrong"]];
  function effort() {
    const a = window.MINE ? MINE.effort(0, 30) : { n: 0 }, b = window.MINE ? MINE.effort(30, 60) : { n: 0 }, row = (e, l) => `<div class="in-str"><div class="in-sth"><span>${l}</span><b>${pct(e.one, e.n)}% first time</b></div><div class="in-stk">${EFF.map(([k, n]) => e[k] ? `<i class="ef-${k} hit" tabindex="0" style="flex:${e[k]}" data-tip="${n}: ${e[k]} of ${e.n}"></i>` : "").join("")}</div></div>`;
    return card("How hard you have to listen", "Getting it right on one play, without reading, is what the real test asks for.", a.n >= 5 ? `<div class="in-st">${row(a, `Last 30 days (${a.n})`)}${b.n >= 5 ? row(b, `The 30 days before (${b.n})`) : ""}</div><p class="in-key">${EFF.map(([k, n]) => `<span><i class="k-sq ef-${k}"></i>${n}</span>`).join("")}</p>` : later(a.n, 5, "Plays and transcript use are now recorded. This fills in after 5 listening conversations:"));
  }
  function data() {
    const t = today(), ds = Array.from({ length: 30 }, (_, i) => t - i).filter(d => cnt(d));
    return `<div class="in-grid">${card("Take your data with you", "CSV files for Excel, Power BI, Python or R. They hold only your study history.", `<ul class="in-ex">${SETS.map(([k, n, d]) => `<li><div><b>${n}</b><p>${d}</p></div><div class="in-exb"><button class="btn" data-save="${k}">Save CSV</button><button class="btn ghostb" data-copy="${k}">Copy</button></div></li>`).join("")}</ul><p class="in-sub" id="in-msg" role="status"></p>`, "wide")}
    ${card("Last 30 days", "", ds.length ? `<div class="in-tb"><table><thead><tr><th>Day</th><th>Answers</th><th>Right</th><th>Min</th><th>XP</th></tr></thead><tbody>${ds.map(d => { const a = rn(d); return `<tr><td>${D(d, { weekday: "short" })}</td><td>${fmt(cnt(d))}</td><td>${a[1] ? pct(...a) + "%" : "–"}</td><td>${mins(d) || "–"}</td><td>${fmt(xp(d))}</td></tr>`; }).join("")}</tbody></table></div>` : `<p class="in-sub">No answers yet.</p>`)}
    ${card("How it's measured", "", `<ul class="in-def"><li><b>Answers</b> counts reviews, lessons, quizzes, tests, kanji writing, speaking drills and conversation.</li><li><b>Accuracy</b> leaves out conversation, which is scored by whether you needed a correction.</li><li><b>Known</b> means your last review was right and the next gap is a week or longer.</li><li><b>Likely range</b> is a 95% interval. It's wide when there are few answers.</li><li><b>Up or down</b> is only claimed when the change passes a 95% significance test.</li><li><b>Times, seconds and gaps</b> have been recorded since ${since()} and stay on this device. They aren't in the backup, so save the CSV if you want to keep them.</li></ul>`)}</div>`;
  }

  function wire(F) {
    const c = $("#card");
    c.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { ui.tab = b.dataset.tab; keep(); open(true); });
    c.querySelectorAll("[data-seg]").forEach(b => b.onclick = () => { const v = b.dataset.v; ui[b.dataset.seg] = /^\d+$/.test(v) ? +v : v; keep(); open(true, `[data-seg="${b.dataset.seg}"][data-v="${v}"]`); });
    c.querySelectorAll("[data-act]").forEach(b => b.onclick = () => F[+b.dataset.act].act[1]());
    c.querySelectorAll("[data-les]").forEach(b => b.onclick = () => { ui.lesson = +b.dataset.les; open(true, `[data-les="${ui.lesson}"]`); });
    if ($("#in-les")) $("#in-les").onclick = () => openLesson(ui.lesson || Math.min(50, A.S.set.lesson));
    c.querySelectorAll("[data-mt]").forEach(b => b.onclick = () => { ui.mt = ui.mt === b.dataset.mt ? "" : b.dataset.mt; open(true, `[data-mt="${b.dataset.mt}"]`); });
    c.querySelectorAll("[data-mdrill]").forEach(b => b.onclick = () => MINE.start(b.dataset.mdrill)); if ($("#in-mist")) $("#in-mist").onclick = () => MINE.start();
    c.querySelectorAll("[data-kj]").forEach(b => b.onclick = () => KANJI.detail(b.dataset.kj));
    if ($("#in-weak")) $("#in-weak").onclick = () => X.drill(X.weakSpots(10).map(w => w.k));
    if ($("#in-goal")) $("#in-goal").onclick = () => { A.go("lessons"); setTimeout(() => window.LESSONS && LESSONS.goal && LESSONS.goal(), 50); };
    const msg = s => { const m = $("#in-msg"); if (m) m.textContent = s; };
    c.querySelectorAll("[data-save]").forEach(b => b.onclick = async () => { const r = csv(b.dataset.save); msg(await X.saveFile(`japanese-${b.dataset.save}-${new Date().toLocaleDateString("en-CA")}.csv`, "\ufeff" + r.text, "text/csv") ? `Saved ${pl(r.n, "row")}.` : "Couldn't save a file here. Use Copy, then paste into a spreadsheet."); });
    c.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => { const r = csv(b.dataset.copy); (navigator.clipboard ? navigator.clipboard.writeText(r.text) : Promise.reject()).then(() => msg(`Copied ${pl(r.n, "row")}.`), () => msg("Couldn't copy here. Try Save CSV.")); });
  }
  // one shared readout for every chart: tap, hover or keyboard focus
  function tipFor(el) {
    let t = document.getElementById("in-tip"); if (!t) { t = document.createElement("div"); t.id = "in-tip"; document.body.appendChild(t); }
    if (!el) { t.classList.remove("show"); return; }
    t.textContent = el.dataset.tip; t.classList.add("show"); const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; t.style.top = (r.top - h - 8 > 60 ? r.top - h - 8 : r.bottom + 8) + "px";
  }
  const find = e => e.target && e.target.closest ? e.target.closest("#card .hit[data-tip]") : null;
  document.addEventListener("pointerover", e => { if (e.pointerType === "mouse") tipFor(find(e)); });
  document.addEventListener("click", e => tipFor(find(e))); document.addEventListener("focusin", e => { const h = find(e); if (h) tipFor(h); });
  addEventListener("scroll", () => tipFor(null), { passive: true });

  function open(stay, focusSel) {
    const y = scrollY; if (obs) obs.disconnect(); drawn.clear();
    obs = new ResizeObserver(es => es.forEach(e => { const f = drawn.get(e.target); if (f) f(); }));
    const F = ui.tab === "over" ? findings() : [], body = { over, trend, mem, miss, data }[ui.tab]();
    $("#card").innerHTML = `<h1 class="h1">Your progress</h1><div class="in-tabs" role="tablist">${[["over", "Overview"], ["trend", "Trends"], ["mem", "Memory"], ["miss", "Mistakes"], ["data", "Data"]].map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${ui.tab === k}">${l}</button>`).join("")}</div>${body}`;
    $("#side").innerHTML = ""; $("#main").classList.remove("two");
    chart("in-race", 200, drawRace); chart("in-grow", 230, drawGrow); chart("in-daily", 220, drawDaily); chart("in-resp", 210, drawResp); chart("in-recall", 230, drawRecall); chart("in-hours", 210, drawHours); chart("in-per", 200, drawPer);
    if (ui.tab === "trend") [...X.LOGK, "lc"].forEach(k => chart("in-sp-" + k, 38, (W, H) => spark(k, W, H)));
    if (ui.tab === "trend" && (A.S.mock || []).some(m => !m.lv)) X.drawTrend(A.S.mock.filter(m => !m.lv).slice(-12));
    wire(F); tipFor(null);
    if (stay) { scrollTo(0, focusSel ? y : Math.min(y, 0)); if (focusSel) { const b = $("#card").querySelector(focusSel); if (b) b.focus({ preventScroll: true }); } }
  }
  // one line for the Today screen
  function nudge() { const R = race(); if (!R.has) return ""; return R.diff > 0 ? `${fmt(R.diff)} answers ahead of this point last week` : R.left ? `${pl(R.left, "more answer")} by Sunday to match last week` : "Level with last week"; }

  document.head.insertAdjacentHTML("beforeend", `<style id="insights-css">
.in-tabs{display:grid;grid-template-columns:repeat(5,auto);border-bottom:3px solid var(--line);margin:4px 0 14px}
.in-tabs button{font:inherit;font-weight:600;font-size:14.5px;min-height:44px;padding:6px 1px;border:0;background:none;color:var(--mute);cursor:pointer;margin-bottom:-3px;border-bottom:3px solid transparent}
.in-tabs [aria-selected=true]{color:var(--ink);border-color:var(--ai);font-weight:700}
.in-grid{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
@media(min-width:760px){.in-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.in-grid{align-items:start}.in-card.wide{grid-column:1/-1}.a-find{grid-column:2;grid-row:1/span 2}.a-rec{grid-column:1;grid-row:2}}
.in-card{background:var(--bg);border:1.5px solid var(--line);border-radius:14px;padding:14px;min-width:0}
.in-card h2{font-size:19px;line-height:1.25;margin:0 0 4px}.in-card h3{font-size:15px;margin:14px 0 4px}
.in-sub{font-size:14px;line-height:1.45;color:var(--mute);margin:0 0 10px}
.in-board{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:var(--board);border-radius:14px;padding:10px;margin-bottom:12px}
.in-board>div{background:var(--flap);border-radius:8px;padding:8px 4px;text-align:center}.in-board b{display:block;font-size:24px;line-height:1.2;color:var(--amber);font-variant-numeric:tabular-nums}.in-board span{display:block;font-size:12.5px;line-height:1.25;color:#c9ced4}
@media(max-width:420px){.in-board{grid-template-columns:repeat(2,1fr)}}
.in-segs{display:flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;margin:0 0 10px;width:fit-content;max-width:100%}
.in-segs button{font:inherit;font-size:14px;min-height:40px;padding:4px 11px;border:0;border-left:1.5px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}.in-segs button:first-child{border-left:0}.in-segs .on{background:var(--ai);color:var(--on-ai);font-weight:700}
.in-ctl .in-segs{flex-wrap:wrap}.in-ctl .in-segs button{white-space:nowrap;flex:1 0 auto}.in-ctl{display:flex;flex-wrap:wrap;gap:0 10px}
.in-ch{width:100%;min-width:0}.in-ch svg{display:block;overflow:visible}
.in-ch .gl{stroke:var(--line);stroke-width:1}.in-ch .ax{font-size:12px;fill:var(--mute)}.in-ch .ax.on{fill:var(--ink);font-weight:700}.in-ch .ax.sm{font-size:11px}
.in-ch .vl{font-size:13px;font-weight:700;fill:var(--ink)}.in-ch .vl.big{font-size:16px}
.in-ch .ln{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.in-ch .now{stroke:var(--in-g)}.in-ch .was{stroke:var(--mute);opacity:.65}.in-ch .avg{stroke:var(--ink)}.in-ch .halo{stroke:var(--bg);stroke-width:6}
.in-ch .tgt{stroke:var(--shu);stroke-width:1.5}.in-ch .fc{stroke:var(--in-g);stroke-dasharray:2 6}.in-ch .cone{fill:var(--in-g);opacity:.14}.in-ch .wash{fill:var(--in-g);opacity:.1}
.in-ch .dt{stroke:var(--bg);stroke-width:2}.in-ch .dt.now{fill:var(--in-g);stroke:var(--bg)}.in-ch .dt.was{fill:var(--mute);stroke:var(--bg);opacity:1}
.in-ch .br{fill:var(--in-g)}.in-ch .br.today{fill:var(--shu)}.in-ch .mark{stroke:var(--shu);stroke-width:1.5}.in-ch .ci{stroke:var(--ink);stroke-width:2}
.in-ch .hit{fill:transparent;cursor:pointer;outline:none}.in-ch .hit:hover,.in-ch .hit:focus{fill:color-mix(in srgb,var(--ink) 9%,transparent)}
#card{--in-g:light-dark(#0b7a43,#2fb36d);--s0:var(--panel);--s1:color-mix(in srgb,var(--in-g) 18%,var(--bg));--s2:color-mix(in srgb,var(--in-g) 40%,var(--bg));--s3:color-mix(in srgb,var(--in-g) 68%,var(--bg));--s4:var(--in-g)}
.in-ch .hc.s0{fill:var(--s0)}.in-ch .hc.s1{fill:var(--s1)}.in-ch .hc.s2{fill:var(--s2)}.in-ch .hc.s3{fill:var(--s3)}.in-ch .hc.s4{fill:var(--s4)}
.in-key{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:13px;color:var(--mute);margin:8px 0 0}.in-key span{display:inline-flex;align-items:center;gap:6px;margin-right:6px}.in-key i{display:inline-block;width:18px;height:3px;border-radius:2px;flex:none}.in-key .k-dot{width:9px;height:9px;border-radius:50%;background:var(--in-g)}
.k-now{background:var(--in-g)}.k-was{background:var(--mute);opacity:.65}.k-avg{background:var(--ink)}.k-mark{background:var(--shu)}.k-fc{background:repeating-linear-gradient(90deg,var(--in-g) 0 3px,transparent 3px 7px)}
.in-key .k-cone{height:12px;background:var(--in-g);opacity:.2}.in-key .k-bar{width:12px;height:12px;background:var(--in-g)}.in-key .k-sq{width:13px;height:13px;border-radius:3px;border:1px solid var(--line)}
.hs0{background:var(--s0)}.hs1{background:var(--s1)}.hs2{background:var(--s2)}.hs3{background:var(--s3)}.hs4{background:var(--s4)}
.in-find{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:12px}.in-find li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px}.in-find p{margin:2px 0 6px;font-size:14px;line-height:1.45;color:var(--mute)}.in-find .chip{font:inherit;font-size:14px;font-weight:600;min-height:36px;padding:4px 12px;cursor:pointer}
.in-ar{font-size:13px;line-height:1.7}.up .in-ar{color:var(--ok)}.down .in-ar{color:var(--shu)}.flat .in-ar{color:var(--mute)}
.in-stop{display:inline-block;background:var(--shu);color:light-dark(#fff,#2a1206);border-radius:6px;padding:0 8px;font-weight:700}.in-lk{font:inherit;font-weight:700;color:var(--ai);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}
.in-rec{margin:8px 0 0;display:grid;gap:10px}.in-rec>div{display:grid;grid-template-columns:8.5em minmax(0,1fr);gap:8px}.in-rec dt{color:var(--mute);font-size:14.5px}.in-rec dd{margin:0}.in-rec b{display:block;font-size:18px;line-height:1.2}.in-rec span{font-size:13.5px;color:var(--mute)}
.in-sp{display:grid;gap:8px}.in-spr{display:grid;grid-template-columns:7.2em minmax(0,1fr) 2.9em 3em;gap:8px;align-items:center;font-size:14.5px;line-height:1.25}.in-spr b{text-align:right;font-variant-numeric:tabular-nums}.in-spr small{color:var(--mute);font-size:12.5px}
.in-bar{display:grid;grid-template-columns:7em minmax(0,1fr) 3em;gap:10px;align-items:center;font-size:14.5px;min-height:30px}.in-bar.wide{grid-template-columns:minmax(0,11em) minmax(0,1fr) 3em;line-height:1.25;border-radius:8px;outline:none;cursor:pointer}.in-bar.wide:focus{background:var(--panel)}
.in-bar>div{height:12px}.in-bar i{display:block;height:12px;background:var(--in-g);border-radius:0 4px 4px 0;min-width:0}.in-bar i.o{background:light-dark(#c4410b,#e8672a)}.in-bar b{text-align:right;font-variant-numeric:tabular-nums}
.in-ms{display:grid;gap:6px}
.in-st{display:grid;gap:12px}.in-sth{display:flex;justify-content:space-between;font-size:15px;margin-bottom:4px}.in-stk{display:flex;gap:2px;height:22px}.in-stk i{min-width:3px;border-radius:3px;outline-offset:1px;cursor:pointer}
.st-strong{background:var(--s4)}.st-solid{background:var(--s3)}.st-learn{background:var(--s1)}.st-new{background:var(--panel)}
.in-map{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px}.in-map button{position:relative;font:inherit;font-size:13px;font-weight:600;aspect-ratio:1;min-width:0;padding:0;border:0;border-radius:6px;color:var(--ink);cursor:pointer}
.in-map .s0{background:var(--s0);color:var(--mute)}.in-map .s1{background:var(--s1)}.in-map .s2{background:var(--s2)}.in-map .s3{background:var(--s3);color:light-dark(#fff,#04170c)}.in-map .s4{background:var(--s4);color:light-dark(#fff,#04170c)}
.in-map .sel{outline:2.5px solid var(--shu);outline-offset:1px}.in-map .star::after{content:"";position:absolute;right:3px;top:3px;width:5px;height:5px;border-radius:50%;background:currentColor}
.in-les{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}.in-les p{margin:0;font-size:14px;color:var(--mute)}
.in-wait p{font-size:14px;line-height:1.45;color:var(--mute);margin:8px 0 0}.in-wb{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.in-wb i{display:block;height:100%;background:var(--in-g)}
.in-ex{list-style:none;margin:0;padding:0;display:grid;gap:12px}.in-ex li{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between}.in-ex li>div:first-child{flex:1 1 220px}.in-ex p{margin:0;font-size:14px;color:var(--mute);line-height:1.4}.in-exb{display:flex;gap:8px}
.in-tb{overflow-x:auto}.in-tb table{width:100%;border-collapse:collapse;font-size:14.5px;font-variant-numeric:tabular-nums}.in-tb th,.in-tb td{padding:7px 4px;text-align:right;border-bottom:1px solid var(--line)}.in-tb th:first-child,.in-tb td:first-child{text-align:left}.in-tb th{font-size:13px;color:var(--mute)}
.in-kj{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:4px}.in-kj button{aspect-ratio:1;border:1.5px solid var(--line);border-radius:8px;font:700 21px/1 var(--jp);color:var(--ink);cursor:pointer;padding:0;background:var(--bg)}
.in-kj .q0,.k-sq.q0{background:var(--bg);border:1.5px dashed var(--line);color:var(--mute)}.in-kj .q1,.k-sq.q1{background:var(--s1)}.in-kj .q2,.k-sq.q2{background:var(--s2)}.in-kj .q3,.k-sq.q3{background:color-mix(in srgb,var(--shu) 24%,var(--bg));border-color:var(--shu)}.in-kj .q4,.k-sq.q4{background:var(--in-g);color:var(--on-ai);border-color:var(--in-g)}
.in-bar.mk{font:inherit;width:100%;border:0;background:none;color:inherit;text-align:left;cursor:pointer;grid-template-columns:minmax(8.6em,1.3fr) 1fr 1.8em 3em;min-height:44px;border-radius:8px;padding:2px 4px}.in-bar.mk.sel{background:var(--panel)}.in-bar.mk>div{position:relative}.in-bar.mk u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}.in-bar.mk small{font-size:13px;color:var(--mute);text-align:right;white-space:nowrap}.in-bar.mk small.dn{color:var(--ok)}.in-bar.mk small.up{color:var(--shu)}
.in-mk{padding:4px 8px 12px;border-left:3px solid var(--shu);margin:2px 0 8px}.in-mk ul{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:10px}.in-mk li s{display:block;color:var(--mute);font-family:var(--jp)}.in-mk li b{display:block;font-family:var(--jp);font-size:17px}.in-mk li span{display:block;font-size:14px;color:var(--mute)}
.in-mx th,.in-mx td{text-align:center!important;min-width:34px}.in-mx thead th:first-child .note{font-size:12px;font-weight:500}.in-mx .m1{background:color-mix(in srgb,var(--shu) 16%,var(--bg))}.in-mx .m2{background:color-mix(in srgb,var(--shu) 32%,var(--bg))}.in-mx .m3{background:color-mix(in srgb,var(--shu) 52%,var(--bg))}.in-mx .m4{background:var(--shu);color:var(--bg);font-weight:700}
.ef-one{background:var(--in-g)}.ef-more{background:var(--s3)}.ef-peek{background:var(--s1)}.ef-no{background:var(--shu)}.k-sq.o{background:var(--shu)}
.in-def{margin:6px 0 0;padding-left:18px;display:grid;gap:7px;font-size:14.5px;line-height:1.45}
.cal i.hit{cursor:pointer}
#in-tip{position:fixed;z-index:60;max-width:min(280px,calc(100vw - 16px));padding:7px 11px;border-radius:8px;background:var(--board);color:#fff;font-size:14px;line-height:1.35;pointer-events:none;opacity:0;transition:opacity .12s;box-shadow:0 2px 10px rgba(0,0,0,.35)}#in-tip.show{opacity:1}
.rl-race{display:flex;align-items:center;gap:8px;width:100%;margin:10px 0 0;padding:10px 12px;min-height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit;font-size:14.5px;text-align:left;cursor:pointer}.rl-race i{color:var(--ai);font-style:normal;margin-left:auto;font-weight:700}
</style>`);
  window.INSIGHTS = { show: tab => { ui.tab = tab; keep(); A.go("progress"); }, open: () => open(false), nudge, _t: { findings, race, growth, recall, csv, records, missBy } };
})();
