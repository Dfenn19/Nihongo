/* Core logic: furigana, answer checking, spaced repetition. No DOM. */
(function (root) {
  const BLK = /([0-9０-９々一-鿿㐀-䶿ヶ〆]+)\[([^\]]+)\]/g;
  const PUNCT = /[\s　。、，,．.！!？?「」『』（）()・…〜~]/g;

  // "食[た]べる" -> [{t:"食",r:"た"},{t:"べる"}]
  function parse(s) {
    const out = []; let last = 0; let m;
    s = String(s).replace(/<br\s*\/?>/g, " / ");
    BLK.lastIndex = 0;
    while ((m = BLK.exec(s))) {
      if (m.index > last) out.push({ t: s.slice(last, m.index) });
      let r = m[2];
      // Guard against furigana that repeats an お/ご prefix already written before the kanji (ご飯[ごはん] → はん).
      const prev = out.length ? out[out.length - 1] : null;
      if (prev && !prev.r && /[おご]$/.test(prev.t) && r.length > 1 && r[0] === prev.t.slice(-1)) r = r.slice(1);
      out.push({ t: m[1], r });
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push({ t: s.slice(last) });
    return out;
  }
  const plain = s => parse(s).map(p => p.t).join("");
  const kana = s => parse(s).map(p => p.r || p.t).join("");

  const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const wide = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  // Kanji spellings speech recognisers like to use for words written in kana.
  const ALIAS = [
    [/一緒/g, "いっしょ"], [/下さい/g, "ください"], [/分か/g, "わか"], [/美味し/g, "おいし"],
    [/綺麗/g, "きれい"], [/沢山/g, "たくさん"], [/有難う/g, "ありがとう"], [/何処/g, "どこ"],
    [/誰/g, "だれ"], [/色々/g, "いろいろ"], [/鞄/g, "かばん"], [/煙草/g, "たばこ"], [/箸/g, "はし"],
    [/林檎/g, "りんご"], [/出来/g, "でき"], [/事/g, "こと"], [/(^|[^0-9一-鿿])時/g, "$1とき"],
    [/方が/g, "ほうが"], [/良い/g, "いい"], [/良か/g, "よか"], [/良く/g, "よく"], [/居/g, "い"],
    [/有り/g, "あり"], [/無い/g, "ない"], [/無かっ/g, "なかっ"], [/成り/g, "なり"], [/成っ/g, "なっ"],
    [/貰/g, "もら"], [/呉れ/g, "くれ"], [/上げ/g, "あげ"], [/頂/g, "いただ"], [/仕舞/g, "しま"],
    [/て置/g, "てお"], [/で置/g, "でお"], [/位/g, "ぐらい"], [/等/g, "など"], [/迄/g, "まで"],
    [/御免/g, "ごめん"], [/御願い/g, "おねがい"], [/お願い/g, "おねがい"], [/又/g, "また"],
    [/掛け/g, "かけ"], [/付い/g, "つい"], [/遣っ/g, "やっ"], [/中々/g, "なかなか"], [/是非/g, "ぜひ"],
    [/余り/g, "あまり"], [/迚も/g, "とても"], [/少しも/g, "すこしも"], [/直ぐ/g, "すぐ"]
  ];
  // Kanji numerals become digits (十二時 → 12時), on both sides, so either way of writing a number matches.
  const KD = { "〇": 0, "零": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 }, KM = { "十": 10, "百": 100, "千": 1000 };
  function kNum(run) {
    if (/^[0-9]+$/.test(run)) return run;
    let total = 0, sec = 0, cur = 0, digits = true;
    for (const ch of run) if (!(ch in KD)) digits = false;
    if (digits && run.length > 1) return run.split("").map(c => KD[c]).join("");   // 二〇二六 → 2026
    for (const ch of run) {
      if (/[0-9]/.test(ch)) cur = cur * 10 + +ch;
      else if (ch in KD) cur = KD[ch];
      else if (ch in KM) { sec += (cur || 1) * KM[ch]; cur = 0; }
      else if (ch === "万") { total += ((sec + cur) || 1) * 10000; sec = 0; cur = 0; }
    }
    return String(total + sec + cur);
  }
  const numK = s => s.replace(/[0-9〇零一二三四五六七八九十百千万]+/g, r => /[〇零一二三四五六七八九十百千万]/.test(r) ? kNum(r) : r);
  // A rewrite is skipped when the target itself uses that kanji (時間, 仕事, 10分かかります).
  function normRec(s, target) {
    s = wide(String(s)).replace(PUNCT, "");
    const tp = target ? wide(plain(target)).replace(PUNCT, "") : "";
    for (const [re, to] of ALIAS) { if (tp) { re.lastIndex = 0; if (re.test(tp)) { re.lastIndex = 0; continue; } re.lastIndex = 0; } s = s.replace(re, to); }
    return toHira(numK(s));
  }

  // Units the answer is matched against: a furigana block may be said as kanji or kana.
  function units(target) {
    const u = [];
    for (const p of parse(target)) {
      if (p.r) {
        const k = toHira(numK(wide(p.t))), r = toHira(p.r);
        u.push({ t: p.t, r: p.r, alts: [k, r], read: r, w: r.length });
      } else {
        for (const ch of numK(p.t)) {
          const n = toHira(wide(ch));
          if (PUNCT.test(ch)) { PUNCT.lastIndex = 0; u.push({ t: ch, alts: [], w: 0, punct: true }); continue; }
          PUNCT.lastIndex = 0;
          u.push({ t: ch, alts: [n], read: n, w: 1 });
        }
      }
    }
    return u;
  }

  // Edit-distance alignment between what was said/typed and the target.
  // Answers are judged by sound. Voice typing often picks another kanji with the same reading (聴きます for 聞きます, 暑い for 熱い),
  // so written text also matches when it can be read exactly like the target. READ holds each kanji's readings (KANJIDIC).
  let READ = null;
  const KJ = /[一-鿿々]/, VOICED = {}, HALF = {};
  "かきくけこさしすせそたちつてとはひふへほ".split("").forEach((c, i) => VOICED[c] = "がぎぐげござじずぜぞだぢづでどばびぶべぼ"[i]);
  "はひふへほ".split("").forEach((c, i) => HALF[c] = "ぱぴぷぺぽ"[i]);
  function setReadings(m) { READ = {}; for (const k in m) READ[k] = m[k].split("|"); }
  // Every way of reading the text at i, as [reading, next position]. Kanji inside a word may be voiced (人々) or shortened (学校).
  function readAt(R, i, inside) {
    const out = [];
    for (let len = 4; len > 1; len--) { const w = R.slice(i, i + len); if (w.length === len && READ[w]) READ[w].forEach(r => out.push([r, i + len])); }
    let c = R[i]; if (c === "々" && i) c = R[i - 1];
    (READ[c] || []).forEach(r => {
      const v = [r]; if (inside) { if (VOICED[r[0]]) v.push(VOICED[r[0]] + r.slice(1)); if (HALF[r[0]]) v.push(HALF[r[0]] + r.slice(1)); }
      if (R[i + 1] && KJ.test(R[i + 1])) v.slice().forEach(x => { if (x.length > 1 && /[つくちき]$/.test(x)) v.push(x.slice(0, -1) + "っ"); });
      v.forEach(x => out.push([x, i + 1]));
    });
    return out;
  }
  // Where text starting at i lines up by sound with whole units starting at j: a list of [next i, next j].
  function sameSound(R, U, i, j) {
    const ends = [], seen = new Set();
    (function go(hi, uj, off, kan, steps) {
      const key = hi + "," + uj + "," + off + "," + kan; if (seen.has(key) || steps > 10) return; seen.add(key);
      while (uj < U.length && U[uj].punct) uj++;
      if (off === 0 && kan && hi > i) ends.push([hi, uj]);
      if (uj >= U.length || hi >= R.length) return;
      const feed = (r, nx, k) => { // use up the reading r against the units
        let u = uj, o = off;
        for (let p = 0; p < r.length;) { while (u < U.length && U[u].punct) u++; if (u >= U.length) return; const t = U[u].read, n = Math.min(r.length - p, t.length - o); if (t.substr(o, n) !== r.substr(p, n)) return; p += n; o += n; if (o === t.length) { u++; o = 0; } }
        go(nx, u, o, kan || k, steps + 1);
      };
      if (KJ.test(R[hi])) readAt(R, hi, hi > i && KJ.test(R[hi - 1])).forEach(([r, nx]) => feed(r, nx, 1)); else feed(R[hi], hi + 1, 0);
    })(i, j, 0, 0, 0);
    return ends;
  }
  function check(said, target) {
    const R = normRec(said, target), U = units(target);
    const n = R.length, m = U.length, INF = 1e9;
    const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF));
    const bk = Array.from({ length: n + 1 }, () => new Array(m + 1));
    dp[0][0] = 0;
    const relax = (i, j, c, from) => { if (c < dp[i][j]) { dp[i][j] = c; bk[i][j] = from; } };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const c = dp[i][j]; if (c >= INF) continue;
      if (j < m) {
        const u = U[j];
        if (u.punct) { relax(i, j + 1, c, [i, j, "ok"]); continue; }
        for (const a of u.alts) if (a && R.startsWith(a, i)) relax(i + a.length, j + 1, c, [i, j, "ok"]);
        if (READ && i < n) for (const [ni, nj] of sameSound(R, U, i, j)) relax(ni, nj, c + 1e-6, [i, j, "ok"]); // a hair dearer, so a literal match is used where there is one
        relax(i, j + 1, c + u.w, [i, j, "miss"]);
        const mx = Math.max(1, ...u.alts.map(a => a.length));
        for (let k = 1; k <= mx && i + k <= n; k++) relax(i + k, j + 1, c + Math.max(u.w, 1) * (u.w > 1 ? 0.5 : 1) + (u.w > 1 ? Math.abs(k - u.w) * 0.5 : 0), [i, j, "miss"]);
      }
      if (i < n) relax(i + 1, j, c + 1, [i, j, "extra"]);
    }
    const marks = new Array(m).fill("ok"), at = new Array(m).fill(null); let extra = 0; // at: where each unit was found in what was heard
    let i = n, j = m;
    while (i > 0 || j > 0) {
      const b = bk[i][j]; if (!b) break;
      if (b[2] === "extra") extra++; else { marks[b[1]] = b[2]; at[b[1]] = [b[0], i]; for (let x = b[1] + 1; x < j; x++) at[x] = [i, i]; }
      i = b[0]; j = b[1];
    }
    const total = U.reduce((s, u) => s + u.w, 0) || 1;
    const score = Math.max(0, 1 - Math.round(dp[n][m] * 1e3) / 1e3 / total);
    return { score, marks, units: U, heard: said, extra, at, norm: R };
  }

  // ---- Spaced repetition (simplified SM-2) ----
  // Day number of the local calendar date (UTC-based so clock changes and time zones never shift it).
  function dayNum(d) { d = d || new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function grade(card, g, today) {
    card = Object.assign({ i: 0, e: 2.5, r: 0, l: 0, s: 0 }, card || {});
    card.s++;
    if (g === "again") { card.l++; card.r = 0; card.i = 0; card.e = Math.max(1.3, card.e - 0.2); card.d = today; card.miss = 1; }
    else {
      let i = card.r === 0 ? 1 : card.r === 1 ? 3 : Math.round(card.i * card.e);
      if (g === "hard") { i = Math.max(1, Math.round((card.i || 1) * 1.2)); card.e = Math.max(1.3, card.e - 0.15); }
      if (g === "easy") { i = Math.round(Math.max(i, 2) * 1.4); card.e += 0.15; }
      card.r++; card.i = Math.max(1, i); card.d = today + card.i; card.miss = 0;
    }
    card.e = Math.round(card.e * 100) / 100;
    return card;
  }

  const api = { parse, plain, kana, normRec, units, check, setReadings, dayNum, grade, toHira };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.JP = api;
})(this);
