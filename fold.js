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
body.focus .main.bk .bk-l,body.focus .main.bk .bk-r{border:1.5px solid var(--line);border-radius:18px;background:var(--bg);padding:22px 20px;box-sizing:border-box}
body.focus .main.bk{grid-template-rows:auto auto auto}
body.focus .main.bk .bk-l{min-height:calc(100dvh - 92px);align-content:center;position:sticky;top:12px}
body.focus .main.bk .bk-r{min-height:calc(100dvh - 92px);align-content:center}
body.focus .main.bk.has-side .bk-l{min-height:0;position:static}
body.focus .main.bk .bk-b>*{margin:0 0 10px}
/* Room to read: bigger prompts, one answer per line */
body.focus .main.bk .bk-l :is(.lx-q,.askjp){font-size:clamp(28px,4vw,38px);line-height:1.75}
body.focus .main.bk .bk-l .ask{font-size:clamp(24px,3.2vw,30px)}
body.focus .main.bk .bk-l .qp .qjp{font-size:clamp(22px,2.8vw,27px)}
body.focus .main.bk .bk-r :is(.lx-opts,.opts){grid-template-columns:minmax(0,1fr);gap:12px}
body.focus .main.bk .bk-r :is(.lx-opt,.opt){min-height:66px}
body.focus .main.bk .bk-r .paper textarea{min-height:150px}
body.focus .main.bk .bk-r .res{grid-template-columns:minmax(0,1fr)}
body.focus .main.bk .bk-r .grades{grid-template-columns:repeat(2,minmax(0,1fr))}
body.focus .main.bk .bk-l :is(.passage,.qp){font-size:1.05em}
body.kj-writing .main.bk{padding-left:16px;padding-right:16px}
body.focus .main.bk .card.answered .paper{display:none}
.bk-script{margin-top:18px}.bk-script .lab{display:block;font-size:13px;font-weight:700;color:var(--mute);margin-bottom:6px}
.main.bk .planh small{display:none}
body.focus .main:not(.bk) .opts{grid-template-columns:repeat(2,minmax(0,1fr))}
body.focus .main:not(.bk):has(.lx-intro){max-width:1120px}
.lx-intro:has(.lx-ex){columns:2;column-gap:40px}.lx-intro h4:has(+.lx-ex){break-before:column;margin-top:0}.lx-intro .lx-ex li{break-inside:avoid}
/* Screens that are one page stay a readable width, in the middle */
body.focus .main:not(.bk){grid-template-columns:minmax(0,1fr);max-width:760px}
body.focus .main:not(.bk) .side{position:static}
}
@media(min-width:700px) and (max-height:520px){body.focus .main.bk .bk-l,body.focus .main.bk .bk-r{min-height:calc(100dvh - 80px);padding:14px 16px}}`;
  document.head.appendChild(css);

  const wide = matchMedia("(min-width:700px)");
  const ANSWER = ".paper,.lx-opts,.opts,.ctl,.qfb,#res,.lx-acts,.sp-res";
  const is = (e, s) => e.nodeType === 1 && e.matches(s);
  // Which page each part belongs to: b = the bar across the top, l = left, r = right. Null means one page is right.
  function sort(kids) {
    const has = s => kids.some(k => is(k, s)), at = f => kids.findIndex(f);
    if (has(".exbar") || has(".cv-log") || has(".score")) return null;
    const bar = is(kids[0], ".sbar,.lx-bar,.back,.lx-back") ? 1 : 0;
    if (has(".rl-hero")) return kids.map(k => is(k, ".rl-hero") ? "l" : "r");
    if (has(".kj-pad")) return kids.map((k, i) => i < bar ? "b" : is(k, ".kj-pad,.kj-tools") ? "r" : "l");
    let cut = -1;
    if (has(".kj-big")) cut = at(k => is(k, "h3"));
    else if (has("#kj-go")) cut = at(k => is(k, "h2.sech"));
    else cut = at(k => is(k, ANSWER) || (is(k, ".lx-fb") && k.querySelector("h3")));
    if (cut <= bar) return null;
    return kids.map((k, i) => i < bar ? "b" : i < cut ? "l" : "r");
  }
  let order = null, pages = null;
  function unfold() { if (pages && pages.some(p => p.parentNode === card)) { order.forEach(n => card.appendChild(n)); pages.forEach(p => p.remove()); } pages = order = null; }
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
  function lay() {
    mo.disconnect();
    const act = document.activeElement, held = act && act !== document.body && card.contains(act) ? act : null;
    try {
      unmove(); unfold();
      const kids = [...card.childNodes].filter(n => n.nodeType === 1 || n.textContent.trim()), to = wide.matches && kids.length > 1 ? sort(kids) : null;
      main.classList.toggle("bk", !!to);
      if (to) {
        order = kids; pages = [...new Set(to)].sort((a, b) => "blr".indexOf(a) - "blr".indexOf(b)).map(c => { const d = document.createElement("div"); d.className = "bk-" + c; kids.forEach((k, i) => { if (to[i] === c) d.appendChild(k); }); return d; });
        pages.forEach(p => card.appendChild(p));
        script(card.querySelector(".bk-l"), card.querySelector(".bk-r .lx-fb"));
        if (card.querySelector(".kj-pad")) window.dispatchEvent(new Event("resize")); // the drawing pad fits itself to its page
      }
      side();
      if (held && held.isConnected && document.activeElement !== held) held.focus({ preventScroll: true });
    } finally { mo.observe(card, { childList: true }); }
  }
  const sd = document.getElementById("side"), side = () => main.classList.toggle("has-side", !!(sd && sd.children.length));
  const mo = new MutationObserver(lay);
  if (sd) new MutationObserver(side).observe(sd, { childList: true });
  wide.addEventListener("change", lay);
  lay();
})();
