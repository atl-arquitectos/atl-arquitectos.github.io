/* Portada: recorrido corto que avanza al bajar (window.CORTO en datos.js).
   - cuadros renderizados (Blender) dibujados en un canvas fijo mientras se baja
   - entre tomas, fundido (cambio de escena)
   - plano pequeño con la posición y la dirección de la cámara */
(function () {
  const C = window.CORTO, P = window.PROYECTO;
  const $ = id => document.getElementById(id);
  if (!C || !C.cuadros || !C.cuadros.length) { $("portada").classList.add("sin-corto"); return; }

  const N = C.cuadros.length;
  const movil = matchMedia("(max-width: 760px)").matches;
  const src = k => (movil && C.movil ? C.movil : C.cuadros)[k];
  const FUNDIDO = 14;                               // cuadros de scroll que dura cada cambio de escena
  const cortes = (C.cortes || []).filter(c => c > 0);
  const LARGO = N - 1 + cortes.length * FUNDIDO;    // línea de tiempo: cuadros + fundidos
  const PX = movil ? 13 : 17;                       // px de scroll por paso (≈ 20 s se recorren en ~8 pantallas)
  $("portada").style.height = `calc(100vh + ${Math.round(LARGO * PX)}px)`;

  // posición en la línea de tiempo → [cuadro A, cuadro B, mezcla 0..1]
  function cuadroEn(t) {
    let base = 0, prev = 0;
    for (const c of cortes) {
      const finTramo = base + (c - 1 - prev);
      if (t <= finTramo) return [prev + (t - base), null, 0];
      if (t <= finTramo + FUNDIDO) return [c - 1, c, (t - finTramo) / FUNDIDO];
      base = finTramo + FUNDIDO; prev = c;
    }
    return [Math.min(N - 1, prev + (t - base)), null, 0];
  }

  /* ---------- carga progresiva: primero cada 16, luego cada 8, 4, 2, todos ---------- */
  const imgs = new Array(N), listo = new Uint8Array(N);
  const orden = [];
  [16, 8, 4, 2, 1].forEach(p => { for (let k = 0; k < N; k += p) if (!orden.includes(k)) orden.push(k); });
  cortes.forEach(c => { orden.unshift(c, c - 1); });
  let cola = 0, activos = 0;
  (function siguiente() {
    while (activos < 6 && cola < orden.length) {
      const k = orden[cola++]; if (listo[k]) continue; activos++;
      const im = new Image(); im.decoding = "async";
      im.onload = () => { imgs[k] = im; listo[k] = 1; activos--; pedir(); siguiente(); };
      im.onerror = () => { activos--; siguiente(); };
      im.src = src(k);
    }
  })();
  function cercano(k) {
    k = Math.max(0, Math.min(N - 1, Math.round(k)));
    if (listo[k]) return k;
    for (let d = 1; d < N; d++) { if (k - d >= 0 && listo[k - d]) return k - d; if (k + d < N && listo[k + d]) return k + d; }
    return -1;
  }

  /* ---------- plano pequeño ---------- */
  const niveles = (P.niveles || []).filter(n => n.svg);
  const mini = $("cortoMiniPlano");
  let nivelMini = null, punto = null;
  function verNivelMini(i) {
    if (nivelMini === i) return;
    nivelMini = i;
    const nv = niveles.find(n => n.indice === i);
    $("cortoMini").classList.toggle("on", !!nv);
    if (!nv) return;
    mini.innerHTML = nv.svg;
    mini.classList.add("planta-svg");
    // tamaño: cabe en ~210 px de ancho y ~34 % del alto de la pantalla
    const k = Math.min((movil ? 110 : 200) / nv.w, innerHeight * (movil ? 0.22 : 0.34) / nv.h);
    mini.style.width = nv.w * k + "px"; mini.style.height = nv.h * k + "px";
    punto = document.createElement("div"); punto.className = "corto-punto"; punto.innerHTML = "<i></i>";
    mini.appendChild(punto);
    $("cortoMiniNivel").textContent = nv.nombre;
  }
  function moverPunto(k) {
    const r = C.ruta[Math.max(0, Math.min(N - 1, Math.round(k)))]; if (!r) return;
    verNivelMini(r[2]);
    if (!punto) return;
    const fuera = r[0] < -2 || r[0] > 102 || r[1] < -2 || r[1] > 102;
    punto.style.opacity = fuera ? 0 : 1;
    punto.style.left = r[0] + "%"; punto.style.top = r[1] + "%";
    punto.style.transform = `translate(-50%,-50%) rotate(${r[3]}rad)`;
  }

  /* ---------- dibujar ---------- */
  const cv = $("cortoLienzo"), cx = cv.getContext("2d");
  // el lienzo toma el tamaño de su propia caja (100svh), no el de la ventana: en el celular la barra de direcciones
  // se esconde al bajar, la ventana crece y la imagen se veía aplastada (más ancha)
  function medir() {
    const q = Math.min(devicePixelRatio || 1, 1.5), r = cv.getBoundingClientRect();
    const w = Math.round(r.width * q), h = Math.round(r.height * q);
    if (w === cv.width && h === cv.height) return;
    cv.width = w; cv.height = h; dibujado = ""; pedir();
  }
  addEventListener("resize", medir);
  if (window.ResizeObserver) new ResizeObserver(medir).observe(cv);
  let actual = 0, meta = 0, dibujado = "", pendiente = false;
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(paso); } }
  function pintar(im, alfa) {
    const W = cv.width, Hh = cv.height, s = Math.max(W / im.width, Hh / im.height);
    cx.globalAlpha = alfa;
    cx.drawImage(im, (W - im.width * s) / 2, (Hh - im.height * s) / 2, im.width * s, im.height * s);
    cx.globalAlpha = 1;
  }
  function paso() {
    pendiente = false;
    actual += (meta - actual) * 0.12;                  // sigue al scroll con inercia suave
    if (Math.abs(meta - actual) < 0.02) actual = meta;
    let [a, b, m] = cuadroEn(actual);
    let ka = cercano(a), kb = b == null ? -1 : cercano(b);
    if (b == null) {                                    // entre dos cuadros: mezcla el siguiente (movimiento continuo)
      const k0 = Math.floor(a), fr = a - k0;
      if (listo[k0] && k0 + 1 < N && listo[k0 + 1] && fr > 0.08) { ka = k0; kb = k0 + 1; m = Math.round(fr * 10) / 10; b = k0 + 1; }
    }
    const clave = `${ka}|${kb}|${m.toFixed(2)}`;
    if (ka >= 0 && clave !== dibujado) {
      pintar(imgs[ka], 1);
      if (kb >= 0 && m > 0) pintar(imgs[kb], m);
      dibujado = clave;
    }
    textos(b != null && m > 0.5 ? b : a);
    moverPunto(a);
    if (actual !== meta) pedir();
  }
  function alScroll() {
    const sec = $("portada"), total = sec.offsetHeight - innerHeight;
    const u = Math.max(0, Math.min(1, (scrollY - sec.offsetTop) / total));
    meta = u * LARGO;
    $("cortoAvance").style.width = (u * 100) + "%";
    $("portada").classList.toggle("fin", u > 0.985);
    pedir();
  }
  addEventListener("scroll", alScroll, { passive: true });

  /* ---------- títulos ---------- */
  const caps = (C.capitulos || []).slice().sort((p, q) => p.cuadro - q.cuadro);
  let mostrado = null;
  // escenas: el título entra cuando la cámara llega y sale antes de seguir (cuadro … fin de cada capítulo)
  const escenas = caps.filter(x => x.fin != null);
  const FIN_INTRO = Math.max(18, LARGO * 0.05);
  function textos(k) {
    const iv = Math.max(0, 1 - actual / FIN_INTRO);
    for (const id of ["cortoIntro", "cortoEsquina", "cortoBaja"]) $(id).style.opacity = iv;
    $("cortoMini").style.opacity = iv > 0 ? Math.max(0, 1 - iv * 3) : "";      // el plano entra cuando se va la ficha
    $("cortoIntro").style.transform = `translateY(${-Math.min(40, actual * 0.6)}px)`;
    document.body.classList.toggle("en-portada", actual < LARGO - 4);
    let c = null, visible = false;
    if (escenas.length) {
      c = escenas.find(x => k >= x.cuadro && k <= x.fin) || null;
      visible = !!c && actual > FIN_INTRO * 0.9;
    } else {
      for (const x of caps) if (k >= x.cuadro) c = x;
      const sig = c ? caps[caps.indexOf(c) + 1] : null;
      visible = c && k > N * 0.08 && k < (sig ? sig.cuadro - 10 : N - 6);
    }
    if (c && c !== mostrado) {
      const i = escenas.indexOf(c);
      $("cortoNum").textContent = i >= 0 ? `${String(i + 1).padStart(2, "0")} / ${String(escenas.length).padStart(2, "0")}` : "";
      $("cortoNivel").textContent = c.nivel || ""; $("cortoNombre").textContent = c.nombre; $("cortoTexto").textContent = c.texto || "";
      mostrado = c;
      if (window.ATLmedir) window.ATLmedir("corto/" + c.nombre);
    }
    $("cortoCap").classList.toggle("on", !!visible);
  }

  $("cortoSaltar").addEventListener("click", ev => { ev.preventDefault(); $("proyecto").scrollIntoView({ behavior: "smooth" }); });
  medir(); alScroll();
})();
