/* Open-book layout for an unfolded phone or tablet: the question on the left page, your answer and the feedback on the
   right, meeting at the fold. Screens still draw one plain column into #card; on a wide screen this sorts that column's
   parts into two pages, and puts them back in order when the phone is folded. Nothing here runs on the cover screen. */
(function () {
  "use strict";
  const card = document.getElementById("card"), main = document.getElementById("main"); if (!card || !main || !window.MutationObserver) return;
  const css = document.createElement("style");
  css.textContent = `
@media(min-width:700px){
.main.bk{--gap:20px;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"b b" "l r" "s r";grid-template-rows:auto auto 1fr;gap:0 var(--gap);align-items:start}
.main.bk #card{display:contents}
.bk-b{grid-area:b;min-width:0}.bk-l{grid-area:l;min-width:0}.bk-r{grid-area:r;min-width:0}
.main.bk .side{grid-area:s;position:static;margin-top:16px}.main.bk .side:empty{display:none}
.bk-l>:first-child,.bk-r>:first-child{margin-top:0}
body.focus .main{padding:12px 16px 16px;max-width:1120px}
/* The left page is a solid sign with the prompt as large as fits; the right page is filled by the answers. */
body.focus .main.bk{grid-template-rows:auto auto auto;--ph:calc(100dvh - 88px)}
body.focus .main.bk .bk-b>*{margin:0 0 10px}
body.focus .main.bk .bk-b .lx-combo:empty{display:none}
body.focus .main.bk :is(.bk-l,.bk-r){display:flex;flex-direction:column;box-sizing:border-box;min-height:var(--ph)}
body.focus .main.bk .bk-l{background:var(--ai-soft);border-radius:22px;padding:22px 24px;position:sticky;top:12px;text-align:center;justify-content:center}
body.focus .main.bk .bk-l>*{flex:none;max-width:100%;box-sizing:border-box}
body.focus .main.bk .bk-l>:is(.lx-kind,.meta):first-child{margin:0 auto auto 0;text-align:left}
body.focus .main.bk .bk-l>:is(.lx-kind,.meta):first-child~:last-child{margin-bottom:auto}
body.focus .main.bk .bk-l.long{text-align:left}
body.focus .main.bk .bk-l :is(.lx-q,.askjp,.ask,.kj-qk,.pat){font-size:var(--fs,34px);line-height:1.6;margin:6px 0 10px;overflow-wrap:anywhere;word-break:keep-all;text-wrap:balance}
body.focus .main.bk .bk-l :is(.ask,.pat){line-height:1.35}
body.focus .main.bk .bk-l :is(.lx-en,.lx-ask,.hint,.form,.mean){font-size:20px;line-height:1.45}
body.focus .main.bk .bk-l :is(.lx-note,.note){font-size:16px}
body.focus .main.bk .bk-l .qp .qjp{font-size:27px;line-height:1.8;margin:18px 0 0}
body.focus .main.bk .bk-l .passage{font-size:22px;line-height:2.1;background:var(--bg);text-align:left;padding:18px 20px}
body.focus .main.bk .bk-l .lx-peek,body.focus .main.bk .bk-l .kj-hook,body.focus .main.bk .bk-script,body.focus .main.bk .bk-l .lx-fb{text-align:left;background:var(--bg)}
body.focus .main.bk .bk-l .kj-hook{font-size:18px}
body.focus .main.bk .bk-script{border-radius:14px;padding:12px;margin-top:10px}body.focus .main.bk .bk-script .lx-note{font-size:14px;margin:6px 0 0}
/* Audio prompts: one big round play button when the sound is the question */
body.focus .main.bk .bk-l .lx-big{align-self:stretch;min-height:84px;font-size:23px;padding:0 12px;background:var(--ai);color:var(--on-ai);border-radius:18px;margin:14px 0 12px}
body.focus .main.bk .bk-l.audio :is(.lx-big,.dc-top .big:not(.alt)){align-self:center;width:212px;height:212px;min-height:0;border-radius:50%;font-size:32px;padding:0;margin:44px auto 52px;background:var(--ai);color:var(--on-ai);box-shadow:0 0 0 16px color-mix(in srgb,var(--ai) 22%,transparent),0 0 0 34px color-mix(in srgb,var(--ai) 11%,transparent)}
body.focus .main.bk .bk-l>:is(#lx-slow,#lx-dl-slow,#sp-slow){align-self:center;min-height:56px;min-width:132px;font-size:19px;margin:0 0 12px}
body.focus .main.bk .bk-l .dc-top .big{justify-content:center;text-align:center}
body.focus .main.bk .bk-l>#lx-say:not(.lx-big){align-self:center;min-width:190px;min-height:64px;font-size:21px;background:var(--ai);color:var(--on-ai);margin:12px 0}
body.focus .main.bk .bk-script .lx-tl .jp{font-size:17px;line-height:1.75}body.focus .main.bk .bk-script .lx-tl{padding-top:4px;padding-bottom:4px}
body.focus .main.bk .bk-l .dc-top{display:flex;flex-direction:column;align-items:center;gap:0}
body.focus .main.bk .bk-l .dc-top .big.alt{min-height:56px;min-width:132px;font-size:19px;margin:0}
body.focus .main.bk .bk-l .listen{justify-content:center;margin:18px 0}
body.focus .main.bk .bk-l .qr-board{flex:1;display:flex;flex-direction:column;justify-content:center;margin:0;border-radius:18px}
body.focus .main.bk .bk-l:has(.qr-board){padding:0;background:none}
body.focus .main.bk .qr-board .qr-n{font-size:128px;line-height:1.2}body.focus .main.bk .qr-board small{font-size:22px}
/* Answers fill the page until one is picked; then they shrink to make room for the feedback */
body.focus .main.bk .bk-r :is(.lx-opts,.opts){flex:1;display:grid;grid-template-columns:minmax(0,1fr);grid-auto-rows:minmax(72px,1fr);gap:14px;margin:0}
body.focus .main.bk .bk-r :is(.lx-opt,.opt){font-size:24px;line-height:1.6;padding:10px 22px;gap:18px;border-radius:18px}
body.focus .main.bk .bk-r:has(.lx-fb,.qfb) :is(.lx-opts,.opts){flex:none;grid-auto-rows:minmax(54px,auto);gap:8px}
body.focus .main.bk .bk-r:has(.lx-fb,.qfb) :is(.lx-opt,.opt){font-size:20px;padding:4px 16px;min-height:54px}
body.focus .main.bk .bk-r>:is(.lx-fb,.qfb){flex:1 0 auto;margin:14px 0;font-size:18px;padding:18px 20px}
body.focus .main.bk .bk-r>.lx-fb:first-child{margin-top:0}
body.focus .main.bk .bk-r>.lx-go,body.focus .main.bk .bk-r>.row>#qz-next{flex:none;width:100%;min-height:68px;font-size:21px;margin:0}
/* Speaking: a full-height answer sheet with the microphone and buttons under your thumb */
body.focus .main.bk .bk-r .paper{flex:1;display:flex;flex-direction:column;margin:0 0 6px;border-radius:18px;padding:16px;min-height:190px}
body.focus .main.bk .bk-r .paper textarea{flex:1;min-height:90px;font-size:30px;resize:none}
body.focus .main.bk .bk-r .mic{width:88px;height:88px}body.focus .main.bk .bk-r .mic svg{width:38px;height:38px}
body.focus .main.bk .bk-r .miclabel{font-size:17px}
body.focus .main.bk .bk-r .row{gap:10px}
body.focus .main.bk .bk-r .row>.btn{flex:1 1 auto;min-height:60px;font-size:18px}
body.focus .main.bk .bk-r .res{grid-template-columns:minmax(0,1fr);margin-top:0;border-top:0;padding-top:0}
body.focus .main.bk .bk-r .grades{grid-template-columns:repeat(2,minmax(0,1fr))}
body.focus .main.bk .bk-r .dc-line{flex:1;display:block;align-content:center;text-align:left;font-size:32px;line-height:2.1;border:1.5px solid var(--line);border-radius:18px;padding:20px;margin:0 0 14px}
body.focus .main.bk .bk-r .dc-line[hidden],body.focus .main.bk .bk-r .dc-line:empty{display:none}
/* Kanji */
body.focus .main.bk .bk-l .kj-big{flex-direction:column;align-items:center;gap:14px}body.focus .main.bk .bk-l .kj-svg{width:min(100%,300px)}
body.focus .main.bk .bk-r .lx-ex{flex:1;grid-auto-rows:1fr;margin-bottom:12px}body.focus .main.bk .bk-r .lx-ex li{align-content:center;border-radius:16px;padding:10px 18px}body.focus .main.bk .bk-r .lx-ex .jp{font-size:28px}
body.focus.kj-writing .main.bk{grid-template-columns:minmax(0,.6fr) minmax(0,1fr)}
body.focus.kj-writing .main.bk .bk-r{justify-content:center}
body.focus .main.bk .bk-l .kj-cue{font-size:28px;line-height:1.4}
/* With the grammar panel under the question, the left page is only as tall as it needs to be */
body.focus .main.bk.has-side{grid-template-rows:auto 1fr auto}
body.focus .main.bk.has-side .bk-l{min-height:0;position:static;align-self:stretch}
body.focus .main.bk .bk-r>#dc-r:not(:empty){flex:1;display:flex;flex-direction:column;font-size:18px}
body.focus .main.bk #dc-r>.lx-fb{flex:1;margin:0 0 14px;padding:20px}body.focus .main.bk #dc-r .sent{font-size:28px}body.focus .main.bk #dc-r>:last-child:is(.btn,.lx-go){min-height:68px;font-size:21px}
/* Shadowing: the sentence on the left, one big microphone on the right */
.main.bk .lx-sh{display:contents}
body.focus .main.bk .bk-r>.lx-mic{font-size:21px;min-height:72px;margin:0}
body.focus .main.bk .bk-r:not(:has(.lx-fb))>.lx-mic{width:260px;height:260px;border-radius:50%;margin:auto auto 0;font-size:25px;padding:0 24px;box-shadow:0 0 0 18px color-mix(in srgb,var(--shu) 20%,transparent),0 0 0 38px color-mix(in srgb,var(--shu) 9%,transparent)}
body.focus .main.bk .bk-r>.lx-heard{text-align:center;font-size:20px;min-height:1.5em;margin:56px 0 auto}
body.focus .main.bk .bk-r:has(.lx-fb)>.lx-heard{display:none}
body.focus .main.bk .bk-r>.lx-self{flex:1;display:grid;grid-auto-rows:1fr;gap:14px;grid-template-columns:1fr}body.focus .main.bk .bk-r>.lx-self button{font-size:24px;border-radius:18px}
body.focus .main.bk .bk-r:has(.lx-fb)>.lx-self{flex:none;grid-template-columns:repeat(3,1fr)}body.focus .main.bk .bk-r:has(.lx-fb)>.lx-self button{font-size:17px;min-height:56px}
body.focus .main.bk .bk-l .sent{font-size:36px;line-height:1.8;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
body.focus .main.bk .card.answered .paper{display:none}
.bk-script{margin-top:18px}.bk-script .lab{display:block;font-size:13px;font-weight:700;color:var(--mute);margin-bottom:6px}
.main.bk .planh small{display:none}
body.focus .main:not(.bk) .opts{grid-template-columns:repeat(2,minmax(0,1fr))}
body.focus .main:not(.bk):has(.lx-intro){max-width:1120px}
.lx-intro:has(.lx-ex){columns:2;column-gap:40px}.lx-intro h4:has(+.lx-ex){break-before:column;margin-top:0}.lx-intro .lx-ex li{break-inside:avoid}
/* Screens that are one page stay a readable width, in the middle */
body.focus .main:not(.bk){grid-template-columns:minmax(0,1fr);max-width:760px}
body.focus .main:not(.bk):not(:has(.exbar,.cv-log,.score,.lx-intro)) .card{border:0;min-height:calc(100dvh - 28px);align-content:center}
/* Menu pages with only a few choices: the choices grow into the page */
.main.fill .hub{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;min-height:calc(100dvh - 170px);gap:14px}
.main.fill .hubc{flex-direction:column;gap:14px;padding:20px 22px;border-radius:22px}
.main.fill .hubc .gl{width:76px;height:76px;font-size:38px;border-radius:20px}
.main.fill .hubc .due{font-size:14px!important;border-radius:14px}.main.fill .hubc b{font-size:24px}.main.fill .hubc>span:last-child span{font-size:16px;line-height:1.45;margin-top:6px}
.main.bk .lx-acts{min-height:calc(100dvh - 200px);grid-auto-rows:1fr;grid-template-columns:minmax(0,1fr)}
.main.bk .lx-acts .lx-act{align-content:center;padding:22px}
.main.bk .lx-pts{min-height:calc(100dvh - 240px);grid-auto-rows:1fr;font-size:1.12em}.main.bk .lx-pts li{align-content:center}
body.focus .main:not(.bk) .side{position:static}
}`;
  document.head.appendChild(css);

  const wide = matchMedia("(min-width:700px)");
  const ANSWER = ".paper,.lx-opts,.opts,.ctl,.qfb,#res,.lx-acts,.dc-line,.lx-mic,.lx-self";
  const is = (e, s) => e.nodeType === 1 && e.matches(s);
  // Which page each part belongs to: b = the bar across the top, l = left, r = right. Null means one page is right.
  function sort(kids) {
    const has = s => kids.some(k => is(k, s)), at = f => kids.findIndex(f);
    if (has(".exbar") || has(".cv-log") || has(".score")) return null;
    const bar = is(kids[0], ".sbar,.lx-bar,.back,.lx-back") ? 1 : 0;
    if (has(".rl-hero")) return kids.map(k => is(k, ".rl-hero") ? "l" : "r");
    if (has(".kj-pad")) return kids.map((k, i) => i < bar ? "b" : is(k, ".kj-pad,.kj-tools") ? "r" : "l");
    let cut = -1;
    if (has("p.lx-intro")) cut = at(k => is(k, "h4"));
    else if (has(".kj-big")) cut = at(k => is(k, "h3"));
    else if (has("#kj-go")) cut = at(k => is(k, "h2.sech"));
    else cut = at(k => is(k, ANSWER) || (is(k, ".lx-fb") && k.querySelector("h3")));
    if (cut <= bar) return null;
    return kids.map((k, i) => i < bar ? "b" : i < cut ? "l" : "r");
  }
  let order = null, pages = null, home = card;   // home: the element whose parts were sorted
  function unfold() { if (pages && pages.some(p => p.parentNode === home)) { order.forEach(n => home.appendChild(n)); pages.forEach(p => p.remove()); } pages = order = null; }
  // After a listening question the conversation moves to the left page, so the reasons and Continue stay in view.
  let moved = null;
  function unmove() { if (moved) { const [ns, mark] = moved; if (mark.isConnected) ns.forEach(n => mark.before(n)); mark.remove(); moved = null; } }
  function script(l, fb) {
    const tr = fb && fb.querySelector(".lx-tr"); if (!l || !tr) return;
    let top = tr; while (top.parentNode !== fb) top = top.parentNode;
    const ks = [...fb.childNodes], at = ks.indexOf(top); let end = at, st = at;
    while (st > 0 && !(ks[st].nodeType === 1 && ks[st].matches(".lab"))) st--;
    if (!st) return;
    while (ks[end + 1] && !(ks[end + 1].nodeType === 1 && !ks[end + 1].matches(".lx-note"))) end++;
    const ns = ks.slice(st, end + 1), mark = document.createComment("script"), box = document.createElement("div");
    ks[end].after(mark); box.className = "bk-script"; ns.forEach(n => box.appendChild(n)); l.appendChild(box); moved = [ns, mark];
  }
  // The prompt is set as large as the page allows: a single word fills it, a sentence takes two or three lines.
  function shape(l) {
    if (!l) return;
    const m = l.querySelector(".lx-q,.askjp,.ask,.kj-qk,.pat"), p = l.querySelector(".passage"), a = l.querySelector(".lx-big,.dc-top");
    l.classList.toggle("audio", !!a && !m); l.classList.toggle("long", !!p);
    if (!m) return;
    const c = m.cloneNode(true); c.querySelectorAll("rt").forEach(x => x.remove());
    const t = c.textContent.trim(), cjk = (t.match(/[^\x00-\xff]/g) || []).length, u = cjk + (t.length - cjk) * .56 + (c.querySelector(".lx-blank") ? 3.5 : 0) || 1, w = (l.clientWidth || 390) - 52;
    l.style.setProperty("--fs", Math.round(u <= 13 ? Math.max(28, Math.min(92, w / u * .94)) : u <= 40 ? 34 : 28) + "px");
  }
  function lay() {
    mo.disconnect();
    const act = document.activeElement, held = act && act !== document.body && card.contains(act) ? act : null;
    try {
      unmove(); unfold();
      const only = card.children.length === 1 && card.firstElementChild; home = only && only.matches(".lx-sh") ? only : card;
      const kids = [...home.childNodes].filter(n => n.nodeType === 1 || n.textContent.trim()), to = wide.matches && kids.length > 1 ? sort(kids) : null;
      main.classList.toggle("bk", !!to);
      if (to) {
        order = kids; pages = [...new Set(to)].sort((a, b) => "blr".indexOf(a) - "blr".indexOf(b)).map(c => { const d = document.createElement("div"); d.className = "bk-" + c; kids.forEach((k, i) => { if (to[i] === c) d.appendChild(k); }); return d; });
        pages.forEach(p => home.appendChild(p));
        script(card.querySelector(".bk-l"), card.querySelector(".bk-r .lx-fb"));
        if (card.querySelector(".kj-pad")) window.dispatchEvent(new Event("resize")); // the drawing pad fits itself to its page
      }
      if (to) shape(card.querySelector(".bk-l"));
      main.classList.toggle("fill", !to && !document.body.classList.contains("focus") && card.querySelectorAll(".hub").length === 1 && card.querySelectorAll(".hubc").length <= 4 && kids.length <= 4);
      side();
      if (held && held.isConnected && document.activeElement !== held) held.focus({ preventScroll: true });
      // The old single column may have scrolled down to the button; side by side, the top of both pages fits again.
      if (to && held && window.scrollY && held.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight) window.scrollTo(0, 0);
    } finally { mo.observe(card, { childList: true }); }
  }
  const sd = document.getElementById("side"), side = () => main.classList.toggle("has-side", !!(sd && sd.children.length));
  const mo = new MutationObserver(lay);
  if (sd) new MutationObserver(side).observe(sd, { childList: true });
  wide.addEventListener("change", lay);
  lay();
})();
