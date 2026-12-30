/* ── ATL WHATSAPP FLOTANTE ──
   Aparece al bajar del hero, se muestra expandido ~5 s (solo la primera vez por visita)
   y luego queda como círculo translúcido en la esquina inferior derecha. */
(function () {
    'use strict';
    var NUMBER = '525514127413';
    var TEXT = 'Hola, me gustaría platicar sobre un proyecto con ATL Arquitectos.';
    var LABEL = '¿Platicamos tu proyecto?';
    var SHOW_MS = 5000;
    var KEY = 'atl-wa-visto';

    var css = '' +
    '.atl-wa{position:fixed;right:1.3rem;bottom:1.3rem;z-index:900;display:flex;align-items:center;gap:0;' +
    'height:46px;padding:0 13px;border-radius:30px;color:#fff;text-decoration:none;' +
    'background:rgba(8,8,8,.80);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(196,181,212,.55);box-shadow:0 6px 28px rgba(0,0,0,.45);' +
    'opacity:0;transform:translateY(14px);pointer-events:none;' +
    'transition:opacity .6s ease,transform .6s ease,gap .5s ease,padding .5s ease,bottom .6s ease,height .6s ease,border-color .3s ease}' +
    '.atl-wa.is-in{opacity:1;transform:none;pointer-events:auto}' +
    '.atl-wa.is-in.is-quiet{opacity:.5}' +
    '.atl-wa svg{width:20px;height:20px;flex-shrink:0;color:#c4b5d4}' +
    '.atl-wa-label{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font:300 .72rem/1 Inter,sans-serif;' +
    'letter-spacing:.08em;text-transform:uppercase;transition:max-width .6s ease,opacity .5s ease}' +
    '.atl-wa.is-open{gap:.7rem;padding:0 18px 0 13px}' +
    '.atl-wa.is-open .atl-wa-label{max-width:260px;opacity:1}' +
    '.atl-wa.is-in.is-quiet:hover,.atl-wa.is-in.is-quiet:focus-visible{opacity:1;border-color:rgba(196,181,212,.9)}' +
    '@media (hover:hover) and (min-width:901px){.atl-wa.is-quiet:hover{gap:.7rem;padding:0 18px 0 13px}' +
    '.atl-wa.is-quiet:hover .atl-wa-label{max-width:260px;opacity:1}}' +
    '@media (max-width:900px){.atl-wa{right:1rem;bottom:4.6rem}.atl-wa.is-quiet{bottom:.9rem;height:38px;padding:0 10px}}' +
    '@media (prefers-reduced-motion:reduce){.atl-wa,.atl-wa-label{transition:none}}';

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var a = document.createElement('a');
    a.className = 'atl-wa';
    a.href = 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(TEXT);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Escribir por WhatsApp');
    a.innerHTML = '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 .5C7.439.5.5 7.439.5 16c0 2.777.726 5.384 1.993 7.647L.5 31.5l8.085-2.118A15.432 15.432 0 0 0 16 31.5c8.561 0 15.5-6.939 15.5-15.5S24.561.5 16 .5zm0 28.3a12.71 12.71 0 0 1-6.479-1.766l-.464-.277-4.797 1.258 1.279-4.674-.303-.479A12.717 12.717 0 0 1 3.2 16C3.2 9.2 9.2 3.2 16 3.2c6.8 0 12.8 6 12.8 12.8 0 6.8-6 12.8-12.8 12.8zm7.016-9.584c-.385-.192-2.274-1.122-2.627-1.25-.352-.128-.607-.192-.863.192-.255.385-.993 1.25-1.217 1.506-.224.255-.449.288-.833.096-.385-.192-1.624-.599-3.093-1.909-1.143-1.02-1.914-2.279-2.138-2.664-.224-.385-.024-.593.168-.784.173-.172.385-.449.577-.673.192-.224.256-.385.384-.641.128-.256.064-.481-.032-.673-.096-.192-.863-2.081-1.183-2.849-.311-.748-.627-.647-.863-.659-.224-.011-.48-.013-.736-.013-.255 0-.672.096-1.024.481-.352.384-1.344 1.314-1.344 3.203 0 1.889 1.376 3.714 1.568 3.97.192.256 2.709 4.136 6.564 5.799.918.396 1.634.633 2.191.811.921.293 1.759.252 2.42.153.739-.11 2.274-.929 2.595-1.826.32-.896.32-1.664.224-1.826-.096-.16-.352-.256-.737-.448z"/></svg><span class="atl-wa-label">' + LABEL + '</span>';
    document.body.appendChild(a);

    var visto = false;
    try { visto = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    var timer = null, primera = true;

    function mostrar() {
        a.classList.add('is-in');
        if (primera) {
            primera = false;
            if (visto) {
                a.classList.add('is-quiet');
            } else {
                a.classList.add('is-open');
                try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
                timer = setTimeout(function () {
                    a.classList.remove('is-open');
                    a.classList.add('is-quiet');
                }, SHOW_MS);
            }
        }
    }
    function ocultar() { a.classList.remove('is-in'); }

    var hero = document.querySelector('#hero, #proyectos-hero, .page-hero');
    if (hero && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
            var e = es[0];
            if (e.isIntersecting) ocultar();
            else if (e.boundingClientRect.top < 0) mostrar();
        }, { threshold: 0 }).observe(hero);
    } else {
        setTimeout(mostrar, 3500);
    }
})();
