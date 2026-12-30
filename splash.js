// Opening scene: three ink scenes that take turns, one per fresh open. Works offline, tap to skip.
(() => {
  try {
    if (sessionStorage.getItem('tabi:splash')) return; // already shown in this open (also covers the self-update reload)
    sessionStorage.setItem('tabi:splash', '1');
    if (!/[#&]k=/.test(location.hash) && !localStorage.getItem('tabi:k')) return; // no family link yet
    const n = ((+localStorage.getItem('tabi:splashN') || 0) + 1) % 3;
    localStorage.setItem('tabi:splashN', String(n));
    const CSS = `#splash{position:fixed;inset:0;z-index:999;background:#f3ede2;transition:opacity .9s ease,transform 1.1s cubic-bezier(.3,0,.2,1),filter .9s ease;cursor:pointer;-webkit-tap-highlight-color:transparent}
#splash.out{opacity:0;transform:scale(1.08);filter:blur(10px);pointer-events:none}
#splash .cap{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 5.5vh);text-align:center;font:300 11px/1 system-ui,sans-serif;letter-spacing:.42em;text-indent:.42em;text-transform:uppercase;color:#6b6a72;opacity:0;animation:sp-cap 1.2s ease 2.7s forwards, sp-breathe 3.2s ease-in-out 3.9s infinite}
#splash .cap.light{color:#f3ede2}
@keyframes sp-cap{to{opacity:.85}}
@keyframes sp-breathe{0%,100%{opacity:.85}50%{opacity:.35}}
html.sp-wait #app,html.sp-wait #tabs{opacity:0}
html.sp-go #app,html.sp-go #tabs{animation:sp-in .9s ease .15s both}
@keyframes sp-in{from{opacity:0}to{opacity:1}}
#splash svg{width:100%;height:100%;display:block}
/* shared pieces */
#splash .title{font-family:"Shippori Mincho",serif;fill:var(--ink)}
#splash .fade{opacity:0;animation:sp-fade .7s ease forwards}
@keyframes sp-fade{to{opacity:1}}
@keyframes sp-draw{to{stroke-dashoffset:0}}
@keyframes sp-wipe{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes sp-rise{from{transform:translateY(150px);opacity:0}30%{opacity:1}to{transform:none;opacity:1}}
@keyframes sp-fall{from{transform:translateY(-60px)}to{transform:translateY(900px)}}
@keyframes sp-drop{0%{transform:none;opacity:1}100%{transform:translateY(300px) scale(.8);opacity:0}}
@keyframes sp-settle{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}
@keyframes sp-mist{from{opacity:.92}to{opacity:0}}
@keyframes sp-drift{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
@keyframes sp-sunup{from{transform:translateY(84px)}to{transform:none}}
@keyframes sp-sway{0%,100%{transform:rotate(0)}50%{transform:rotate(.6deg)}}
#splash .stroke{fill:none;stroke:var(--ink);stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:sp-draw var(--d,1s) cubic-bezier(.5,.1,.2,1) var(--t,0s) forwards}
#splash .snow circle{fill:#fff;animation:sp-fall linear infinite}
#splash .wipe{transform-origin:left center;transform:scaleX(0);animation:sp-wipe var(--d,1s) cubic-bezier(.4,.1,.2,1) var(--t,0s) forwards}
@media (prefers-reduced-motion:reduce){#splash *{animation-duration:.01s!important;animation-delay:0s!important}}
@media (prefers-reduced-motion:reduce){#splash .cap{animation:none!important;opacity:.85}#splash,html.sp-go #app,html.sp-go #tabs{transition:opacity .3s ease!important;animation-duration:.3s!important;animation-delay:0s!important}#splash.out{transform:none;filter:none}}
`;
const defs = `<defs>
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" scale="7"/>
    </filter>
    <filter id="rough2" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" scale="3.2"/>
    </filter>
    <filter id="wash" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="11" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" scale="14" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.6"/>
    </filter>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/>
      <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .09 0"/>
    </filter>
    <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2f52" stop-opacity=".30"/><stop offset="1" stop-color="#1f2f52" stop-opacity=".04"/></linearGradient>
    <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2f52" stop-opacity=".62"/><stop offset="1" stop-color="#1f2f52" stop-opacity=".10"/></linearGradient>
    <linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131926" stop-opacity=".95"/><stop offset=".8" stop-color="#131926" stop-opacity=".55"/><stop offset="1" stop-color="#131926" stop-opacity=".2"/></linearGradient>
  </defs>`;
const snow = (n, seed) => { let s = seed, r = () => (s = (s * 9301 + 49297) % 233280) / 233280, o = '';
  for (let i = 0; i < n; i++) { const d = 5 + r() * 7; o += `<circle cx="${(r() * 390).toFixed(0)}" cy="${(-r() * 80).toFixed(0)}" r="${(1.2 + r() * 2.4).toFixed(1)}" style="animation-duration:${d.toFixed(1)}s;animation-delay:${(-r() * d).toFixed(1)}s;opacity:${(.5 + r() * .5).toFixed(2)}"/>`; }
  return `<g class="snow">${o}</g>`; };
const seal = (x, y, t) => `<g class="fade" style="animation-delay:${t}s"><rect x="${x}" y="${y}" width="34" height="34" rx="5" fill="#c8432b" filter="url(#rough2)"/><text x="${x + 17}" y="${y + 25}" text-anchor="middle" font-family="Shippori Mincho,serif" font-weight="700" font-size="22" fill="#fffefb">旅</text></g>`;
const title = (y, t, sub) => `<g class="fade" style="animation-delay:${t}s"><text class="title" x="195" y="${y}" text-anchor="middle" font-size="46" font-weight="700" letter-spacing="6">Tabi</text><text x="195" y="${y + 30}" text-anchor="middle" font-size="14" fill="#595f6e" letter-spacing="3">${sub}</text></g>`;
const paper = `<rect width="390" height="844" fill="#f3ede2"/><rect width="390" height="844" filter="url(#grain)"/>`;

const SCENES = [
  // 1. Ink mountains: already there in mist; the mist thins and the red sun rises slowly behind them
  () => `${defs}${paper}
    <circle cx="262" cy="330" r="46" fill="#c8432b" filter="url(#rough2)" style="animation:sp-rise 2s cubic-bezier(.25,.6,.2,1) .1s both"/>
    <path d="M-20 520 L40 430 L92 468 L150 380 L205 446 L262 356 L318 430 L360 398 L420 470 L420 700 L-20 700Z" fill="url(#far)" filter="url(#wash)"/>
    <path d="M-20 600 L30 540 L78 566 L138 462 L176 520 L214 488 L270 560 L330 500 L420 580 L420 760 L-20 760Z" fill="url(#mid)" filter="url(#wash)"/>
    <path d="M138 462 L120 500 L134 494 L142 512 L152 496 L166 508Z" fill="#f3ede2" opacity=".85" filter="url(#rough2)"/>
    <path d="M-20 700 L50 610 L96 650 L150 596 L210 668 L262 628 L330 690 L420 640 L420 860 L-20 860Z" fill="url(#near)" filter="url(#rough)"/>
    <g fill="none" stroke="#131926" stroke-linecap="round" filter="url(#rough2)">
      <path d="M62 640 L62 596 M62 606 L48 622 M62 612 L76 626 M62 596 L52 608 M62 596 L72 608" stroke-width="3"/>
      <path d="M92 660 L92 628 M92 636 L82 648 M92 640 L102 650" stroke-width="2.5"/></g>
    <rect x="-20" y="300" width="430" height="560" fill="#f3ede2" style="animation:sp-mist 2s ease-out both"/>
    <g style="animation:sp-drift 9s ease-in-out infinite alternate;filter:blur(9px)"><ellipse cx="120" cy="560" rx="220" ry="26" fill="#f3ede2" opacity=".55" filter="url(#wash)"/><ellipse cx="300" cy="640" rx="200" ry="22" fill="#f3ede2" opacity=".4" filter="url(#wash)"/></g>
    ${snow(40, 21)}
    ${title(190, .9, 'JAPAN · WINTER 2027')}
    ${seal(178, 236, 1.3)}`,

  // 2. Bare branch: already there with its snow; snow falls behind at two depths, a small clump slips off
  () => `${defs}${paper}
    <g opacity=".7" style="filter:blur(1.2px)">${snow(40, 8)}</g>
    <g filter="url(#rough2)" style="transform-origin:0 420px;animation:sp-sway 6s ease-in-out infinite">
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M-10 470 C60 452 96 420 150 400 C210 378 246 392 300 352 C330 330 356 318 400 300" stroke-width="13"/>
      <path fill="none" stroke="#f3ede2" stroke-linecap="round" opacity=".18" d="M-10 468 C60 450 96 418 150 398 C210 376 246 390 300 350 C330 328 356 316 400 298" stroke-width="3"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M150 400 C170 350 176 310 214 268 C226 254 232 238 236 218" stroke-width="7"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M196 290 C176 268 166 250 162 222" stroke-width="4"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M224 250 C246 238 262 232 282 214" stroke-width="3"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M246 388 C262 420 280 446 312 470 C322 478 330 490 336 506" stroke-width="6"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M290 452 C304 446 316 446 334 438" stroke-width="3"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M300 352 C306 326 318 306 338 290" stroke-width="4"/>
      <path fill="none" stroke="#131926" stroke-linecap="round" d="M92 432 C84 410 84 396 90 376" stroke-width="4"/>
    </g>
    <g fill="#fffefb" stroke="#c9cfdc" stroke-width="1.2" filter="url(#rough2)">
      <path d="M40 452 C60 432 100 420 140 396 C150 392 156 398 150 404 C110 424 70 446 44 458Z"/>
      <path d="M168 388 C200 370 240 372 280 356 C292 352 296 360 286 366 C250 384 204 388 172 396Z"/>
      <path d="M300 344 C326 326 350 314 384 300 C392 298 394 306 386 310 C356 324 330 338 306 352Z"/>
      <path d="M200 276 C208 262 220 248 232 222 C238 220 242 226 238 234 C230 252 218 270 208 284Z"/>
      <ellipse cx="318" cy="466" rx="20" ry="9" style="animation:sp-drop 1s cubic-bezier(.5,0,.9,.6) 1.2s forwards"/>
    </g>
    <g><circle cx="162" cy="220" r="5" fill="#c8432b"/><circle cx="283" cy="212" r="4.5" fill="#c8432b"/><circle cx="337" cy="436" r="4.5" fill="#c8432b"/><circle cx="90" cy="374" r="4" fill="#c8432b"/></g>
    
    <g style="transform:scale(1.5);transform-origin:195px 0">${snow(14, 33)}</g>
    ${title(640, .5, 'JAPAN · WINTER 2027')}
    ${seal(178, 686, 0.9)}`,

  // 3. The journey: one unbroken line from snowy trees, past Fuji, into Tokyo; the sun rises from behind Fuji
  () => `${defs}${paper}
    <clipPath id="sky"><rect x="0" y="0" width="390" height="468"/></clipPath>
    <g clip-path="url(#sky)"><circle cx="216" cy="368" r="30" fill="#c8432b" filter="url(#rough2)" style="animation:sp-sunup 1.4s cubic-bezier(.25,.6,.2,1) .8s both"/></g>
    <path d="M150 470 L158 462 L196 386 L206 392 L216 384 L226 392 L236 386 L280 462 L290 470Z" fill="#f3ede2"/>
    <path d="M150 470 L196 386 L206 392 L216 384 L226 392 L236 386 L286 470Z" fill="url(#far)" filter="url(#wash)" class="fade" style="animation-delay:.8s"/>
    <g filter="url(#rough2)">
      <path class="stroke" style="--len:1500;--d:1.5s;--t:.05s" stroke-width="4.5"
        d="M-10 470 L18 470 L30 428 L42 470 L50 470 L64 410 L78 470 L86 470 L96 440 L106 470
           C120 470 128 452 140 430 C148 416 150 452 158 462
           L196 386 L206 392 L216 384 L226 392 L236 386 L280 462
           C290 470 296 470 304 470 L304 440 L316 440 L316 470 L324 470 L324 420 L330 420 L334 372 L338 420 L344 420 L344 470 L352 470 L352 448 L366 448 L366 470 L400 470"/>
      <path class="stroke" style="--len:60;--d:.3s;--t:1.1s" stroke-width="3" d="M196 386 L206 400 L216 392 L226 402 L236 386"/>
    </g>
    <g class="fade" style="animation-delay:1.4s" font-size="11" fill="#595f6e" letter-spacing="1.5" text-anchor="middle">
      <text x="62" y="494">HAKUBA</text><text x="216" y="494">FUJI</text><text x="334" y="494">TOKYO</text></g>
    ${snow(30, 14)}
    ${title(250, 1.2, 'JAPAN · WINTER 2027')}
    ${seal(178, 296, 1.6)}`,
];
    const el = document.createElement('div'); el.id = 'splash'; el.setAttribute('aria-hidden', 'true');
    const tall = innerHeight >= innerWidth;
    el.innerHTML = `<style>${CSS}</style><svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid ${tall ? 'slice' : 'meet'}" xmlns="http://www.w3.org/2000/svg">${SCENES[n]()}</svg>`;
    const R = document.documentElement;
    el.insertAdjacentHTML('beforeend', `<div class="cap${n === 0 ? ' light' : ''}">Tap to begin</div>`);
    R.classList.add('sp-wait');
    const close = () => {
      if (el.classList.contains('out')) return;
      el.classList.add('out'); R.classList.remove('sp-wait'); R.classList.add('sp-go');
      removeEventListener('keydown', close);
      setTimeout(() => { el.remove(); R.classList.remove('sp-go'); }, 1200);
    };
    el.addEventListener('click', close);
    addEventListener('keydown', close);
    (document.body || R).appendChild(el);
  } catch (e) { document.getElementById('splash')?.remove(); document.documentElement.classList.remove('sp-wait'); }
})();
