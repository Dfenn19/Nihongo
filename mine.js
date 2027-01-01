/* What's personal to the learner:
   mistakes: why each answer was wrong, kept as a tag ("p:に>で" = said に where で belongs), and a session built from them;
   my words: words saved by tapping them in a text, reviewed on their own schedule;
   listening effort: how many plays a conversation took, and whether the transcript was opened;
   best():   what's most worth practising now, with the reason.
   Saved in S.mk, S.sw and S.le, in the cloud document "mine". */
(function () {
  "use strict";
  const A = window.APP; if (!A) return;
  const { $, esc, ruby, JP } = A, X = A.data, E = () => window.EXPLAIN;
  const DAY = 864e5, now = () => Date.now(), save = () => A.save(["mine"]);
  const strip = h => { const d = document.createElement("div"); d.innerHTML = h; d.querySelectorAll("rt").forEach(r => r.remove()); return d.textContent; };

  // ---------- mistakes: names ----------
  const G = { topicq: "は after a question word", kosoado: "この, これ and ここ mixed up", adj: "Joining adjectives to words", rel: "の between a verb and a noun", aru: "あります or います", count: "The wrong counter", cond: "Which “if” to use", pattern: "Leaving out the pattern", order: "Word order" };
  const EN = { past: "Past endings", pastneg: "Past negative endings", neg: "Negative endings", want: "〜たい, wanting to", invite: "Invitations and offers", ask: "Requests", q: "Question endings", polite: "Polite endings", other: "Sentence endings" };
  const SN = { long: "Long and short vowels", tsu: "Small っ", voice: "Voicing marks (か or が)", near: "One sound off" };
  function name(tag) {
    const i = tag.indexOf(":"), a = i < 0 ? tag : tag.slice(0, i), b = i < 0 ? "" : tag.slice(i + 1);
    if (a === "p") { const [x, y] = b.split(">"); return x === "-" ? `Leaving out ${y}` : `${x} where it needs ${y}`; }
    if (a === "f") return b === "dict" ? "Dictionary form" : String(X.FL[b] || b).replace(/^./, c => c.toUpperCase());
    if (a === "e") return EN[b] || EN.other; if (a === "s") return SN[b] || SN.near; if (a === "g") return G[b] || "Grammar";
    if (a === "l") { const g = A.GI[b]; return g ? `${JP.plain(g.t)} (lesson ${g.l})` : "Grammar point"; }
    return { w: "A different word", m: "Leaving a word out", a: "Adding something extra", r: "Kanji readings", k: "Look-alike kanji" }[a] || "Other";
  }
  const GROUP = { p: "p", f: "f", e: "f", s: "s", w: "w", r: "w", k: "w", m: "w", a: "g", g: "g", l: "g" }, group = t => GROUP[t[0]] || "g";
  // ---------- mistakes: from a reason to a tag ----------
  const sounds = t => /vowel is/.test(t) ? "s:long" : /small っ/.test(t) ? "s:tsu" : /voicing/.test(t) ? "s:voice" : /Very close/.test(t) ? "s:near" : "";
  function endTag(e) { return /ませんでした|なかった/.test(e) ? "pastneg" : /たい|たく/.test(e) ? "want" : /ませんか|ましょう/.test(e) ? "invite" : /ください/.test(e) ? "ask" : /ました|でした|かった/.test(e) ? "past" : /ません|ない/.test(e) ? "neg" : /か$/.test(e) ? "q" : /ます|です/.test(e) ? "polite" : "other"; }
  function tagsOf(list) {
    const out = [], K = { q: "g:topicq", dem: "g:kosoado", adj: "g:adj", rel: "g:rel", exist: "g:aru", count: "g:count", cond: "g:cond", pattern: "g:pattern", order: "g:order", word: "w", miss: "m", add: "a" };
    (list || []).forEach(x => { if (!x || x.soft || x.ok || x.k === "pat" || x.k === "far") return; const t = x.tag || (x.k === "sound" ? sounds(strip(x.t)) || "s:near" : K[x.k]); if (t && !out.includes(t)) out.push(t); });
    return out.slice(0, 3);
  }
  // A card review: kind is the deck, why the reasons shown.
  function cardTags(kind, why, f) {
    if (kind === "v") return ["f:" + f];
    if (kind === "w" || kind === "k") { const s = sounds(strip((why || []).map(x => x.t || x).join(" "))); return [s || (kind === "k" ? "r" : "w")]; }
    return tagsOf(why);
  }
  function log(tags, o) {
    if (!tags || !tags.length) return; const S = A.S; S.mk = S.mk || []; let t = now(); const last = S.mk[S.mk.length - 1]; if (last && t <= last[0]) t = last[0] + 1;
    tags.forEach((g, i) => S.mk.push([t + i, g, String(o.key || "").slice(0, 24), String(o.said || "").slice(0, 60), String(o.target || "").slice(0, 160), String(o.en || "").slice(0, 120), 0]));
    if (S.mk.length > 1500) S.mk.splice(0, S.mk.length - 1500);
    S.mk.slice(0, -250).forEach(e => { e[3] = e[4] = e[5] = ""; }); // older ones keep only the pattern
    save();
  }
  // Two options that differ only by a particle, or by the form of one verb.
  const PART = /^(は|が|を|に|で|へ|と|も|の|や|から|まで|までに|より)$/;
  function pairTag(picked, right) {
    const a = JP.plain(picked).replace(/[\s。、]/g, ""), b = JP.plain(right).replace(/[\s。、]/g, ""); if (PART.test(a) && PART.test(b)) return `p:${a}>${b}`;
    let i = 0, j = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j); if (i && PART.test(x) && PART.test(y)) return `p:${x}>${y}`;
    const v = E() && E()._look ? E()._look(b) : null, w = v && v.v ? E()._look(a) : null; return w && w.v && w.v === v.v && v.f ? "f:" + v.f : "";
  }
  function option(q, picked) { // a test question answered wrongly
    const d = q.xd, r = q.opts[q.ans], en = d && d.en || ""; let t = "";
    if (d) t = d.t === "part" ? `p:${picked}>${d.pt}` : d.t === "read" ? "r" : d.t === "kanji" ? "k" : d.t === "mean" ? "w" : d.t === "star" ? "g:order" : "";
    else t = pairTag(picked, r);
    if (t) log([t], { said: picked, target: d && (d.t === "star" || d.t === "part") ? d.s || r : d && d.w || r, en });
  }

  // ---------- mistakes: counting ----------
  const recent = (a, b) => (A.S.mk || []).filter(e => e[0] >= now() - b * DAY && e[0] < now() - a * DAY);
  const answers = (a, b) => { let n = 0; const t = A.rollDay(); for (let d = t - b + 1; d <= t - a; d++) n += A.dayTotal((A.S.log || {})[d]); return n; };
  function patterns(days, g) {
    const m = {}, add = (l, k) => l.forEach(e => { if (g && g !== "all" && group(e[1]) !== g) return; const o = m[e[1]] = m[e[1]] || { tag: e[1], n: 0, was: 0, ex: [] }; o[k]++; if (k === "n" && e[4]) o.ex.unshift(e); });
    add(recent(0, days), "n"); add(recent(days, 2 * days), "was");
    return Object.values(m).filter(o => o.n).map(o => Object.assign(o, { name: name(o.tag) })).sort((a, b) => b.n - a.n || b.was - a.was);
  }
  const first = () => (A.S.mk || []).length ? A.S.mk[0][0] : 0;

  // ---------- the mistakes session ----------
  const lesson = () => Math.max(5, A.S.set.lesson || 35), pick = (a, n) => A.shuffle(a.slice()).slice(0, n);
  // Sentences where only one particle can be right. は/が and に/へ overlap, so those pairs are used only where the grammar decides.
  function particleQs(want, got, n) {
    const R = E()._role, T = E()._tail, out = [];
    pick(A.G.filter(p => p.l <= lesson()).flatMap(p => p.ex.map(e => ({ e, p }))), 999).forEach(({ e, p }) => {
      if (out.length >= n) return; const ph = e[0].trim().split(/\s+/); if (ph.length < 3 || ph.length > 8) return;
      const i = ph.findIndex((x, k) => k < ph.length - 1 && !/、/.test(x) && T(x) === want); if (i < 0) return;
      const noun = ph[i].slice(0, -want.length), rest = ph.slice(i + 1); if (/(ない|て|で|か)$/.test(JP.plain(noun)) || (/^[にで]$/.test(want) && /(止|座|泊|寝|待|集ま)/.test(rest.join("")))) return; const why = strip(R(want, noun, rest)), sure = /Question words|like, want|わかる|exists|hurts/.test(why); if (want === "が" && !sure) return; if (want === "は" && got !== "を" && got !== "に" && got !== "で") return;
      let bad = ["に", "で", "を", "が", "と", "へ", "から", "まで", "の"].filter(x => x !== want && !(want === "に" && x === "へ") && !(want === "へ" && /[にとまで]/.test(x)) && !(want === "を" && /^が$/.test(x) && /たい/.test(rest.join(""))) && !(want === "と" && x === "に") && !(want === "に" && x === "と") && !(/^(から|まで)$/.test(want) && /^(に|で|から|まで|へ)$/.test(x)) && !(want === "に" && x === "から") && !(want === "は" && x === "が") && !(want === "が" && x === "は"));
      const o = [want].concat(got && got !== "-" && bad.includes(got) ? [got] : []); pick(bad.filter(x => !o.includes(x)), 4 - o.length).forEach(x => o.push(x));
      out.push({ t: "pick", tag: `p:${got}>${want}`, s: ph.map((x, k) => k === i ? noun + "（　）" : x).join(" "), full: e[0], en: e[1], opts: A.shuffle(o), want, noun, rest });
    });
    return out;
  }
  function verbQs(f, n) {
    const V = A.V, C = A.S.srs.v || {}, idx = V.map((_, i) => i).filter(i => V[i][3][f]), seen = idx.filter(i => C[`v:${i}:${f}`]).sort((a, b) => (C[`v:${b}:${f}`].l || 0) - (C[`v:${a}:${f}`].l || 0));
    return seen.slice(0, Math.ceil(n / 2)).concat(pick(idx.slice().sort((a, b) => (V[a].rank || 0) - (V[b].rank || 0)).slice(0, 80).filter(i => !seen.includes(i)), n)).slice(0, n).map(i => ({ t: "say", tag: "f:" + f, v: V[i], f, target: V[i][3][f], en: V[i][1] }));
  }
  function redo(max) {
    const seen = {}, out = []; (A.S.mk || []).slice().reverse().forEach(e => { if (out.length >= max || e[6] || !e[4] || !e[5] || seen[e[4]] || /^[rk]$/.test(e[1]) || e[0] < now() - 45 * DAY || e[2].startsWith("v:")) return; seen[e[4]] = 1; out.push({ t: "say", redo: 1, tag: e[1], target: e[4], en: e[5], was: e[3], gid: e[2].startsWith("g:") ? e[2].slice(2) : "" }); }); return out;
  }
  function build(only) {
    let P = patterns(30); if (only) P = P.filter(p => p.tag === only).concat(P.some(p => p.tag === only) ? [] : [{ tag: only, n: 1 }]);
    const qs = [], top = P.slice(0, only ? 1 : 4), each = only ? 6 : 3;
    top.forEach(p => {
      const [a, b] = [p.tag.split(":")[0], p.tag.slice(p.tag.indexOf(":") + 1)];
      if (a === "p") { const [x, y] = b.split(">"); qs.push(...particleQs(y, x, each)); if (x !== "-" && particleQs(x, y, 1).length) qs.push(...particleQs(x, y, only ? 3 : 1)); }
      else if (a === "f" && b !== "dict") qs.push(...verbQs(b, each));
      else if (a === "e") { const f = { past: "past", neg: "neg", pastneg: "pneg" }[b]; if (f) qs.push(...verbQs(f, 2)); }
      else if (a === "l" && A.GI[b]) qs.push(...pick(A.GI[b].ex, 2).map(e => ({ t: "say", tag: p.tag, target: e[0], en: e[1], gid: b })));
    });
    const mine = redo(30).filter(r => !only || r.tag === only).slice(0, only ? 6 : 5), all = A.shuffle(qs).slice(0, 12 - mine.length), out = []; let i = 0, j = 0;
    while (i < all.length || j < mine.length) { if (i < all.length) out.push(all[i++]); if (i < all.length) out.push(all[i++]); if (j < mine.length) out.push(mine[j++]); }
    return out;
  }
  let R = null;
  const MIC = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
  const bar = (i, n) => `<div class="lx-bar"><button class="lx-x" id="mi-x" aria-label="Stop">✕</button><div class="lx-prog"><i style="width:${Math.round(100 * i / n)}%"></i></div><span class="lx-combo">${Math.min(i + 1, n)}/${n}</span></div>`;
  const box = lab => { const d = A.dict; return `<div class="paper"><label for="ans" class="note" style="padding:0 4px">Your answer</label><textarea id="ans" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="話してください…"></textarea><div class="ghost" id="ghost"></div></div>
      <div class="row"><button class="mic" id="mic" aria-label="Speak your answer" ${d ? "" : "hidden"}>${MIC}</button><span class="miclabel">${d ? "Tap the red button, speak, then Check." : "Use your keyboard's microphone with the Japanese keyboard."}</span></div>
      <div class="row"><button class="btn" id="mi-ok">Check</button><button class="btn ghostb" id="mi-no">${lab || "Show answer"}</button></div>`; };
  function wireBox(check) {
    const m = $("#mic"); if (m) m.onclick = () => { const d = A.dict; if (!d) return; if (d.active()) d.stop().catch(() => {}); else d.start({ language: "ja" }).catch(() => A.toast("The microphone didn't start. Use your keyboard's microphone instead.")); };
    const go = async up => { const d = A.dict; if (d && d.active()) { try { await d.stop(); } catch (e) {} } const v = ($("#ans") && $("#ans").value || "").trim(); if (!up && !v) return A.toast("Say or type an answer first."); check(up ? "" : v); };
    $("#mi-ok").onclick = () => go(false); $("#mi-no").onclick = () => go(true); $("#ans").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(false); } };
  }
  function openMistakes() {
    const P = patterns(30), n = P.reduce((s, p) => s + p.n, 0), left = redo(99).length;
    $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">Mistakes session</h1><p class="lede">A short drill built from what you've actually got wrong: the same patterns in new sentences, then your own missed sentences again.</p>
      ${P.length ? `<button class="start" id="mi-go" style="display:block"><b>Start</b><span>About 12 questions · ${left ? `${left} of your own sentence${left === 1 ? "" : "s"} waiting` : "new sentences with your patterns"}</span></button>
      <h2 class="sech">Your patterns, last 30 days</h2><p class="note">${n} mistake${n === 1 ? "" : "s"} with a clear cause. Tap one to drill just that.</p><div class="hub">${P.slice(0, 8).map(p => `<button class="hubc" data-tag="${esc(p.tag)}"><span class="gl" style="font-size:18px">${p.n}</span><span><b>${esc(p.name)}</b><span>${p.ex[0] && p.ex[0][3] ? `Last time: ${esc(p.ex[0][3])}` : "Drill it in new sentences"}</span></span></button>`).join("")}</div>`
      : `<div class="pane"><h2>Nothing recorded yet</h2><p>The app has just started keeping track of why an answer was wrong. Do some reviews or a drill, and your patterns will build up here.</p>${X.weakSpots(10).length ? `<button class="btn" id="mi-weak">Practise your most-missed cards for now</button>` : ""}</div>`}`;
    if ($("#mi-go")) $("#mi-go").onclick = () => start(); if ($("#mi-weak")) $("#mi-weak").onclick = () => X.drill(X.weakSpots(10).map(w => w.k));
    $("#card").querySelectorAll("[data-tag]").forEach(b => b.onclick = () => start(b.dataset.tag));
  }
  function start(only) { const qs = build(only); if (!qs.length) return A.toast("No drill for that one yet. Try the full session."); R = { qs, i: 0, ok: 0, n: 0, xp: 0, fixed: 0 }; A.focus(true); draw(); }
  function draw() {
    const q = R.qs[R.i]; if (!q) return done(); let h;
    if (q.t === "pick") {
      const a = q.pick !== undefined, ok = a && q.opts[q.pick] === q.want;
      h = `<span class="lx-kind">${esc(name(q.tag))}</span><p class="lx-ask">Which particle fits?</p><p class="lx-q" lang="ja">${ruby(q.s)}</p><p class="lx-en">${esc(q.en)}</p><div class="lx-opts">${q.opts.map((o, i) => `<button class="lx-opt ${a ? o === q.want ? "is" : i === q.pick ? "no" : "" : ""}" data-o="${i}" ${a ? "disabled" : ""} lang="ja"><span class="k">${i + 1}</span><span>${o}</span></button>`).join("")}</div>
        ${a ? `<div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? "正解！ Correct" : "Not quite"}</h3><p class="sent" lang="ja">${ruby(q.full)}</p><p>${E()._role(q.want, q.noun, q.rest)}</p>${ok ? "" : `<p class="note">${E().choice({ t: "part", pt: q.want, noun: q.noun, rest: q.rest }, q.opts[q.pick])[0].split(" You picked ").slice(1).map(x => "You picked " + x).join("")}</p>`}<button class="lx-play" id="mi-say">▶ Hear it</button></div><button class="lx-go next" id="mi-nx">Continue →</button>` : ""}`;
    } else {
      const r = q.res, ask = q.v ? `<p class="lx-ask">Say the <b>${esc(String(X.FL[q.f]))}</b></p><p class="lx-q" lang="ja" style="font-weight:800">${ruby(q.v[0])}</p><p class="lx-en">${esc(q.v[1])}</p>` : `<p class="lx-ask">${q.redo ? "You missed this one. Say it again:" : "Say it in Japanese:"}</p><p class="lx-q" style="font-weight:800">${esc(q.en)}</p>`;
      h = `<span class="lx-kind">${q.redo ? "Your sentence" : esc(name(q.tag))}</span>${ask}` + (!r ? box() : `<div class="lx-fb ${r.ok ? "ok" : "no"}"><h3>${r.ok ? q.redo ? "正解！ You fixed it" : "正解！ Correct" : r.said ? "Not quite" : "Answer"}</h3>${r.said ? `<p class="said">You said: <b lang="ja">${esc(r.said)}</b></p>` : ""}${q.was && q.was !== r.said ? `<p class="note was">Last time: <span lang="ja">${esc(q.was)}</span></p>` : ""}${r.note ? `<div class="why good"><p>${r.note}</p></div>` : E().html(r.why, { h: "Why it's not right", target: q.v ? "" : q.target, open: !r.ok && !!r.said })}<p class="sent" lang="ja">${ruby(q.target)}</p><button class="lx-play" id="mi-say">▶ Hear it</button></div><button class="lx-go next" id="mi-nx">Continue →</button>`);
    }
    $("#card").innerHTML = bar(R.i, R.qs.length) + h; $("#mi-x").onclick = () => done(true);
    $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; const ok = q.opts[q.pick] === q.want; score(q, ok); if (!ok) log([`p:${q.opts[q.pick]}>${q.want}`], { said: "", target: "", en: "" }); draw(); show(q.full); });
    if ($("#mi-nx")) $("#mi-nx").onclick = () => { R.i++; draw(); scrollTo(0, 0); }; if ($("#mi-say")) $("#mi-say").onclick = () => A.speak(q.full || q.target);
    if ($("#mi-ok")) wireBox(said => {
      const c = JP.check(said, q.target); let ok = !!said && c.score > .999 && !c.extra, why = [], note = "";
      if (said && !ok) { why = q.v ? E().verb(said, q.v, q.f) : E().typed(said, q.target, { en: q.en, p: A.GI[q.gid] || null }); if (!q.v && why.length && why.every(x => x.ok || x.soft)) { ok = true; note = why.map(x => x.t).join(" "); why = []; } else if (!q.v && !why.length && c.score > .95) ok = true; } else if (!said && q.v) why = E().verb("", q.v, q.f).slice(-1);
      q.res = { said, ok, why, note }; score(q, ok);
      if (ok && q.redo) { R.fixed++; (A.S.mk || []).forEach(e => { if (e[4] === q.target) e[6] = 1; }); save(); }
      if (!ok && said) log(q.v ? ["f:" + q.f] : tagsOf(why), { key: q.gid ? "g:" + q.gid : "", said, target: q.v ? "" : q.target, en: q.v ? "" : q.en });
      draw(); show(q.target);
    });
  }
  const show = t => { if (A.S.set.autoplay !== false) setTimeout(() => A.speak(t), 250); const f = $(".lx-fb"); if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  function score(q, ok) { R.n++; if (ok) R.ok++; const x = ok ? 4 : 1; R.xp += x; A.addXP(x); A.logActivity("mx", ok ? 1 : 0, 1); A.save(["meta"]); A.renderStats(); try { navigator.vibrate && navigator.vibrate(ok ? 25 : [50, 60, 50]); } catch (e) {} if (!ok && !q.again) { const c = Object.assign({}, q, { again: 1 }); delete c.pick; delete c.res; if (c.opts) c.opts = A.shuffle(c.opts); R.qs.push(c); } }
  function done(early) {
    const r = R; R = null; A.focus(false); if (!r || (early && !r.n)) return A.back();
    if (A.planEvent) A.planEvent({ type: "mistakes" });
    $("#card").innerHTML = `<div class="lx-end"><div class="lx-stars" style="color:var(--ok)">直</div><h2 style="margin:4px 0">Mistakes session done</h2><p>${r.fixed ? `You fixed ${r.fixed} of your own sentence${r.fixed === 1 ? "" : "s"}. ` : ""}${r.ok === r.n ? "Everything right this time." : "The ones you missed will come up again."}</p><div class="lx-tiles"><div><b>${Math.round(100 * r.ok / r.n)}%</b><span>right</span></div><div><b>${r.n}</b><span>answers</span></div><div><b>+${r.xp}</b><span>XP</span></div></div><div class="lx-row"><button class="pri" id="mi-ag">Another round</button><button id="mi-pr">See my patterns</button><button id="mi-dn">Done</button></div></div>`;
    $("#mi-ag").onclick = () => start(); $("#mi-pr").onclick = () => INSIGHTS.show ? INSIGHTS.show("mem") : A.go("progress"); $("#mi-dn").onclick = () => A.back();
  }

  // ---------- my words ----------
  const words = () => { const S = A.S; if (!S.sw || typeof S.sw !== "object") S.sw = {}; return S.sw; }, live = () => Object.entries(words()).filter(([, w]) => !w.x), key = jp => JP.plain(jp).replace(/\s/g, "");
  const has = jp => { const w = words()[key(jp)]; return !!(w && !w.x); };
  function toggle(jp, en, ctx) { const k = key(jp), W = words(), on = !has(jp); if (on) W[k] = Object.assign({ c: null }, W[k] || {}, { jp, en, ctx: String(ctx || "").slice(0, 200), t: now(), x: 0 }); else W[k] = Object.assign(W[k], { x: 1, t: now() }); save(); return on; }
  const due = () => { const t = A.rollDay(); return live().filter(([, w]) => !w.c || w.c.d <= t).map(([k]) => k); };
  function openWords() {
    const L = live().sort((a, b) => b[1].t - a[1].t), d = due(), kn = L.filter(([, w]) => w.c && w.c.i >= 7).length;
    $("#card").innerHTML = `<button class="back" data-go="practice">← Practice</button><h1 class="h1">My words</h1><p class="lede">Words you saved while reading or listening. Tap any word in a transcript, passage or example, then “Save word”.</p>
      ${L.length ? `<div class="tiles sm"><div class="tile"><b>${L.length}</b><span>saved</span></div><div class="tile"><b>${kn}</b><span>known</span></div><div class="tile"><b>${d.length}</b><span>due now</span></div></div><button class="start" id="sw-go" style="display:block" ${d.length ? "" : "disabled"}><b>${d.length ? `Review ${Math.min(15, d.length)}` : "All caught up"}</b><span>${d.length ? "First what it means, then saying it from the English" : "They come back when they're due."}</span></button>
      <h2 class="sech">Saved words</h2><ul class="dr-list sw-list">${L.map(([k, w]) => `<li><b lang="ja">${ruby(w.jp)}</b><span>${esc(w.en)}</span><button class="lx-play" data-say="${esc(w.jp)}" aria-label="Hear it">▶</button><button class="lx-play" data-del="${esc(k)}">Remove</button></li>`).join("")}</ul>` : `<div class="pane"><h2>No words saved yet</h2><p>Do a listening exercise, open the transcript afterwards, and tap a word you don't know.</p><button class="btn" id="sw-li">Start a listening round</button></div>`}`;
    if ($("#sw-go")) $("#sw-go").onclick = () => runWords(); if ($("#sw-li")) $("#sw-li").onclick = () => LESSONS.listen();
    $("#card").querySelectorAll("[data-say]").forEach(b => b.onclick = () => A.speak(b.dataset.say)); $("#card").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { const w = words()[b.dataset.del]; w.x = 1; w.t = now(); save(); openWords(); });
  }
  let W = null;
  function runWords() { const ks = A.shuffle(due()).slice(0, 15); if (!ks.length) return A.toast("No saved words are due."); W = { ks, i: 0, n: 0, ok: 0, xp: 0, st: 0, res: null }; A.focus(true); drawW(); }
  function drawW() {
    const k = W.ks[W.i]; if (!k) return doneW(); const w = words()[k], mean = !w.c || w.c.r < 1, ctx = w.ctx ? `<p class="sent sw-ctx" lang="ja">${ruby(w.ctx)}</p>` : "";
    const grades = s => `<div class="grades">${[["again", "Missed"], ["hard", "Hard"], ["good", "Got it"], ["easy", "Easy"]].map(([g, l]) => `<button data-g="${g}" class="${g === s ? "sug" : ""}">${l}</button>`).join("")}</div>`; let h;
    if (mean) h = `<span class="lx-kind">What does it mean?</span><p class="kj-qk" lang="ja" style="font-size:clamp(34px,10vw,54px)">${W.st ? ruby(w.jp) : esc(JP.plain(w.jp))}</p>${ctx}${W.st ? `<div class="lx-fb ok"><h3>${esc(w.en)}</h3><button class="lx-play" id="sw-say">▶ Hear it</button></div>${grades("good")}` : `<button class="lx-go next" id="sw-show">Show the meaning</button>`}`;
    else h = `<span class="lx-kind">Say it in Japanese</span><p class="lx-q" style="font-weight:800;text-align:center">${esc(w.en)}</p>${W.res ? `<div class="lx-fb ${W.res.ok ? "ok" : "no"}"><h3>${W.res.ok ? "正解！ Correct" : W.res.said ? "Not quite" : "Answer"}</h3>${W.res.said ? `<p>You said: <b lang="ja">${esc(W.res.said)}</b></p>` : ""}${W.res.note ? `<div class="why good"><p>${W.res.note}</p></div>` : E().html(W.res.why, { h: "Why it's not right" })}<p class="sent" lang="ja">${ruby(w.jp)}</p>${ctx}<button class="lx-play" id="sw-say">▶ Hear it</button></div>${grades(W.res.ok ? "good" : "again")}` : box()}`;
    $("#card").innerHTML = bar(W.i, W.ks.length) + h; $("#mi-x").onclick = () => doneW(true);
    if ($("#sw-show")) $("#sw-show").onclick = () => { W.st = 1; drawW(); if (A.S.set.autoplay) A.speak(w.jp); }; if ($("#sw-say")) $("#sw-say").onclick = () => A.speak(w.jp);
    if ($("#mi-ok")) wireBox(said => { const r = said ? E().word(said, w.jp, w.en, null) : { ok: false, why: [] }, ok = !!said && (r.ok || JP.check(said, w.jp).score > .999); W.res = { said, ok, why: ok ? [] : r.why || [], note: ok ? r.note || "" : "" }; drawW(); if (A.S.set.autoplay) A.speak(w.jp); });
    $("#card").querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const g = b.dataset.g, ok = g !== "again"; w.c = JP.grade(w.c, g, A.rollDay()); w.t = now(); W.n++; if (ok) W.ok++; else if (W.ks.filter(x => x === k).length < 3) W.ks.splice(Math.min(W.ks.length, W.i + 4), 0, k); const x = ok ? 3 : 1; W.xp += x; A.addXP(x); A.logActivity("sw", ok ? 1 : 0, 1); A.save(["mine", "meta"]); A.renderStats(); W.i++; W.st = 0; W.res = null; drawW(); scrollTo(0, 0); });
  }
  function doneW(early) { const w = W; W = null; A.focus(false); if (!w || (early && !w.n)) return A.route === "mywords" ? openWords() : A.back(); if (A.planEvent) A.planEvent({ type: "words" }); $("#card").innerHTML = `<div class="lx-end"><div class="lx-stars" style="color:var(--ok)">語</div><h2 style="margin:4px 0">Your words: done</h2><div class="lx-tiles"><div><b>${Math.round(100 * w.ok / w.n)}%</b><span>right</span></div><div><b>${w.n}</b><span>answers</span></div><div><b>+${w.xp}</b><span>XP</span></div></div><div class="lx-row"><button class="pri" id="sw-hm">All my words</button><button id="sw-dn">Done</button></div></div>`; $("#sw-hm").onclick = () => A.go("mywords"); $("#sw-dn").onclick = () => A.back(); }

  // ---------- listening effort: [time, conversation, plays, transcript opened, right] ----------
  function heard(di, plays, peek, ok) { const S = A.S; S.le = S.le || []; S.le.push([now(), di, Math.max(0, plays), peek ? 1 : 0, ok ? 1 : 0]); if (S.le.length > 500) S.le.splice(0, S.le.length - 500); save(); }
  function effort(a, b) { const o = { one: 0, more: 0, peek: 0, no: 0, n: 0 }; (A.S.le || []).filter(e => e[0] >= now() - b * DAY && e[0] < now() - a * DAY).forEach(e => { o.n++; o[!e[4] ? "no" : e[3] ? "peek" : e[2] > 1 ? "more" : "one"]++; }); return o; }

  // ---------- best thing to do now ----------
  function best(quick) {
    const t = A.rollDay(), L = A.S.log || {}, c = [], add = (s, title, why, go, gl) => c.push({ s, title, why, go, gl });
    const P = patterns(14), k = window.KANJI && KANJI.summary ? KANJI.summary() : null, w = due().length, sum = (ks, days) => { let r = 0, n = 0; for (let d = t - days + 1; d <= t; d++) ks.forEach(x => { const e = L[d] && L[d][x]; if (Array.isArray(e)) { r += e[0]; n += e[1]; } }); return [r, n]; }, ago = ks => { for (let d = t; d > t - 60; d--) if (L[d] && ks.some(x => Array.isArray(L[d][x]) && L[d][x][1])) return t - d; return 99; }, fresh = !Object.keys(L).length, did = ks => ago(ks) === 0;
    if (P[0] && P[0].n >= 3) add(60 + Math.min(30, P[0].n * 3) - (did(["mx"]) ? 60 : 0), "Mistakes session", `${P[0].name}: ${P[0].n} times in the last two weeks.`, () => start(), "直");
    if (w >= 4) add(40 + Math.min(20, w), "My words", `${w} of your saved words are due.`, () => runWords(), "語");
    if (k && k.draw >= 3) add(45 - (did(["kj"]) ? 30 : 0), "Practise drawing kanji", `${k.draw} kanji you can read are waiting to be drawn.`, () => KANJI.draw(), "字");
    if (!fresh) [[["lc"], "Listening", "listening", () => LESSONS.listen(), "聴"], [["qr", "sp"], "Quick response", "speaking", () => QUICK.start(), "速"]].forEach(([ks, ti, n, go, gl]) => { const a = ago(ks); if (a >= 3) add(a > 30 ? 48 : 40 + Math.min(20, a * 2), ti, a > 30 ? `You haven't done any ${n} lately.` : `It's been ${a} days since you did any ${n}.`, go, gl); });
    const ar = [["g", "grammar reviews"], ["v", "verb reviews"], ["w", "word reviews"], ["k", "kanji word reviews"], ["d", "sentence listening"]].map(([x, n]) => [x, n, ...sum([x], 28)]).filter(x => x[3] >= 20).sort((a, b) => a[2] / a[3] - b[2] / b[3])[0];
    if (ar && ar[2] / ar[3] < .85) add(50 + 40 * (.85 - ar[2] / ar[3]), ar[1].replace(/^./, x => x.toUpperCase()), `Your lowest area: ${Math.round(100 * ar[2] / ar[3])}% right over four weeks.`, () => A.go("deck-" + ar[0]), "弱");
    c.sort((a, b) => b.s - a.s); return c[0] || { title: "Quick response", why: "Ten questions out loud, against the clock.", go: () => QUICK.start(), gl: "速" };
  }

  function stop() { const d = A.dict; if ((R || W) && d && d.active()) d.stop().catch(() => {}); R = null; W = null; }
  document.head.insertAdjacentHTML("beforeend", `<style>.sw-list li{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sw-list li b{font-size:20px}.sw-list li span{flex:1 1 40%}.sw-list .lx-play{margin:0}.sw-ctx{font-size:17px!important;text-align:left}.lx-end .lx-row{flex-wrap:wrap}</style>`);
  window.MINE = { log, tagsOf, cardTags, pairTag, option, patterns, name, group, first, answers, start, openMistakes, openWords, runWords, has, toggle, due, heard, effort, best, stop, count: () => live().length, _build: build, _p: particleQs };
})();
