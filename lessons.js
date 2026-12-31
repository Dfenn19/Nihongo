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
.lx-cbtn{text-align:left;border:2px solid var(--ai);background:var(--ai-soft);border-radius:16px;padding:14px 16px;min-height:84px}
.lx-cbtn b{display:block;font-size:20px}.lx-cbtn span{color:var(--mute);font-size:14px}
.lx-sec{font-size:15px;color:var(--mute);margin:20px 0 8px;font-weight:700}
.lx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(4.6em,1fr));gap:8px}
.lx-tile{position:relative;border:1.5px solid var(--line);background:var(--bg);border-radius:14px;padding:8px 4px 6px;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.lx-tile b{font-size:20px;line-height:1}
.lx-tile .s{font-size:12px;letter-spacing:1px;color:color-mix(in srgb,var(--mute) 60%,transparent)}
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
.lx-go{width:100%;min-height:54px;border-radius:14px;border:0;background:var(--ok);color:light-dark(#fff,#062014);font-weight:800;font-size:18px;margin-top:6px}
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
.lx-peek{margin-top:12px;border:1.5px dashed var(--line);border-radius:14px;padding:4px 12px}
.lx-peek summary{cursor:pointer;font-weight:700;padding:8px 0;color:var(--ai);min-height:28px}
.lx-trtools{display:flex;flex-wrap:wrap;gap:14px;margin:8px 0 6px;font-size:14px;color:var(--mute)}
.lx-trtools label{display:flex;align-items:center;gap:6px;min-height:36px}
.lx-trtools input{width:20px;height:20px;accent-color:var(--ai)}
.lx-tr{display:grid;gap:6px}
.lx-tl{position:relative;display:grid;grid-template-columns:auto 1fr;column-gap:10px;align-items:baseline;text-align:left;border:1.5px solid var(--line);background:var(--bg);border-radius:12px;padding:8px 48px 8px 10px;min-height:48px;color:var(--ink);transition:border-color .2s,background .2s}
.lx-tl b{font-size:12px;color:var(--mute);min-width:4.2em}
.lx-tl .jp{font-size:18px;line-height:1.9}
.lx-tl .en{grid-column:2;display:none;color:var(--mute);font-size:14px;line-height:1.4}
.lx-tr.showen .lx-tl .en{display:block}
.lx-tr.nofuri rt{visibility:hidden}
.lx-tl{cursor:pointer}.lx-tl .lx-tp{position:absolute;right:0;top:0;bottom:0;width:46px;border:0;background:none;color:var(--ai);font-size:15px;padding:0;cursor:pointer}
.lx-tl.on{border-color:var(--ai);background:var(--ai-soft)}
.lx-ex li{border:1px solid var(--line);border-radius:12px;padding:8px 12px}
.lx-ex .jp{font-size:20px;line-height:1.9}.lx-ex .e{color:var(--mute);font-size:15px}
.lx-end{text-align:center}
.lx-stars{font-size:46px;letter-spacing:6px;margin:6px 0;color:color-mix(in srgb,var(--mute) 55%,transparent)}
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

.lx-goal{border:1.5px solid var(--line);border-radius:18px;padding:14px 16px;margin:14px 0 4px}
.lx-goal h3{margin:0;font-size:19px}
.lx-goal .sub{color:var(--mute);font-size:14px;margin:2px 0 10px}
.lx-today{display:flex;align-items:center;gap:12px;margin:8px 0 12px}
.lx-today .lx-prog{height:14px}
.lx-today b{font-variant-numeric:tabular-nums;white-space:nowrap}
.lx-path{display:grid;gap:10px}
.lx-path .row{display:grid;grid-template-columns:7.5em 1fr auto;gap:10px;align-items:center;font-size:14px}
.lx-seg{display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--line)}
.lx-seg i{display:block;height:100%}
.lx-seg .a{background:var(--ok)}.lx-seg .c{background:color-mix(in srgb,var(--ok) 35%,var(--bg))}
.lx-key{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;color:var(--mute);margin-top:8px}
.lx-key span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--k)}
.lx-pace{margin:10px 0 0;font-size:15px}
.lx-form{display:grid;gap:14px;margin-top:6px}
.lx-form label{font-weight:700;font-size:15px}
.lx-seg-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.lx-seg-btns button{min-height:46px;padding:0 16px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);font-weight:700}
.lx-seg-btns button.on{border-color:var(--ai);background:var(--ai-soft);color:var(--ai)}
.lx-form input[type=date]{min-height:46px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;font:inherit;background:var(--bg);color:var(--ink);margin-top:6px}
.lx-cbtn.ref{border-color:var(--ai);background:var(--ai-soft)}
.lx-cbtn .badge{float:right;font-size:12px;font-weight:800;border-radius:999px;padding:2px 9px;background:var(--ai);color:#fff}
.lx-link{border:0;background:none;color:var(--ai);font-weight:700;padding:4px 0;min-height:36px}
.lx-sh .sent{font-size:clamp(24px,5vw,30px);line-height:1.9;margin:6px 0}
.lx-sh .sent.hide{filter:blur(9px);user-select:none}
.lx-mic{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:64px;border-radius:16px;border:0;background:var(--shu);color:light-dark(#fff,#1d0805);font-size:19px;font-weight:800;margin:10px 0 4px}
.lx-mic.on{animation:lxpulse 1.2s infinite}
@keyframes lxpulse{50%{box-shadow:0 0 0 10px color-mix(in srgb,var(--shu) 25%,transparent)}}
.lx-heard{color:var(--mute);min-height:1.5em;margin:4px 0}
.lx-sh .x{color:var(--shu);text-decoration:underline wavy;text-underline-offset:5px}
.lx-self{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.lx-self button{min-height:52px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);font-weight:700}
.lx-toggle{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--mute);margin:4px 0 0}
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
  const blankHTML = (q, inner, cls) => ruby(q).replace(/ data-r="[^"]*"/, "").replace("＿＿", `<span class="lx-blank ${cls || ""}">${inner || "&nbsp;"}</span>`);
  function starsTxt(n) { return "★".repeat(n) + "☆".repeat(3 - n); }
  function stars(n) { return Array.from({ length: 3 }, (_, i) => i < n ? `<i style="animation-delay:${i * .15}s">★</i>` : "★").join(""); }
  const streak = () => A.streak();
  let N4 = { kanji: [], words: [] }, DLG = [];
  const getJSON = (f, dflt) => fetch(f).then(r => r.ok ? r.json() : dflt).catch(() => dflt);
  function loadData() {
    if (LD) return Promise.resolve(LD);
    return Promise.all([getJSON("lessons.json", { items: [] }), getJSON("n4.json", null), getJSON("listening.json", null), getJSON("exam5.json", null), getJSON("exam4.json", null)])
      .then(([l, n4, li, ex, e4]) => {
        if (n4) N4 = n4;
        DLG = (li && li.items) || [];
        // The mock exam's conversations double as listening practice (answers in Japanese, the real test's format).
        if (ex && ex.dlg) DLG = DLG.concat(ex.dlg.map(d => ({ lv: "N5", t: d.k === "task" ? "Task" : "Key point", qj: d.qj, q: d.q, lines: d.lines, o: d.o, a: 0, why: d.why, x: [], jp: 1 })));
        // Added at the end, because finished conversations are remembered by position.
        if (e4 && e4.dlg) DLG = DLG.concat(e4.dlg.map(d => ({ lv: "N4", t: d.k === "task" ? "Task" : "Key point", qj: d.qj, q: d.q, lines: d.lines, o: d.o, a: 0, why: d.why, x: [], jp: 1 })));
        return (LD = l);
      });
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

  // ---- near-miss Japanese options: the wrong answers differ only in grammar, so vocabulary alone can't give it away ----
  const ENDL = {"ませんでした":"past negative (didn't)","ませんか":"an invitation (won't you…?)","ません":"negative (don't / won't)","ました":"past (did)","ましょう":"\"let's…\"","ます":"present or habit (do / will)","じゃありませんでした":"\"wasn't\"","じゃありません":"\"isn't\"","でした":"past (\"was\")","です":"\"is\""};
  const ENDS = Object.keys(ENDL).sort((a, b) => b.length - a.length);
  const ENDSW = {"ます":["ました","ません"],"ました":["ます","ませんでした"],"ません":["ます","ませんでした"],"ませんでした":["ました","ません"],"ましょう":["ませんか","ました"],"ませんか":["ましょう","ません"],"です":["でした","じゃありません"],"でした":["です","じゃありませんでした"],"じゃありません":["です","じゃありませんでした"],"じゃありませんでした":["でした","じゃありません"]};
  const PSW = [["に","で","で marks where an action happens or what it's done with. This sentence needs に: a time, a destination, or where something is."],
    ["で","に","に marks a time, a destination or where something exists. This sentence needs で: where the action happens, or the means."],
    ["へ","を","を marks the object of a verb. Here へ marks the direction you're heading."],
    ["を","に","に marks a time, place or person you do something to. The thing the verb acts on needs を."],
    ["から","まで","まで means \"until / as far as\". Here you need から, \"from\"."],
    ["まで","から","から means \"from\". Here you need まで, \"until / as far as\"."],
    ["と","も","も means \"also\". Here と means \"with\" or \"and\"."]];
  const GSW = [["たら、","ても、","ても means \"even if\"; たら means \"if / when\"."],["ても、","たら、","たら means \"if / when\"; ても means \"even if\"."],
    ["ために","ように","ように is \"so that (it becomes possible)\"; ために is a deliberate purpose."],["ように","ために","ために is a deliberate purpose; ように is \"so that (it becomes possible)\"."],
    ["て しまいました","て おきました","〜ておきました means \"did in advance\"; 〜てしまいました means \"finished / did by mistake\"."],
    ["て おきます","て しまいます","〜てしまいます means \"will finish completely\"; 〜ておきます means \"do in advance\"."],
    ["て あります","て います","〜ています here is just a state; 〜てあります says someone did it on purpose."],
    ["かも しれません","でしょう","でしょう is \"probably\"; かもしれません is only \"might\"."],["でしょう","かも しれません","かもしれません is only \"might\"; でしょう is \"probably\"."],
    ["まえに","あとで","あとで is \"after\"; まえに is \"before\"."],["あとで","まえに","まえに is \"before\"; あとで is \"after\"."],
    ["くれました","あげました","あげました is giving away from you; くれました is someone giving to you."],["あげました","くれました","くれました is someone giving to you; あげました is giving to someone else."],
    ["もらいました","あげました","あげました is giving; もらいました is receiving."],
    [/([るうくすつぬぶむぐただい])そうです/, "$1ようです", "ようです is \"it seems (from what I notice)\"; 〜そうです after a plain form means \"I heard that…\"."],
    ["と 思[おも]います","と 言[い]いました","言いました is \"said\"; 思います is \"think\"."],
    [/(^|[^た])だけ/, "$1しか", "しか needs a negative verb after it; だけ is \"only\" with a positive verb."]];
  // い-adjectives (and 〜たい) don't take でした / じゃありません: their tenses live in the adjective itself.
  const NA_I = /(きれい|嫌\[きら\]い|きらい|有名\[ゆうめい\]|ゆうめい|ていねい|しつれい|とけい|せんせい)$/;
  function adjSwaps(before, end) {
    const b = before.replace(/\s+$/, "");
    if (end !== "です") return null;
    if (/(^|[\sがはもの\]])いい$/.test(b)) return [[b.replace(/いい$/, "よかった") + "です", "「〜よかったです」 is past (\"was good\"); いい's past is よかった."], [b.replace(/いい$/, "よくない") + "です", "「〜よくないです」 is negative (\"isn't good\")."]];
    if (/くなかった$/.test(b)) return [[b.replace(/くなかった$/, "くない") + "です", "「〜くないです」 is present negative (\"isn't\"); the English needs the past, 〜くなかったです."], [b.replace(/くなかった$/, "かった") + "です", "「〜かったです」 is past positive (\"was\"); the English needs \"wasn't\"."]];
    if (/かった$/.test(b)) return [[b.replace(/かった$/, "い") + "です", "「〜いです」 is present (\"is\"); the English needs the past, 〜かったです."], [b.replace(/かった$/, "くなかった") + "です", "「〜くなかったです」 is past negative (\"wasn't\")."]];
    if (/くない$/.test(b)) return [[b.replace(/くない$/, "くなかった") + "です", "「〜くなかったです」 is past (\"wasn't\"); the English needs the present, 〜くないです."], [b.replace(/くない$/, "い") + "です", "「〜いです」 is positive; the English needs the negative 〜くないです."]];
    if (/い$/.test(b) && !NA_I.test(b)) return [[b.replace(/い$/, "かった") + "です", "「〜かったです」 is past (\"was\"); the English needs the present, 〜いです."], [b.replace(/い$/, "くない") + "です", "「〜くないです」 is negative (\"isn't\")."]];
    return null;
  }
  // Swaps that make a second correct sentence for these English meanings, so they must not be offered as wrong.
  const OKALSO = [/電車\[でんしゃ\]に/, /途中\[とちゅう\]で/, /持\[も\]つ\s?ように/];
  function jpVariants(jp, en) {
    const out = [], add = (s, why, cat) => { if (s && s !== jp && !out.some(o => o.s === s)) out.push({ s, why, cat }); };
    const m = jp.match(new RegExp("(" + ENDS.join("|") + ")((?:ね|よ|よね)?[。？！]?)$"));
    const shallWe = /^\s*shall we\b/i.test(en || "");
    if (m) {
      const adj = adjSwaps(jp.slice(0, m.index), m[1]);
      if (adj) adj.forEach(([s2, why]) => add(s2 + m[2], why, "end"));
      else if (!(m[1] === "です" && /(たい|ない|かった)\s*$/.test(jp.slice(0, m.index))))
        (ENDSW[m[1]] || []).forEach(w => { if (shallWe && /ましょう|ませんか/.test(w + m[1])) return; if (w === "ます" && /(いけ|なら|なり)$/.test(jp.slice(0, m.index))) return; add(jp.slice(0, m.index) + w + m[2], `「〜${w}」is ${ENDL[w]}, but the English needs「〜${m[1]}」, ${ENDL[m[1]]}.`, "end"); });
    }
    GSW.forEach(([a, b, why]) => {
      if (typeof a === "string") { if (jp.includes(a)) add(jp.replace(a, b), why, "gram"); }
      else if (a.test(jp)) add(jp.replace(a, b), why, "gram");
    });
    const toks = jp.split(" ");
    toks.forEach((t, i) => {
      if (i === toks.length - 1) return;
      for (const [a, b, why] of PSW) if (t.endsWith(a) && t.length > a.length) {
        const prev = t[t.length - a.length - 1];
        // "1か月に 2回" and "1週間に 3回" are just as right with で, so leave frequency phrases alone.
        if (/(か月|週間|日|年)\]?$/.test(t.slice(0, -a.length).replace(/\[[^\]]*\]$/, "")) && /回/.test(jp)) break;
        if (prev === "]" || /[ァ-ヶー0-9]/.test(prev)) { const tt = toks.slice(); tt[i] = t.slice(0, -a.length) + b; const v = tt.join(" "); if (!OKALSO.some(r => r.test(v) && !r.test(jp))) add(v, why, "part"); }
        break;
      }
    });
    // one of each kind first, then the rest
    const pickd = [];
    ["gram", "end", "part"].forEach(c => { const o = A.shuffle(out.filter(x => x.cat === c))[0]; if (o) pickd.push(o); });
    A.shuffle(out).forEach(o => { if (!pickd.includes(o)) pickd.push(o); });
    return pickd.slice(0, 3);
  }
  function qJP(p, e, listen) {
    const v = jpVariants(e[0], e[1]);
    if (v.length < 2) return null;
    const opts = A.shuffle([{ e, p }, ...v.map(x => ({ e: [x.s, null], p, why: x.why }))]);
    return { t: listen ? "listen" : "meaning", jp: true, p, e, opts, ans: opts.findIndex(o => o.e === e) };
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
    const e1 = ex[1] || ex[0], e2 = ex[2] || ex[0];
    const m = qJP(p, e1, true) || qMeaning(p, e1, l, true); if (m) out.push(m);
    if (both) { const m2 = qJP(p, e2, false) || qMeaning(p, e2, l, false); if (m2) out.push(m2); }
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
    if (q.t === "pick" || q.t === "dlg") c.opts = A.shuffle(q.opts.slice());
    return c;
  }

  // ---------- screens ----------
  function open() {
    R = null;
    $("#card").innerHTML = `<p class="hint">Loading lessons…</p>`;
    $("#side").innerHTML = "";
    const st = history.state || {};   // phone back out of a lesson's questions returns to that lesson
    loadData().then(() => { if (!ownPage()) return; if (st.r === "lessons" && st.sub) lesson(st.sub); else home(); });
  }

  function home() {
    R = null; A.focus(false);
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
    const fk = []; for (let a = 1; a + 4 <= now; a += 5) fk.push(a);
    $("#card").innerHTML = `<button class="back" data-go="learn">← Learn</button><div class="lx-hero"><div><h2>Lessons</h2><p>Learn each Minna no Nihongo lesson, then do its homework. Every answer gets explained.</p></div></div>
      ${goalHTML()}
      <p class="lx-sec" style="margin-top:14px">Your class</p><div class="lx-cont" style="margin-top:0">${cont}${refBtnHTML()}</div>
      ${fk.length ? `<p class="lx-sec">Review checkpoints 復習</p><div class="lx-seg-btns">${fk.slice(-6).map(a => `<button data-fk="${a}">L${a}–${a + 4}</button>`).join("")}</div><p class="lx-note" style="margin-top:6px">Like Minna's 復習 pages: 12 questions mixing five lessons, so older grammar doesn't fade.</p>` : ""}
      <p class="lx-sec">N4 track</p><div class="lx-cont" style="margin-top:0">${trackHTML()}</div>
      <p class="lx-sec">N5 · lessons 1 to 25</p><div class="lx-grid">${range(1, 25)}</div>
      <p class="lx-sec">N4 · lessons 26 to 50</p><div class="lx-grid">${range(26, 50)}</div>
      <p class="lx-note">A blue dot means the lesson has a full homework set. Your class is at lesson ${now}; change it in Settings → Grammar up to lesson.</p>`;
    $("#card").querySelectorAll("[data-l]").forEach(b => b.onclick = () => lesson(+b.dataset.l));
    const gb = $("#lx-goal-edit"); if (gb) gb.onclick = goalForm;
    const rb = $("#lx-ref"); if (rb) rb.onclick = startRefresher;
    $("#card").querySelectorAll("[data-tr]").forEach(b => b.onclick = () => TRACK[b.dataset.tr]());
    $("#card").querySelectorAll("[data-fk]").forEach(b => b.onclick = () => { const a = +b.dataset.fk; start(null, "fukushu", A.shuffle(mixGrammar(a, a + 4, 12))); });
  }

  function lesson(l) {
    R = null; A.sub(l); A.focus(false);
    const d = store()[l] || {}, ps = pts(l), hwN = hwSeq(l).length, lrN = learnSeq(l).filter(q => q.t !== "intro").length;
    $("#card").innerHTML = `<button class="lx-back" id="lx-home">← All lessons</button>
      <h2 style="font-size:28px;margin:4px 0 0">第${l}課 · Lesson ${l}</h2>
      ${d.s ? `<p class="lx-note" style="margin-top:2px">${starsTxt(d.s)} best homework score ${d.b}%</p>` : ""}
      <ul class="lx-pts">${ps.map(p => `<li><b>${ruby(p.t)}</b><span>${esc(p.m)}</span></li>`).join("")}</ul>
      <div class="lx-acts">
        <button class="lx-act" data-step="learn"><b>${d.lr ? "Learn it again" : "Learn it"}</b><span>Each grammar point explained, then ${lrN} quick questions with feedback</span></button>
        <button class="lx-act alt" data-step="hw"><b>Homework</b><span>${hwN} questions${hasHW(l) ? ", written for this lesson" : ""} · scored with stars</span></button>
        <button class="lx-act alt" data-step="sh"><b>Shadowing</b><span>Hear a sentence from this lesson, say it back, and see what you got right</span></button>
      </div>`;
    $("#lx-home").onclick = () => A.up(home);
    // Not data-go: that belongs to the menu, which would open its own page on top of the lesson.
    $("#card").querySelectorAll("[data-step]").forEach(b => b.onclick = () => b.dataset.step === "sh" ? shadow(l) : start(l, b.dataset.step));
    window.scrollTo({ top: 0 });
  }

  function start(l, kind, qs) {
    qs = qs || (kind === "learn" ? learnSeq(l) : hwSeq(l));
    if (!qs.length) { A.toast("No questions for this lesson yet."); return; }
    R = { l, kind, qs, i: 0, scored: 0, right: 0, cats: {}, combo: 0, best: 0, xp: 0, miss: [], missedPts: new Set(), total: qs.filter(q => q.t !== "intro").length };
    A.focus(true); render();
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
    else if (q.t === "pick") body = pickHTML(q);
    else if (q.t === "dlg") body = dlgHTML(q);
    else body = meaningHTML(q);
    $("#card").innerHTML = header() + body;
    $("#lx-quit").onclick = quit;
    if (q.t === "intro") wireIntro(q);
    else if (q.t === "choice") wireChoice(q);
    else if (q.t === "build") wireBuild(q);
    else if (q.t === "pick") wirePick(q);
    else if (q.t === "dlg") wireDlg(q);
    else wireMeaning(q);
    if (q.t === "listen" && q.pick === undefined && A.S.set.autoplay) setTimeout(() => A.speak(q.e[0]), 250);
    // Conversations never start by themselves: there has to be time to read the question first.
  }

  const ownPage = () => A.route === "lessons";
  function quit() {
    if (R && R.i > 0 && R.xp) { saveXP(R.xp); R.xp = 0; A.save(["meta"]); }
    const l = R && R.l; R = null;
    if (!ownPage()) { A.focus(false); return A.back(); }
    if (l) lesson(l); else home();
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
    const prompt = q.jp ? (listen
      ? `<p class="lx-ask">Listen carefully: which sentence did you hear?</p><button class="lx-play lx-big" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>${answered ? `<p class="lx-note">“${esc(q.e[1])}”</p>` : ""}`
      : `<p class="lx-ask">Which is the Japanese for:</p><p class="lx-q">“${esc(q.e[1])}”</p>${answered ? `<button class="lx-play" id="lx-say">▶ Play</button>` : ""}`)
      : listen
      ? `<p class="lx-ask">Listen, then choose what it means.</p><button class="lx-play lx-big" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>${answered ? `<p class="lx-q" lang="ja">${ruby(q.e[0])}</p>` : ""}`
      : `<p class="lx-ask">What does this mean?</p><p class="lx-q" lang="ja">${ruby(q.e[0])}</p><button class="lx-play" id="lx-say">▶ Play</button>`;
    return `<span class="lx-kind">${q.retry ? "Try again" : listen ? "Listening" : q.jp ? "Grammar check" : "Meaning"} · ${ruby(q.p.t)}</span>${prompt}
      <div class="lx-opts" style="margin-top:8px">${q.opts.map((o, i) => {
        const cls = answered ? (i === q.ans ? "is" : i === q.pick ? "no" : "") : "";
        return q.jp ? `<button class="lx-opt ${cls}" data-o="${i}" ${answered ? "disabled" : ""}><span class="k">${i + 1}</span><span lang="ja">${ruby(o.e[0])}</span></button>`
          : `<button class="lx-opt en ${cls}" data-o="${i}" ${answered ? "disabled" : ""}><span class="k">${i + 1}</span><span>${esc(o.e[1])}</span></button>`;
      }).join("")}</div>${answered ? feedbackMeaning(q, ok) : ""}`;
  }
  function feedbackMeaning(q, ok) {
    const p = q.p, listen = q.t === "listen";
    const uses = `It uses ${esc(JP.plain(p.t))} (${esc(p.m)}): ${esc(p.f)}.`;
    if (ok) return `<div class="lx-fb ok"><h3>正解！ Correct</h3><p>「${ruby(q.e[0])}」means “${esc(q.e[1])}”. ${uses}</p></div>${nextBtn()}`;
    const w = q.opts[q.pick];
    if (q.jp) return `<div class="lx-fb no"><h3>Not quite</h3>
      <span class="lab">Why that answer is wrong</span><p>「${ruby(w.e[0])}」: ${esc(w.why || "the grammar doesn't match the meaning.")}</p>
      <span class="lab">The right answer</span><p>「${ruby(q.e[0])}」: “${esc(q.e[1])}” ${uses}</p>
      <p class="lx-note">This one comes back at the end of the lesson.</p></div>${nextBtn()}`;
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
  // What went wrong, for the mistake log: a particle or verb form if that's the only difference, otherwise the grammar point.
  function slip(q) {
    const txt = o => { const d = document.createElement("div"); d.innerHTML = String(o && o.h || ""); d.querySelectorAll("rt").forEach(r => r.remove()); return d.textContent; };
    const a = txt((q.opts || [])[q.pick]), b = txt((q.opts || []).find(o => o.ok)); if (q.t === "dlg" || !q.p) return;
    MINE.log([(a && b && MINE.pairTag(a, b)) || "l:" + q.p.id], { key: "g:" + q.p.id, said: /[ぁ-ん一-鿿]/.test(a) ? a : "" });
  }
  function answer(q, ok) {
    if (window.MINE && !q.retry) try { if (q.t === "dlg") MINE.heard(q.di, q.plays || 0, q.peek, ok); else if (!ok) slip(q); } catch (e) {}
    sfx(ok);
    const first = !q.retry;
    if (first) {
      R.scored++; A.logReview(q.log || "g", ok);
      const c = q.cat || "Grammar"; R.cats[c] = R.cats[c] || [0, 0]; R.cats[c][1]++; if (ok) R.cats[c][0]++;
      if (q.n4) n4Mark(q.n4, ok);
      if (q.t === "dlg") { const m = A.S.n4 = A.S.n4 || {}; m.dl = m.dl || {}; m.dl[q.di] = ok ? 1 : 0; const S = A.S, d = A.rollDay(); S.log = S.log || {}; const e = S.log[d] = S.log[d] || {}; e.dl = (e.dl || 0) + 1; const lc = e.lc = e.lc || [0, 0]; lc[1]++; if (ok) lc[0]++; }
    }
    if (ok) {
      R.combo++; R.best = Math.max(R.best, R.combo);
      const gain = first ? 10 + (R.combo >= 3 ? 5 : 0) : 5;
      R.xp += gain; if (first) R.right++;
      floatXP(gain);
    } else {
      R.combo = 0;
      if (q.p) R.missedPts.add(q.p.id);
      if (first) R.miss.push(q);
      if ((q.retry || 0) < 2) R.qs.push(copyQ(q));
    }
    render();
    const c = $("#lx-combo"); if (c && ok && R.combo >= 2) c.classList.add("pop");
    if (A.S.set.autoplay && q.t !== "listen" && q.t !== "dlg" && !(q.t === "pick" && !q.say)) {
      const text = q.t === "choice" ? sayable(fill(q.it)) : q.t === "pick" ? q.say : q.e[0];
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
    A.focus(false);
    const S = A.S, l = R.l, d = l ? (store()[l] = store()[l] || {}) : {};
    const pct = R.scored ? Math.round(100 * R.right / R.scored) : 100;
    const earned = R.kind === "learn" ? (pct >= 90 ? 2 : 1) : pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    const bonus = R.kind === "hw" && pct === 100 ? 30 : 20;
    R.xp += bonus; saveXP(R.xp);
    d.n = (d.n || 0) + 1; d.d = A.rollDay();
    if (R.kind === "learn") d.lr = 1;
    if (R.kind === "hw") { d.b = Math.max(d.b || 0, pct); d.s = Math.max(d.s || 0, earned); d.lr = 1; }
    if (R.kind === "mock4") { const m = S.n4 = S.n4 || {}; m.mock = (m.mock || []).concat([{ d: A.rollDay(), p: pct, c: R.cats }]).slice(-20); }
    if (R.kind === "refresh") S.ref = { d: A.rollDay(), b: pct, n: ((S.ref && S.ref.n) || 0) + 1 };
    if (A.planEvent) { A.planEvent({ type: "lesson", l: R.l, kind: R.kind }); if (R.kind === "dlg") A.planEvent({ type: "listen" }); }
    // Grammar points you missed come back in the Grammar reviews today.
    const t = A.rollDay();
    R.missedPts.forEach(id => { const k = "g:" + id, c = S.srs.g[k]; if (c) c.d = Math.min(c.d, t); else S.srs.g[k] = JP.grade(null, "again", t); });
    A.save(["g", "meta"]); A.renderStats();
    const shownStars = R.kind === "hw" ? earned : 0;
    const msg = pct >= 90 ? "すごい！ Brilliant work." : pct >= 70 ? "よくできました！ Well done." : "がんばりましたね！ Good effort. The misses below are worth a second look.";
    const missHTML = R.miss.length ? `<p class="lx-sec" style="text-align:left">Worth another look</p><ul class="lx-miss">${R.miss.map(q => {
      if (q.t === "choice") return `<li><div class="jp" lang="ja">${ruby(sayable(fill(q.it)))}</div><div class="why">${esc(q.it.ok)}</div></li>`;
      if (q.t === "pick") return `<li><div class="jp" lang="ja">${q.recap}</div><div class="why">${esc(q.recapEn)}</div></li>`;
      if (q.t === "dlg") return `<li><div class="jp">${esc(q.d.t)}: ${q.d.jp ? ruby(q.d.o[q.d.a]) : esc(q.d.o[q.d.a])}</div><div class="why">${esc(q.d.why)}</div></li>`;
      return `<li><div class="jp" lang="ja">${ruby(q.e[0])}</div><div class="why">${esc(q.e[1])} · ${esc(JP.plain(q.p.t))}</div></li>`;
    }).join("")}</ul>` : "";
    const nextL = Math.min(50, (l || 0) + 1);
    $("#card").innerHTML = `<div class="lx-end">
      ${shownStars ? `<div class="lx-stars" aria-label="${shownStars} stars">${stars(shownStars)}</div>` : `<div class="lx-stars" style="color:var(--ok)">✓</div>`}
      <h2 style="margin:4px 0">${R.kind === "learn" ? `Lesson ${l} learnt` : R.kind === "refresh" ? "Refresher done" : R.kind === "n4w" ? "N4 words done" : R.kind === "n4k" ? "N4 kanji done" : R.kind === "dlg" ? "Listening done" : R.kind === "mock4" ? "N4 practice test done" : R.kind === "redo" ? "Mistakes redone" : R.kind === "fukushu" ? "Review checkpoint done" : `Lesson ${l} homework done`}</h2><p>${msg}</p>
      <div class="lx-tiles"><div><b>${pct}%</b><span>right first time</span></div><div><b>+${R.xp}</b><span>XP</span></div><div><b>${R.best}</b><span>best streak</span></div></div>
      ${R.kind === "mock4" ? `<div class="lx-tiles">${Object.entries(R.cats).map(([c, v]) => `<div><b>${Math.round(100 * v[0] / v[1])}%</b><span>${esc(c)} (${v[0]}/${v[1]})</span></div>`).join("")}</div><p class="lx-note">The real N4 asks you to pass each section as well as the total, so the weakest section is the one to work on.</p>` : ""}
      ${missHTML}
      ${R.missedPts.size ? `<p class="lx-note">The grammar points you missed have been added to today's Grammar reviews.</p>` : ""}
      <div class="lx-row">
        ${R.kind === "learn" ? `<button class="pri" data-x="hw">Do the homework</button>` : R.miss.length ? `<button class="pri" data-x="redo">Redo the ${R.miss.length} I missed</button>` : l ? `<button class="pri" data-x="next">Lesson ${nextL}</button>` : ""}
        ${R.kind === "hw" ? `<button data-x="again">New homework set</button>` : ""}
        ${TRACK[R.kind] ? `<button data-x="track">Another round</button>` : ""}
        <button data-x="home">${ownPage() ? "All lessons" : "Done"}</button></div></div>`;
    const miss = R.miss, kindNow = R.kind;
    $("#card").querySelectorAll("[data-x]").forEach(b => b.onclick = () => {
      const x = b.dataset.x;
      if (x === "track") TRACK[kindNow]();
      else if (x === "hw" || x === "again") start(l, "hw");
      else if (x === "redo") start(l, "redo", miss.map(q => Object.assign(copyQ(q), { retry: 0 })));
      else if (x === "next") lesson(nextL);
      else if (!ownPage()) A.back();
      else home();
      window.scrollTo({ top: 0 });
    });
    window.scrollTo({ top: 0 });
  }

  // ---------- goal and N5/N4 path ----------
  const MS = 864e5;
  const dayOf = iso => { const [y, m, d] = iso.split("-").map(Number); return JP.dayNum(new Date(y, m - 1, d)); };
  const fmtDay = n => new Date(n * MS).toLocaleDateString(undefined, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const fmtShort = n => new Date(n * MS).toLocaleDateString(undefined, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  function todayCount() { const e = (A.S.log || {})[A.rollDay()]; return A.dayTotal(e) + ((e && e.sh) || 0); }
  function lessonDone(l) { const d = store()[l]; return !!(d && (d.lr || d.s)); }
  function pathRows() {
    const now = classLesson(), N5 = A.N5 || {}, kn = A.knownNow ? A.knownNow() : { w: 0, k: 0 };
    const seg = (a, b) => { let app = 0, cls = 0; for (let l = a; l <= b; l++) { if (lessonDone(l)) app++; else if (l <= now) cls++; } return { app, cls, n: b - a + 1 }; };
    return { n5: seg(1, 25), n4: seg(26, 50), w: [kn.w || 0, (N5.words || []).length], k: [kn.k || 0, (N5.kanji || []).length] };
  }
  function bar(app, cls, n) { return `<div class="lx-seg"><i class="a" style="width:${100 * app / n}%"></i><i class="c" style="width:${100 * cls / n}%"></i></div>`; }
  function goalHTML() {
    const g = A.S.goal;
    if (!g) return `<div class="lx-goal"><h3>Set your goal</h3><p class="sub">Pick N5 or N4, your test date and how much to do each day. The app then shows how you're tracking.</p><button class="lx-go next" id="lx-goal-edit">Set my goal</button></div>`;
    const t = A.rollDay(), left = g.date ? dayOf(g.date) - t : null, done = todayCount(), pr = pathRows();
    const target = g.lv === "N4" ? 50 : 25;
    let practised = 0; for (let l = 1; l <= target; l++) if (lessonDone(l)) practised++;
    const now = classLesson(), ahead = Math.max(0, target - now), weeks = left > 0 ? left / 7 : null;
    let pace;
    if (left !== null && left < 0) pace = "Your test date has passed. Set a new one to keep tracking.";
    else if (ahead > 0) {
      const per = weeks ? ahead / weeks : null;
      pace = `Lessons ${now + 1} to ${target} are still ahead.` + (per ? ` To finish them by your test, that's about ${per >= 0.95 ? (Math.round(per * 10) / 10) + " lesson" + (per >= 1.05 ? "s" : "") + " a week" : "one lesson every " + Math.round(1 / per) + " weeks"}.` : "");
    } else pace = `You've covered every lesson up to ${target} in class.`;
    pace += ` ${practised} of ${target} practised in the app so far.`;
    return `<div class="lx-goal"><div style="display:flex;justify-content:space-between;gap:10px;align-items:start">
        <div><h3>${g.lv}${g.date ? ` · ${left >= 0 ? left + " days to go" : "test date passed"}` : ""}</h3><p class="sub">${g.date ? "Test on " + fmtDay(dayOf(g.date)) : "No test date yet"}</p></div>
        <button class="lx-link" id="lx-goal-edit">Change</button></div>
      <div class="lx-today"><div class="lx-prog" role="progressbar" aria-label="Today's answers" aria-valuemin="0" aria-valuemax="${g.daily}" aria-valuenow="${done}"><i style="width:${Math.min(100, 100 * done / g.daily)}%"></i></div><b>${done >= g.daily ? "✓ " : ""}${Math.min(done, 999)} / ${g.daily} today</b></div>
      <div class="lx-path">
        <div class="row"><span>N5 lessons 1–25</span>${bar(pr.n5.app, pr.n5.cls, 25)}<b>${pr.n5.app}/25</b></div>
        <div class="row"><span>N4 lessons 26–50</span>${bar(pr.n4.app, pr.n4.cls, 25)}<b>${pr.n4.app}/25</b></div>
        <div class="row"><span>N5 words</span>${bar(pr.w[0], 0, pr.w[1] || 1)}<b>${pr.w[0]}/${pr.w[1]}</b></div>
        <div class="row"><span>N5 kanji</span>${bar(pr.k[0], 0, pr.k[1] || 1)}<b>${pr.k[0]}/${pr.k[1]}</b></div>
      </div>
      <div class="lx-key"><span style="--k:var(--ok)">Practised in the app</span><span style="--k:color-mix(in srgb,var(--ok) 35%,var(--bg))">Covered in class</span></div>
      <p class="lx-pace">${esc(pace)}</p>
      <p class="lx-note" style="margin-top:4px">Today counts every answer in the app: lessons, reviews, quizzes and shadowing. Words and kanji count once you know them well (a week or more between reviews).</p></div>`;
  }
  function goalForm() {
    R = null;
    const g = A.S.goal || { lv: "N5", daily: 30, date: "" };
    let lv = g.lv, daily = g.daily;
    A.focus(false);
    $("#card").innerHTML = `<button class="lx-back" id="lx-home">← Lessons</button><h2 style="font-size:26px;margin:4px 0">Your goal</h2>
      <div class="lx-form">
        <div><label>Which level are you aiming for?</label><div class="lx-seg-btns" id="lx-lv">${["N5", "N4"].map(x => `<button data-v="${x}" class="${x === lv ? "on" : ""}">${x}</button>`).join("")}</div></div>
        <div><label for="lx-date">Test date</label><br><input type="date" id="lx-date" value="${esc(g.date || "")}">
          <p class="lx-note">JLPT is usually held on the first Sunday of July and December. Check the date for your test centre.</p></div>
        <div><label>Answers a day</label><div class="lx-seg-btns" id="lx-daily">${[20, 30, 50, 80].map(x => `<button data-v="${x}" class="${x === daily ? "on" : ""}">${x}</button>`).join("")}</div>
          <p class="lx-note">A lesson's homework is about 20 answers. A full review day is usually 40 or more.</p></div>
        <button class="lx-go next" id="lx-save">Save goal</button>
        ${A.S.goal ? `<button class="lx-link" id="lx-clear">Remove my goal</button>` : ""}
      </div>`;
    const pick = (id, f) => $("#" + id).querySelectorAll("button").forEach(b => b.onclick = () => { f(b.dataset.v); $("#" + id).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); });
    pick("lx-lv", v => lv = v); pick("lx-daily", v => daily = +v);
    $("#lx-home").onclick = home;
    $("#lx-save").onclick = () => { A.S.goal = { lv, daily, date: $("#lx-date").value || "" }; A.save(["meta"]); A.toast("Goal saved."); home(); };
    const c = $("#lx-clear"); if (c) c.onclick = () => { A.S.goal = null; A.save(["meta"]); home(); };
  }

  // ---------- weekly refresher on older grammar ----------
  function refBtnHTML() {
    const r = A.S.ref, t = A.rollDay(), due = !r || t - r.d >= 7, max = classLesson() - 2;
    if (max < 2) return "";
    const what = due ? `15 questions from lessons 1 to ${max}, picking the grammar you've missed most` : `Done ${t === r.d ? "today" : fmtShort(r.d)} (${r.b}%). The next one is ready ${fmtShort(r.d + 7)}, but you can do it again now.`;
    return `<button class="lx-cbtn ref" id="lx-ref"><b>Weekly refresher ${due ? '<span class="badge">Ready</span>' : ""}</b><span>${esc(what)}</span></button>`;
  }
  function refPoints() {
    const S = A.S, max = classLesson() - 2, t = A.rollDay();
    return A.G.filter(p => p.l <= max).map(p => {
      const c = S.srs.g["g:" + p.id];
      let w = Math.random() * 1.5;
      if (!c) w += 1; else { w += (c.l || 0) * 2 + (c.miss ? 3 : 0) + (c.d <= t ? 1 : 0) + (c.i < 7 ? 1 : 0); }
      return { p, w };
    }).sort((a, b) => b.w - a.w).slice(0, 8).map(x => x.p);
  }
  function startRefresher() {
    const out = [];
    refPoints().forEach(p => {
      const au = A.shuffle(items(p.id)).slice(0, 1).map(it => qChoice(it, p));
      const auto = autoFor(p, p.l, true);
      out.push(...au, ...A.shuffle(auto).slice(0, au.length ? 1 : 2));
    });
    start(null, "refresh", A.shuffle(out).slice(0, 15));
  }

  // ---------- shadowing ----------
  let SH = null, micHooked = false;
  function shadowLines(l) {
    const seen = new Set(), out = [];
    pts(l).forEach(p => {
      p.ex.forEach(e => { const k = JP.plain(e[0]); if (!seen.has(k)) { seen.add(k); out.push({ jp: e[0], en: e[1], p }); } });
      items(p.id).forEach(it => { const jp = sayable(fill(it)); const k = JP.plain(jp); if (!seen.has(k) && jp.length < 40) { seen.add(k); out.push({ jp, en: it.en.replace(/^'|'$/g, ""), p }); } });
    });
    return A.shuffle(out).slice(0, 8);
  }
  function hookMic() {
    const d = A.dict; if (!d || micHooked) return;
    micHooked = true;
    d.onPartial(({ text }) => { if (SH && SH.listening) { const h = $("#lx-heard"); if (h) h.textContent = text ? "Hearing: " + text : ""; } });
    d.onFinal(({ text }) => { if (SH && SH.listening) { SH.said = (SH.said + text).trim(); d.stop().catch(() => {}); } });
    d.onState(({ state }) => {
      if (!SH) return;
      const m = $("#lx-mic"); if (m) m.classList.toggle("on", state !== "idle");
      if (state === "idle" && SH.listening) { SH.listening = false; gradeShadow(); }
    });
  }
  function shadow(l) {
    const lines = shadowLines(l);
    if (!lines.length) return A.toast("No sentences for this lesson yet.");
    R = null; hookMic();
    SH = { l, lines, i: 0, hide: !!A.S.set.shHide, scores: [], xp: 0, said: "", listening: false, res: null };
    A.focus(true); shRender(true);
  }
  function shRender(play) {
    const L = SH.lines[SH.i];
    if (!L) return shFinish();
    const r = SH.res, canMic = !!A.dict;
    let sent = ruby(L.jp);
    if (r && r.units) sent = r.units.map((u, i) => { const h = u.r ? `<ruby>${esc(u.t)}<rt>${esc(u.r)}</rt></ruby>` : esc(u.t); return r.marks[i] === "miss" ? `<span class="x">${h}</span>` : h; }).join("");
    const pct = r && r.score !== undefined && r.heard ? Math.round(100 * r.score) : null;
    const verdict = r ? (r.self ? r.self : pct >= 95 ? "ok" : pct >= 75 ? "close" : "miss") : null;
    const fb = !r ? "" : verdict === "ok" ? `<div class="lx-fb ok"><h3>正解！ ${pct !== null ? pct + "% · " : ""}Spot on</h3>${r.heard ? `<p>You said: <b lang="ja">${esc(r.heard)}</b></p>` : ""}<p>Great rhythm. Try the next one without looking at the text.</p></div>`
      : verdict === "close" ? `<div class="lx-fb ok" style="border-color:#e0a100"><h3 style="color:#b07d00">おしい！ ${pct !== null ? pct + "% · " : ""}Close</h3>${r.heard ? `<p>You said: <b lang="ja">${esc(r.heard)}</b></p>` : ""}<p>${pct !== null ? "The underlined parts didn't come through. " : ""}Listen once more on Slow, then try again.</p></div>`
      : `<div class="lx-fb no"><h3>${pct !== null ? pct + "% · " : ""}Let's try that again</h3>${r.heard ? `<p>You said: <b lang="ja">${esc(r.heard)}</b></p>` : `<p>I didn't catch anything that time.</p>`}<p>${pct !== null && r.heard ? "The underlined parts were missing or different. " : ""}Play it on Slow and copy the sounds in chunks, pausing where the commas are.</p></div>`;
    $("#card").innerHTML = `<div class="lx-sh"><div class="lx-bar"><button class="lx-x" id="lx-quit" aria-label="Stop shadowing">✕</button>
        <div class="lx-prog"><i style="width:${Math.round(100 * SH.i / SH.lines.length)}%"></i></div><span class="lx-combo">${SH.i + 1}/${SH.lines.length}</span></div>
      <span class="lx-kind">Shadowing · ${ruby(L.p.t)}</span>
      <p class="lx-ask">Listen, then say it back.</p>
      <p class="sent ${SH.hide && !r ? "hide" : ""}" lang="ja" id="lx-sent">${sent}</p><p class="lx-en">${esc(L.en)}</p>
      <button class="lx-play" id="lx-say">▶ Play</button><button class="lx-play" id="lx-slow">Slow</button>
      <label class="lx-toggle"><input type="checkbox" id="lx-hide" ${SH.hide ? "checked" : ""}> Hide the Japanese until I've spoken</label>
      ${canMic ? `<button class="lx-mic" id="lx-mic">🎤 ${r ? "Try again" : "Tap and say it"}</button><p class="lx-heard" id="lx-heard"></p>`
        : `<p class="lx-note">Say it out loud, then tap how it went.</p><div class="lx-self"><button data-s="ok">Nailed it</button><button data-s="close">Close</button><button data-s="miss">Missed it</button></div>`}
      ${fb}
      ${r ? `<button class="lx-go next" id="lx-next">${SH.i + 1 < SH.lines.length ? "Next sentence →" : "Finish"}</button>` : ""}</div>`;
    $("#lx-quit").onclick = () => { shStop(); if (SH.xp) { saveXP(SH.xp); A.save(["meta"]); } const l = SH.l; SH = null; if (ownPage()) lesson(l); else { A.focus(false); A.back(); } };
    $("#lx-say").onclick = () => A.speak(L.jp); $("#lx-slow").onclick = () => A.speak(L.jp, true);
    $("#lx-hide").onchange = e => { SH.hide = A.S.set.shHide = e.target.checked; A.save(["meta"]); $("#lx-sent").classList.toggle("hide", SH.hide && !SH.res); };
    const mic = $("#lx-mic"); if (mic) mic.onclick = shMic;
    $("#card").querySelectorAll("[data-s]").forEach(b => b.onclick = () => { SH.res = { self: b.dataset.s }; shScore(b.dataset.s === "ok" ? 1 : b.dataset.s === "close" ? .8 : .4); });
    const nx = $("#lx-next"); if (nx) nx.onclick = () => { SH.i++; SH.res = null; shRender(true); window.scrollTo({ top: 0 }); };
    if (play && (A.S.set.autoplay !== false)) setTimeout(() => A.speak(L.jp), 250);
  }
  function shStop() { const d = A.dict; if (d && d.active()) d.stop().catch(() => {}); if (SH) SH.listening = false; }
  function shMic() {
    const d = A.dict; if (!d) return;
    if (d.active()) { d.stop().catch(() => {}); return; }
    SH.said = ""; SH.listening = true;
    const h = $("#lx-heard"); if (h) h.textContent = "Listening…";
    d.start({ language: "ja" }).catch(e => {
      SH.listening = false;
      const code = e && e.code, h2 = $("#lx-heard");
      if (h2) h2.textContent = code === "not_granted" ? "Microphone access is off for this app. Turn it on in your phone's settings, or tap how it went below." : "The microphone didn't start. Tap to try again.";
    });
  }
  function gradeShadow() {
    const L = SH.lines[SH.i];
    const r = JP.check(SH.said, L.jp);
    SH.res = r; r.heard = SH.said;
    shScore(SH.said ? r.score : 0);
  }
  function shScore(score) {
    const first = SH.scores[SH.i] === undefined;
    SH.scores[SH.i] = Math.max(SH.scores[SH.i] || 0, score);
    const ok = score >= .75;
    sfx(ok);
    if (ok && first) { SH.xp += 10; floatXP(10); } else if (ok) { SH.xp += 5; floatXP(5); }
    if (first) { const S = A.S, d = A.rollDay(); S.log = S.log || {}; const e = S.log[d] = S.log[d] || {}; e.sh = (e.sh || 0) + 1; }
    shRender(false);
    if (A.S.set.autoplay !== false && score < .95) setTimeout(() => A.speak(SH.lines[SH.i].jp), 400);
  }
  function shFinish() {
    const n = SH.scores.length, avg = n ? Math.round(100 * SH.scores.reduce((a, b) => a + b, 0) / n) : 0, good = SH.scores.filter(x => x >= .75).length;
    SH.xp += 15; saveXP(SH.xp); A.save(["meta"]); A.renderStats();
    const l = SH.l, xp = SH.xp; SH = null; A.focus(false);
    const sd = store()[l] = store()[l] || {}; sd.n = (sd.n || 0); sd.d = A.rollDay(); A.save(["meta"]);
    if (A.planEvent) A.planEvent({ type: "lesson", l, kind: "sh" });
    try { localStorage.setItem("jp-sh-" + l, String(A.rollDay())); } catch (e) {}
    $("#card").innerHTML = `<div class="lx-end"><div class="lx-stars" style="color:var(--ok)">🎤</div><h2 style="margin:4px 0">Shadowing done</h2>
      <p>${avg >= 90 ? "すごい！ You sound great." : avg >= 75 ? "よくできました！ Nearly all of it came through." : "がんばりましたね！ Every round makes the next one easier."}</p>
      <div class="lx-tiles"><div><b>${avg}%</b><span>average match</span></div><div><b>${good}/${n}</b><span>clear</span></div><div><b>+${xp}</b><span>XP</span></div></div>
      <div class="lx-row"><button class="pri" data-x="again">Another round</button><button data-x="lesson">Lesson ${l}</button><button data-x="home">All lessons</button></div></div>`;
    $("#card").querySelectorAll("[data-x]").forEach(b => b.onclick = () => b.dataset.x === "again" ? shadow(l) : b.dataset.x === "lesson" ? lesson(l) : home());
  }

  // ---------- N4 track: words, kanji, listening dialogues, practice test ----------
  const n4s = () => { const m = A.S.n4 = A.S.n4 || {}; m.w = m.w || {}; m.k = m.k || {}; return m; };
  function n4Mark(ref, ok) { const m = n4s()[ref[0]], c = m[ref[1]] = m[ref[1]] || { s: 0, n: 0 }; c.n++; c.s = ok ? c.s + 1 : 0; c.d = A.rollDay(); }
  const n4Known = kind => Object.values(n4s()[kind]).filter(c => c.s >= 2).length;
  function n4Pick(kind, n) {
    const list = N4[kind === "w" ? "words" : "kanji"], m = n4s()[kind];
    return list.map((x, i) => { const c = m[i]; return { i, w: !c ? 2 + Math.random() : c.s >= 2 ? Math.random() * .5 : 3 - Math.min(c.s, 2) + Math.random() }; })
      .sort((a, b) => b.w - a.w).slice(0, n).map(x => x.i);
  }
  const others = (arr, i, f, n) => { const seen = new Set([f(arr[i])]); return A.shuffle(arr.map((_, j) => j).filter(j => j !== i)).filter(j => { const v = f(arr[j]); if (seen.has(v)) return false; seen.add(v); return true; }).slice(0, n); };
  function qWord(i, dir) {
    const W = N4.words, w = W[i], o = others(W, i, x => x[1], 3);
    const jp = x => `<span lang="ja">${ruby(x[0])}</span>`;
    if (dir === "en") return { t: "pick", cat: "Words", log: "w", n4: ["w", i], kind: "N4 word · meaning", ask: "What does this mean?", prompt: jp(w), say: w[0],
      opts: A.shuffle([{ h: esc(w[1]), ok: 1 }, ...o.map(j => ({ h: esc(W[j][1]), j }))]).map(x => Object.assign(x, { en: 1 })),
      okText: `「${ruby(w[0])}」 means “${esc(w[1])}”.`, wrong: x => `“${esc(x.h)}” is 「${ruby(W[x.j][0])}」.`, recap: ruby(w[0]), recapEn: w[1] };
    return { t: "pick", cat: "Words", log: "w", n4: ["w", i], kind: "N4 word · say it in Japanese", ask: "Which word means this?", prompt: `<span>“${esc(w[1])}”</span>`, say: w[0],
      opts: A.shuffle([{ h: jp(w), ok: 1 }, ...o.map(j => ({ h: jp(W[j]), j }))]),
      okText: `「${ruby(w[0])}」 means “${esc(w[1])}”.`, wrong: x => `That word means “${esc(W[x.j][1])}”.`, recap: ruby(w[0]), recapEn: w[1] };
  }
  function qKanji(i, dir) {
    const K = N4.kanji, k = K[i], ex = k[3][Math.floor(Math.random() * k[3].length)];
    if (dir === "read") {
      // read an example word written without furigana
      const pool = K.flatMap((x, ki) => x[3].map(e => ({ e, ki }))).filter(x => JP.kana(x.e[0]) !== JP.kana(ex[0]));
      const wrongs = []; const seen = new Set([JP.kana(ex[0])]);
      A.shuffle(pool).forEach(x => { const r = JP.kana(x.e[0]); if (wrongs.length < 3 && !seen.has(r) && Math.abs(r.length - JP.kana(ex[0]).length) <= 2) { seen.add(r); wrongs.push(x); } });
      return { t: "pick", cat: "Kanji", log: "k", n4: ["k", i], kind: `N4 kanji ${k[0]} · reading`, ask: "How do you read this word?", prompt: `<span lang="ja" style="font-size:1.3em">${esc(JP.plain(ex[0]))}</span>`, say: ex[0],
        opts: A.shuffle([{ h: esc(JP.kana(ex[0])), ok: 1 }, ...wrongs.map(x => ({ h: esc(JP.kana(x.e[0])), x }))]).map(o => Object.assign(o, { ja: 1 })),
        okText: `「${ruby(ex[0])}」 means “${esc(ex[1])}”. ${esc(k[0])} means “${esc(k[1])}” (readings: ${esc(k[2])}).`,
        wrong: o => `${esc(o.h)} is the reading of 「${esc(JP.plain(o.x.e[0]))}」 (“${esc(o.x.e[1])}”).`, recap: ruby(ex[0]), recapEn: `${ex[1]} · ${k[0]} = ${k[1]}` };
    }
    const o = others(K, i, x => x[1], 3);
    return { t: "pick", cat: "Kanji", log: "k", n4: ["k", i], kind: "N4 kanji · meaning", ask: "What does this kanji mean?", prompt: `<span lang="ja" style="font-size:2.2em;line-height:1.2">${esc(k[0])}</span>`, say: ex[0],
      opts: A.shuffle([{ h: esc(k[1]), ok: 1 }, ...o.map(j => ({ h: esc(K[j][1]), j }))]).map(x => Object.assign(x, { en: 1 })),
      okText: `${esc(k[0])} means “${esc(k[1])}”, as in 「${ruby(ex[0])}」 (“${esc(ex[1])}”).`,
      wrong: x => `“${esc(x.h)}” is ${esc(K[x.j][0])}, as in 「${ruby(K[x.j][3][0][0])}」.`, recap: `${esc(k[0])} · ${ruby(ex[0])}`, recapEn: `${k[1]} · ${ex[1]}` };
  }
  function pickHTML(q) {
    const answered = q.pick !== undefined, ok = answered && q.opts[q.pick].ok;
    const fb = !answered ? "" : ok ? `<div class="lx-fb ok"><h3>正解！ Correct</h3><p>${q.okText}</p>${q.say ? `<button class="lx-play" id="lx-say">▶ Play</button>` : ""}</div>${nextBtn()}`
      : `<div class="lx-fb no"><h3>Not quite</h3><span class="lab">Why that answer is wrong</span><p>${q.wrong(q.opts[q.pick])}</p>
        <span class="lab">The right answer</span><p>${q.okText}</p>${q.say ? `<button class="lx-play" id="lx-say">▶ Play</button>` : ""}<p class="lx-note">This one comes back at the end.</p></div>${nextBtn()}`;
    return `<span class="lx-kind">${q.retry ? "Try again · " : ""}${esc(q.kind)}</span><p class="lx-ask">${esc(q.ask)}</p><p class="lx-q">${q.prompt}</p>
      <div class="lx-opts">${q.opts.map((o, i) => `<button class="lx-opt ${o.en ? "en" : ""} ${answered ? (o.ok ? "is" : i === q.pick ? "no" : "") : ""}" data-o="${i}" ${answered ? "disabled" : ""} ${o.en ? "" : 'lang="ja"'}><span class="k">${i + 1}</span><span>${o.h}</span></button>`).join("")}</div>${fb}`;
  }
  function wirePick(q) {
    if (q.pick === undefined) $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; answer(q, !!q.opts[q.pick].ok); });
    else wireAfter(q.say || "");
  }
  // dialogues
  // Plays the conversation line by line, lighting up each line in the transcript as it's spoken.
  let dlgRun = 0;
  function markLine(i) { document.querySelectorAll(".lx-tl").forEach(el => el.classList.toggle("on", +el.dataset.l === i)); }
  function playDlg(d, slow, only) {
    if (only === undefined && R && R.qs[R.i] && R.qs[R.i].d === d && R.qs[R.i].pick === undefined) R.qs[R.i].plays = (R.qs[R.i].plays || 0) + 1;
    const id = ++dlgRun;
    const idx = only !== undefined ? [only] : d.lines.map((_, i) => i);
    const step = k => {
      if (id !== dlgRun) return;
      const i = idx[k]; if (i === undefined) { markLine(-1); return; }
      markLine(i); const el = document.querySelector(`.lx-tl[data-l="${i}"]`); if (el && el.closest("details[open], .lx-fb")) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      const nx = d.lines[idx[k + 1]], gap = nx && nx[0] !== d.lines[i][0] ? 950 : 600;   // a longer pause when the speaker changes
      A.speak(d.lines[i][1], slow, () => setTimeout(() => step(k + 1), gap), { who: d.lines[i][0] });
    };
    step(0);
  }
  const whoName = s => s === "男" ? "Man" : s === "女" ? "Woman" : s === "先生" ? "Teacher" : s;
  // The transcript: tap a line to hear just that line; furigana, English and slow playback can be switched.
  function scriptHTML(d) {
    const set = A.S.set, en = d.lines.some(l => l[2]);
    return `<div class="lx-trtools"><label><input type="checkbox" data-tr="trFuri" ${set.trFuri !== false ? "checked" : ""}> Furigana</label>${en ? `<label><input type="checkbox" data-tr="trEn" ${set.trEn ? "checked" : ""}> English</label>` : ""}<label><input type="checkbox" data-tr="trSlow" ${set.trSlow ? "checked" : ""}> Slow</label></div>
      <div class="lx-tr ${set.trFuri === false ? "nofuri" : ""} ${set.trEn ? "showen" : ""}">${d.lines.map((l, i) => `<div class="lx-tl" data-l="${i}"><b class="who ${l[0] === "女" ? "w" : l[0] === "男" ? "m" : "o"}">${esc(whoName(l[0]))}</b><span class="jp" lang="ja">${window.EXPLAIN ? EXPLAIN.tap(l[1]) : ruby(l[1])}</span>${l[2] ? `<span class="en">${esc(l[2])}</span>` : ""}<button class="lx-tp" aria-label="Play this line">▶</button></div>`).join("")}</div>
      <p class="lx-note" style="margin-top:6px">Tap a word to see what it means. Tap ▶ to hear just that line.</p>`;
  }
  function wireScript(d) {
    $("#card").querySelectorAll(".lx-tl").forEach(b => b.onclick = () => playDlg(d, !!A.S.set.trSlow, +b.dataset.l));
    $("#card").querySelectorAll("[data-tr]").forEach(c => c.onchange = () => {
      A.S.set[c.dataset.tr] = c.checked; A.save(["meta"]);
      $("#card").querySelectorAll(".lx-tr").forEach(t => { t.classList.toggle("nofuri", A.S.set.trFuri === false); t.classList.toggle("showen", !!A.S.set.trEn); });
    });
    const det = $("#lx-peek"); if (det) det.addEventListener("toggle", () => { if (det.open) R.qs[R.i].peek = 1; });
  }
  function qDlg(di) {
    const d = DLG[di];
    return { t: "dlg", cat: "Listening", log: "d", d, di, opts: A.shuffle(d.o.map((h, i) => ({ h, i, ok: i === d.a ? 1 : 0 }))) };
  }
  function dlgHTML(q) {
    const d = q.d, answered = q.pick !== undefined, ok = answered && q.opts[q.pick].ok;
    const script = scriptHTML(d);
    const fb = !answered ? "" : `<div class="lx-fb ${ok ? "ok" : "no"}"><h3>${ok ? "正解！ Correct" : "Not quite"}</h3>
      ${ok ? "" : d.jp ? `<span class="lab">The answer is「${ruby(d.o[d.a])}」</span>` : `<span class="lab">Why “${esc(q.opts[q.pick].h)}” is wrong</span><p>${esc(d.x[q.opts[q.pick].i])}</p><span class="lab">The answer is “${esc(d.o[d.a])}”</span>`}
      <p>${esc(d.why)}</p>${q.peek ? `<p class="lx-note">You opened the transcript for this one. Next time try two listens first, then peek.</p>` : ""}<span class="lab">What they said</span>
      <button class="lx-play" id="lx-dl-play">▶ Play it all</button><button class="lx-play" id="lx-dl-slow">Slow</button>${script}</div>${nextBtn()}`;
    return `<span class="lx-kind">${q.retry ? "Try again · " : ""}Listening · ${esc(d.lv)}</span>
      <p class="lx-q" style="font-size:20px;line-height:1.8;margin-bottom:0" lang="ja">${ruby(d.qj)}</p><p class="lx-en">${esc(d.q)}</p>
      ${answered ? "" : `<button class="lx-play lx-big" id="lx-dl-play">▶ Play the conversation</button><button class="lx-play" id="lx-dl-slow">Slow</button><p class="lx-note">Read the question and the answers first, then press play when you're ready. You can play it as often as you like.</p>
      <details class="lx-peek" id="lx-peek" ${q.peek ? "open" : ""}><summary>Stuck? Show the transcript</summary>${script}</details>`}
      <div class="lx-opts" style="margin-top:8px">${q.opts.map((o, i) => `<button class="lx-opt ${d.jp ? "" : "en"} ${answered ? (o.ok ? "is" : i === q.pick ? "no" : "") : ""}" data-o="${i}" ${answered ? "disabled" : ""} ${d.jp ? 'lang="ja"' : ""}><span class="k">${i + 1}</span><span>${d.jp ? ruby(o.h) : esc(o.h)}</span></button>`).join("")}</div>${fb}`;
  }
  function wireDlg(q) {
    $("#lx-dl-play").onclick = () => playDlg(q.d); $("#lx-dl-slow").onclick = () => playDlg(q.d, true);
    wireScript(q.d);
    if (q.pick === undefined) $("#card").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { q.pick = +b.dataset.o; answer(q, !!q.opts[q.pick].ok); });
    else wireNext();
  }
  function dlgPick(n, lv) {
    const st = n4s().dl || {};
    return DLG.map((d, i) => ({ i, d })).filter(x => !lv || x.d.lv === lv)
      .map(x => ({ i: x.i, w: st[x.i] === undefined ? 2 + Math.random() : st[x.i] ? Math.random() : 1.5 + Math.random() }))
      .sort((a, b) => b.w - a.w).slice(0, n).map(x => x.i);
  }
  function mixGrammar(lo, hi, n) {
    const out = [];
    A.shuffle(A.G.filter(p => p.l >= lo && p.l <= hi)).slice(0, n).forEach(p => {
      const it = A.shuffle(items(p.id))[0];
      const q = it ? qChoice(it, p) : A.shuffle(autoFor(p, p.l, true).filter(x => x.t !== "listen"))[0];
      if (q) out.push(q);
    });
    return out;
  }
  const TRACK = {
    n4w: () => start(null, "n4w", n4Pick("w", 12).map((i, n) => qWord(i, n % 2 ? "jp" : "en"))),
    n4k: () => start(null, "n4k", n4Pick("k", 12).map((i, n) => qKanji(i, n % 3 === 2 ? "mean" : "read"))),
    dlg: () => start(null, "dlg", dlgPick(5).map(qDlg)),
    mock4: () => {
      const g = mixGrammar(26, 50, 8), w = n4Pick("w", 5).map((i, n) => qWord(i, n % 2 ? "jp" : "en")), k = n4Pick("k", 4).map((i, n) => qKanji(i, n % 2 ? "mean" : "read")), d = dlgPick(3, "N4").map(qDlg);
      start(null, "mock4", [...A.shuffle([...k, ...w]), ...A.shuffle(g), ...d]);
    }
  };
  function trackHTML() {
    if (!N4.words.length && !DLG.length) return "";
    const m = n4s(), last = (m.mock || []).slice(-1)[0], heard = Object.keys(m.dl || {}).length;
    const card = (id, title, sub) => `<button class="lx-cbtn" data-tr="${id}" style="border-color:var(--ink);background:var(--bg)"><b>${title}</b><span>${esc(sub)}</span></button>`;
    return card("n4w", "N4 words", `${n4Known("w")} of ${N4.words.length} known · 12 questions, weakest first`) +
      card("n4k", "N4 kanji", `${n4Known("k")} of ${N4.kanji.length} known · readings and meanings`) +
      card("dlg", "Listening conversations", `${heard} of ${DLG.length} done · JLPT style: hear it, then answer`) +
      card("mock4", "N4 practice test", last ? `Last score ${last.p}% · 20 questions across vocabulary, grammar and listening` : "20 questions across vocabulary, grammar and listening, with a score for each section");
  }

  // What to do next in class: learn the lesson, then its homework, then shadowing.
  function nextStep() {
    const l = classLesson(), d = store()[l] || {}, t = A.rollDay();
    let sh = 0; try { sh = +localStorage.getItem("jp-sh-" + l) || 0; } catch (e) {}
    const step = !d.lr ? "learn" : !d.s ? "hw" : !sh ? "sh" : d.s < 3 ? "hw" : "ref";
    const title = step === "learn" ? `Learn lesson ${l}` : step === "hw" ? `Lesson ${l} homework` : step === "sh" ? `Shadow lesson ${l}` : "Weekly refresher";
    const sub = step === "learn" ? "The new grammar explained, then quick questions" : step === "hw" ? (d.s ? `Best ${d.b}% · go for 3 stars` : "Questions written for this lesson, scored with stars") : step === "sh" ? "Hear each sentence and say it back" : "15 questions on older grammar you've missed most";
    return { l, step, title, sub, doneToday: d.d === t, run: () => runStep(l, step) };
  }
  // Runs one step without leaving the current screen, so finishing returns there (Today's plan ticks it off).
  function runStep(l, step) { loadData().then(() => step === "sh" ? shadow(l) : step === "ref" ? startRefresher() : start(l, step)); }
  // Revising earlier lessons: the first lesson before your class lesson that doesn't have 3 stars yet.
  function reviewStep() {
    const now = classLesson(), st = store();
    for (let l = 1; l < now; l++) {
      const d = st[l] || {};
      if ((d.s || 0) < 3) return { l, title: `Revise lesson ${l}`, sub: d.s ? `Homework · best ${d.b}%, go for 3 stars` : "Homework for an earlier lesson, scored with stars" };
    }
    return null;
  }
  function listen() { loadData().then(() => TRACK.dlg()); }
  function stop() { if (SH) shStop(); R = null; SH = null; }
  window.LESSONS = { open, lesson, nextStep, runStep, reviewStep, listen, stop, goal: () => goalForm && goalForm(), _seq: { learnSeq, hwSeq, loadData, refPoints, shadowLines } };
})();
