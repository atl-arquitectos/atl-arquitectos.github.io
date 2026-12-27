/* Experiencia ATL — arma la página con window.PROYECTO y window.DESPACHO (datos.js). */
(function () {
  const P = window.PROYECTO, D = window.DESPACHO;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const REEL = new URLSearchParams(location.search).has("reel");
  const medir = n => { if (!REEL && window.ATLmedir) window.ATLmedir(n); };   // visitas (GoatCounter), si está activo
  if (REEL) { document.body.classList.add("reel"); document.documentElement.style.scrollBehavior = "auto"; }

  document.title = `${P.nombre} — ${D.nombre}`;
  const espacios = P.espacios || [], niveles = (P.niveles || []).filter(n => n.svg);
  if (!niveles.length) {
    // Sin plantas: los espacios se recorren desde tarjetas y el botón de portada abre el primero
    document.querySelectorAll('.nav-links [data-si="niveles"], #plantas').forEach(e => e.remove());
    const conImg = espacios.filter(e => e.imagen);
    const btn = $("btnRecorrer") || el("a");
    if (conImg.length) {
      btn.href = "#espacios"; btn.onclick = ev => { ev.preventDefault(); ir(espacios.indexOf(conImg[0])); };
      const sec = el("section", "bloque", `<div class="caja"><div class="section-label">Recorrido</div><h2>Los espacios</h2><div class="galeria" id="tarjetas"></div></div>`);
      sec.id = "espacios"; sec.className = "bloque"; $("exterior").before(sec);
      conImg.forEach(e => { const d = el("div", "tarjeta", `<span>${esc(e.nombre)}${e.pano ? " · 360°" : ""}</span>`);
        d.style.backgroundImage = `url("${e.miniatura || e.imagen}")`; d.onclick = () => ir(espacios.indexOf(e), d); $("tarjetas").appendChild(d); });
    } else btn.remove();
  }

  /* ---------- PORTADA ---------- */
  // estilo de la página Proyectos del sitio: número, título en dos líneas, ficha en lista y datos en la esquina
  $("portadaCeja").textContent = P.ubicacion || "";
  $("portadaNum").textContent = P.version || "Propuesta";
  const coord = (P.ficha || []).find(([k]) => k === "Coordenadas");
  (P.ficha || []).filter(([k]) => !["Coordenadas", "Altitud"].includes(k))
    .forEach(([k, v]) => { $("cortoFicha").insertAdjacentHTML("beforeend", `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`); });
  const pal = (P.nombre || "").split(" ");
  $("titulo").innerHTML = pal.length > 1 ? `${esc(pal[0])}<br>${esc(pal.slice(1).join(" "))}` : esc(P.nombre || "");
  $("esquinaCodigo").textContent = `ATL — ${P.tipo || "Residencial"}`;
  $("esquinaCoords").textContent = coord ? coord[1].replace(/(\d+\.\d+)° N, (\d+\.\d+)° O/, "$1° N · $2° O") : "";

  /* ---------- EL PROYECTO ---------- */
  $("proyTitulo").textContent = P.titulo || P.nombre;
  $("proyTexto").textContent = P.descripcion || "";
  (P.datos || []).forEach(d => $("datos").appendChild(el("div", "dato", `<b>${esc(d.valor)}</b><span>${esc(d.etiqueta)}</span>`)));
  (P.mosaico || []).slice(0, 3).forEach(src => { const d = el("div"); d.style.backgroundImage = `url("${src}")`; $("mosaico").appendChild(d); });

  /* ---------- PLANTAS ---------- */
  let nivelActivo = null;
  function plantaSVG(nivel, mini) {
    const caja = el("div", "planta-svg", nivel.svg);
    caja.dataset.w = nivel.w; caja.dataset.h = nivel.h;
    espacios.filter(e => e.nivel === nivel.indice && e.x != null).forEach(e => {
      const p = el("div", "punto", mini ? "" : `<span>${esc(e.nombre)}</span>`);
      p.style.left = e.x + "%"; p.style.top = e.y + "%"; p.dataset.id = e.id;
      p.onclick = () => ir(espacios.indexOf(e), p);
      p.onmouseenter = () => marcarZona(caja, e.id, true); p.onmouseleave = () => marcarZona(caja, e.id, false);
      caja.appendChild(p);
    });
    return caja;
  }
  function marcarZona(caja, id, si) { const z = caja.querySelector(`[data-zona="${id}"]`); if (z) z.classList.toggle("activa", si); }
  function ajustar(caja, cont) {
    const w = +caja.dataset.w, h = +caja.dataset.h, W = cont.clientWidth, H = cont.clientHeight;
    const k = Math.min(W / w, H / h); caja.style.width = w * k + "px"; caja.style.height = h * k + "px";
  }
  function verNivel(n, anim) {
    if (nivelActivo && nivelActivo !== n) medir("nivel/" + n.indice);
    nivelActivo = n;
    const lienzo = $("plantaLienzo"); lienzo.innerHTML = "";
    const caja = plantaSVG(n, false); lienzo.appendChild(caja); ajustar(caja, lienzo); if (anim) revelar(caja);
    $("plantaNombre").textContent = n.nombre; $("plantaCota").textContent = n.cotaTxt || "";
    [...$("niveles").children].forEach(b => b.classList.toggle("activo", +b.dataset.i === n.indice));
    const ul = $("lista"); ul.innerHTML = "";
    espacios.filter(e => e.nivel === n.indice).forEach(e => ul.appendChild(itemLista(e)));
  }
  function itemLista(e) {
    const li = el("li", "", `<i style="background-image:url('${e.miniatura || ""}')"></i><div><b>${esc(e.nombre)}</b><small>${e.pano ? "Recorrido 360°" : e.imagen ? "Vista" : "Próximamente"}${e.area ? " · " + e.area + " m²" : ""}</small></div>`);
    li.dataset.id = e.id; li.onclick = () => ir(espacios.indexOf(e)); return li;
  }
  if (niveles.length) {
    niveles.forEach((n, i) => {
      const b = el("button", "", `<b>${String(i + 1).padStart(2, "0")}</b>${esc(n.nombre)}`);
      b.dataset.i = n.indice; b.onclick = () => verNivel(n, true); $("niveles").appendChild(b);
    });
    const peso = n => espacios.filter(e => e.nivel === n.indice).reduce((t, e) => t + 1 + (e.imagen ? 100 : 0), 0);
    verNivel(niveles.reduce((m, n) => peso(n) > peso(m) ? n : m, niveles[0]));  // el nivel con más renders/espacios
    addEventListener("resize", () => { const c = $("plantaLienzo").firstChild; if (c) ajustar(c, $("plantaLienzo")); });
  }

  /* ---------- VISOR ---------- */
  const visor = $("visor"), pano = new Pano($("visorLienzo"));
  const navegables = espacios.filter(e => e.imagen);
  let actual = -1;
  async function abrirVisor(i) {
    const e = espacios[i]; if (!e || !e.imagen) return;
    actual = i;
    visor.classList.add("abierto"); visor.setAttribute("aria-hidden", "false");
    $("visorNombre").textContent = e.nombre;
    medir("espacio/" + e.id);
    const nv = niveles.find(n => n.indice === e.nivel);
    $("visorNivel").textContent = nv ? nv.nombre : "";
    $("visorTexto").textContent = e.texto || "";
    $("visorPista").textContent = e.pano ? "Arrastra para mirar alrededor." : "";
    const mini = $("visorMini"); mini.innerHTML = "";
    if (nv) { const c = plantaSVG(nv, true); mini.appendChild(c); c.style.width = "100%"; c.style.height = (mini.clientWidth - 12) * nv.h / nv.w + "px";
      c.querySelectorAll(".punto").forEach(p => p.classList.toggle("activo", p.dataset.id === e.id)); marcarZona(c, e.id, true); }
    const ul = $("visorLista"); ul.innerHTML = "";
    navegables.forEach(x => { const li = itemLista(x); li.classList.toggle("activo", x === e); ul.appendChild(li); });
    pano.quieto = false;
    horasVisor(e);
    return pano.cargar(imagenHora(e), !!e.pano).then(r => { ponerPuntos(); return r; });
  }
  /* ---------- HORA DEL DÍA (mismo encuadre renderizado a varias horas) ---------- */
  const H = window.HORAS || { lista: [], espacios: {}, vistas: [] };
  let hora = H.lista.length ? H.lista[0].id : null;
  const imagenHora = e => (H.espacios[e.id] && H.espacios[e.id][hora]) || e.imagen;
  function botonesHora(caja, disponibles, alCambiar) {
    caja.innerHTML = "";
    const lista = H.lista.filter(h => disponibles[h.id]);
    caja.hidden = lista.length < 2;
    lista.forEach(h => {
      const b = el("button", h.id === hora ? "on" : "", `<i class="h-${h.id}"></i>${esc(h.nombre)}`);
      b.onclick = () => { hora = h.id; caja.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); medir("hora/" + h.id); alCambiar(); };
      caja.appendChild(b);
    });
  }
  function horasVisor(e) {
    botonesHora($("visorHoras"), H.espacios[e.id] || {}, () => {
      if (!e.pano) return pano.cargar(imagenHora(e), false);
      const y = pano.yaw, p = pano.pitch, z = pano.zoom;            // cambiar la luz sin mover la vista
      pano.yawInicial = y;
      pano.cargar(imagenHora(e), true).then(() => { pano.pitch = p; pano.zoom = z; pano.dibujar(); ponerPuntos(); });
    });
  }

  function cerrarVisor() { visor.classList.remove("abierto"); visor.setAttribute("aria-hidden", "true"); actual = -1; }
  function mover(d) { const k = navegables.indexOf(espacios[actual]); const sig = navegables[(k + d + navegables.length) % navegables.length]; ir(espacios.indexOf(sig)); }
  $("visorCerrar").onclick = () => salir(); $("visorPrev").onclick = () => mover(-1); $("visorNext").onclick = () => mover(1);
  addEventListener("keydown", e => { if (actual < 0) return; if (e.key === "Escape") salir(); if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); });

  /* ---------- TRANSICIONES: oscurecer, acercarse al punto, avanzar dentro del 360 ---------- */
  const TRANS = !REEL && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function cortina(si) { $("cortina").classList.toggle("on", si); if (TRANS) await espera(si ? 420 : 60); }
  const rad = g => (g || 0) * Math.PI / 180;
  // dirección en el plano de a hacia b (0 = hacia arriba del plano, sentido horario)
  function rumbo(a, b) { const nv = niveles.find(n => n.indice === a.nivel); return Math.atan2((b.x - a.x) * nv.w, -(b.y - a.y) * nv.h); }
  const lonEn = (esp, r) => r - rad(esp.orientacion);   // esa dirección, dentro del 360 de esp
  function vecinos(e) {
    if (!e || !e.pano || e.x == null || !niveles.length) return [];
    return espacios.filter(o => o !== e && o.imagen && o.nivel === e.nivel && o.x != null)
      .map(o => [o, Math.hypot(o.x - e.x, o.y - e.y)]).sort((p, q) => p[1] - q[1]).slice(0, 4).map(p => p[0]);
  }
  function ponerPuntos() {
    const capa = $("visorPuntos"); capa.innerHTML = ""; const e = espacios[actual];
    vecinos(e).forEach(o => {
      const b = el("button", "p360", `<i></i><span>${esc(o.nombre)}</span>`);
      b.dataset.lon = lonEn(e, rumbo(e, o));
      b.onclick = ev => { ev.stopPropagation(); ir(espacios.indexOf(o), "escena"); };
      capa.appendChild(b);
    });
    dibujarPuntos();
  }
  function dibujarPuntos() {
    $("visorPuntos").querySelectorAll(".p360").forEach(b => {
      const q = pano.modo === "pano" && pano.proyectar(+b.dataset.lon, -0.2);
      b.style.display = q ? "" : "none"; if (q) b.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
    });
  }
  pano.alDibujar = dibujarPuntos;

  let ocupado = false;
  async function ir(i, desde) {
    const e = espacios[i]; if (!e || !e.imagen || ocupado) return;
    if (!TRANS) return abrirVisor(i);
    ocupado = true; $("visorPuntos").classList.add("oculto");
    try {
      const abierto = actual >= 0, prev = espacios[actual];
      const caminando = desde === "escena" && abierto && pano.modo === "pano";
      if (!abierto && desde && desde.closest && desde.closest(".planta-svg")) {
        const svg = desde.closest(".planta-svg");            // acercarse al punto del plano
        svg.style.transformOrigin = `${e.x}% ${e.y}%`; svg.classList.add("entrando");
        await espera(380);
      } else if (!abierto && desde && desde.classList) {
        desde.classList.add("entrando"); await espera(250);  // tarjeta
      } else if (caminando) {                                  // avanzar hacia la puerta
        $("visorLienzo").classList.add("avanzando");
        await Promise.all([pano.animar({ yaw: lonEn(prev, rumbo(prev, e)), pitch: -0.08, fov: 0.55 }, 800), espera(380).then(() => cortina(true))]);
      }
      await cortina(true);
      $("visorLienzo").classList.remove("avanzando");
      // al llegar, mirar en la dirección en que se venía caminando
      pano.yawInicial = caminando && e.pano ? lonEn(e, rumbo(prev, e)) : 0;
      pano.pitch = 0; pano.fov = 0.95;
      await abrirVisor(i);
      document.querySelectorAll(".entrando").forEach(x => x.classList.remove("entrando"));
      await cortina(false);
      await pano.animar({ fov: 1.45 }, 1300);                // pequeño acercamiento de entrada
      pano.quieto = false;
    } finally { ocupado = false; $("visorPuntos").classList.remove("oculto"); dibujarPuntos(); }
  }
  async function salir() {
    if (!TRANS) return cerrarVisor();
    await cortina(true); cerrarVisor(); await cortina(false);
  }

  // Plano que se "dibuja" con un barrido de luz y puntos que se encienden
  function revelar(caja) {
    if (!TRANS) return;
    caja.classList.remove("revela"); void caja.offsetWidth; caja.classList.add("revela");
    caja.querySelectorAll(".punto").forEach((p, k) => p.style.animationDelay = (1.15 + k * .12) + "s");
  }
  if (niveles.length) {
    const obs = new IntersectionObserver(es => { if (es[0].isIntersecting) { obs.disconnect(); const c = $("plantaLienzo").firstChild; if (c) revelar(c); } }, { threshold: .35 });
    obs.observe($("plantas"));
    const btn = $("btnRecorrer");
    if (btn) btn.onclick = async ev => {
      ev.preventDefault(); if (!TRANS) return $("plantas").scrollIntoView();
      await cortina(true);
      document.documentElement.style.scrollBehavior = "auto"; $("plantas").scrollIntoView(); document.documentElement.style.scrollBehavior = "";
      const c = $("plantaLienzo").firstChild; await cortina(false); if (c) revelar(c);
    };
  }

  /* ---------- EXTERIOR ---------- */
  const F = P.fachada || {};
  $("cDia").src = F.dia || P.portada;
  if (F.noche) $("cNoche").src = F.noche; else { $("compara").classList.add("solo"); $("extTitulo").textContent = "El exterior"; }
  function comparar(x) { x = Math.max(0, Math.min(1, x)); $("cNocheCaja").style.clipPath = `inset(0 0 0 ${x * 100}%)`; $("cBarra").style.left = x * 100 + "%"; }
  if (F.noche) {
    let arr = false; const cmp = $("compara");
    const pos = e => { const r = cmp.getBoundingClientRect(); const p = e.touches ? e.touches[0] : e; comparar((p.clientX - r.left) / r.width); };
    cmp.addEventListener("pointerdown", e => { arr = true; pos(e); }); addEventListener("pointermove", e => arr && pos(e)); addEventListener("pointerup", () => arr = false);
  }
  if (H.vistas.length) {
    $("compara").remove(); $("vistas").hidden = false; $("extTitulo").textContent = "A cualquier hora del día";
    const caja = $("vistaImg"), rango = $("diaRango");
    const aMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
    const aReloj = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")}`;
    let v = null, paradas = [], capas = [], x = 0, anim = 0;
    function pintar() {                                   // x continuo: mezcla las dos horas vecinas
      const i = Math.min(Math.floor(x), paradas.length - 1), f = x - i;
      capas.forEach((c, k) => c.style.opacity = k === i ? 1 : (k === i + 1 ? f : 0));
      const a = paradas[i], b = paradas[Math.min(i + 1, paradas.length - 1)];
      $("diaReloj").textContent = aReloj(aMin(a.hora) + (aMin(b.hora) - aMin(a.hora)) * f);
      const cerca = paradas[Math.round(x)];
      $("diaNombre").textContent = cerca.nombre;
      rango.value = x;
      rango.setAttribute("aria-valuetext", `${cerca.nombre}, ${cerca.hora}`);
      const ultima = paradas.length - 1;
      const noche = paradas[ultima].id === "noche" ? Math.max(0, Math.min(1, x - (ultima - 1))) : 0;
      $("vistaDia").style.setProperty("--noche", noche.toFixed(3));
      $("vistaDia").style.setProperty("--pos", (x / Math.max(1, paradas.length - 1) * 100).toFixed(2) + "%");
    }
    function irA(meta) {                                  // asentarse en una hora real
      cancelAnimationFrame(anim);
      const ini = x, t0 = performance.now(), dur = 420;
      const paso = t => { const u = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - u, 3); x = ini + (meta - ini) * e; pintar(); if (u < 1) anim = requestAnimationFrame(paso); else { hora = paradas[meta].id; medir("hora/" + hora); } };
      anim = requestAnimationFrame(paso);
    }
    function elegirVista(nueva) {
      v = nueva;
      paradas = H.lista.filter(h => v.horas[h.id]);
      capas.forEach(c => c.remove());
      capas = paradas.map(h => { const c = el("div", "capa"); c.style.backgroundImage = `url("${v.horas[h.id]}")`; caja.insertBefore(c, $("vistaDia")); return c; });
      rango.max = paradas.length - 1;
      const marcas = $("diaMarcas"); marcas.innerHTML = "";
      paradas.forEach((h, k) => {
        const b = el("button", "", `<span>${esc(h.nombre)}</span><small>${esc(h.hora)}</small>`);
        b.style.left = (k / Math.max(1, paradas.length - 1) * 100) + "%";
        b.onclick = () => irA(k);
        marcas.appendChild(b);
      });
      $("vistaDia").style.setProperty("--cielo", `linear-gradient(90deg, ${paradas.map((h, k) => `${h.cielo} ${(k / Math.max(1, paradas.length - 1) * 100).toFixed(1)}%`).join(", ")})`);
      $("vistaDia").hidden = paradas.length < 2;
      const k = Math.max(0, paradas.findIndex(h => h.id === hora));
      x = k; pintar();
      $("vistaEt").textContent = v.titulo;
    }
    rango.addEventListener("input", () => { cancelAnimationFrame(anim); x = parseFloat(rango.value); pintar(); });
    rango.addEventListener("change", () => irA(Math.round(x)));
    rango.addEventListener("pointerup", () => irA(Math.round(x)));
    rango.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); irA(Math.max(0, Math.min(paradas.length - 1, Math.round(x) + d))); }
      if (e.key === "Home" || e.key === "End") { e.preventDefault(); irA(e.key === "Home" ? 0 : paradas.length - 1); }
    });
    H.vistas.forEach((y, k) => {
      const t = el("button", k ? "" : "on", `<span>${esc(y.titulo)}</span>`);
      t.style.backgroundImage = `url("${y.horas[H.lista[0].id] || Object.values(y.horas)[0]}")`;
      t.onclick = () => { $("vistaTiras").querySelectorAll("button").forEach(b => b.classList.toggle("on", b === t)); elegirVista(y); };
      $("vistaTiras").appendChild(t);
    });
    elegirVista(H.vistas[0]);
  }
  /* ---------- TÉCNICA ---------- */
  const T = window.TECNICO;
  if (T && (T.corte || (T.materiales || []).length)) {
    $("tecnico").hidden = false;
    if (T.corte) fetch(T.corte).then(r => r.text()).then(t => { $("corteSvg").innerHTML = t; }).catch(() => {});
    (T.materiales || []).forEach((m, k) => {
      $("materiales").insertAdjacentHTML("beforeend",
        `<figure class="mat"><img src="${m.img}" alt="${esc(m.nombre)}" loading="lazy"><figcaption><span class="mat-ref">M${String(k + 1).padStart(2, "0")}</span>` +
        `<b>${esc(m.nombre)}</b><span>${esc(m.uso)}</span>${m.archicad ? `<small>(${esc(m.archicad)})</small>` : ""}</figcaption></figure>`);
    });
  }
  (P.galeria || []).forEach(src => {
    const d = el("div"); d.style.backgroundImage = `url("${src}")`;
    d.onclick = () => { medir("galeria"); actual = -2; visor.classList.add("abierto"); $("visorNombre").textContent = P.nombre; $("visorNivel").textContent = "Galería"; $("visorTexto").textContent = ""; $("visorPista").textContent = ""; $("visorMini").innerHTML = ""; $("visorLista").innerHTML = ""; $("visorPuntos").innerHTML = ""; pano.cargar(src, false); };
    $("galeria").appendChild(d);
  });

  /* ---------- NOSOTROS / CONTACTO ---------- */
  $("nosTitulo").textContent = D.nosotros_titulo; $("nosTexto").textContent = D.frase ? `“${D.frase}”` : "";
  $("cierreNombre").textContent = P.nombre;
  $("cierreVer").textContent = [P.version, P.ubicacion].filter(Boolean).join("  ·  ");
  const noche = ((window.HORAS || {}).vistas || []).map(v => v.horas && v.horas.noche).find(Boolean);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { $("contacto").classList.add("visto"); o.disconnect(); } }, { threshold: .3 }).observe($("contacto"));
  $("cierreFondo").style.backgroundImage = `url("${noche || P.portada}")`;
  const wa = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Hola, ya vi la presentación de ${P.nombre}${P.version ? " (" + P.version + ")" : ""}. Mis comentarios:`)}`;
  $("btnWa").href = wa;
  $("contactoLineas").addEventListener("click", ev => { const a = ev.target.closest("a"); if (a) medir("contacto/" + (a.href.startsWith("https://wa.me") ? "whatsapp" : a.href.startsWith("mailto:") ? "correo" : "otro")); });
  $("contactoLineas").innerHTML = `<a href="${wa}" target="_blank" rel="noopener">WhatsApp ${esc(D.whatsapp_texto)}</a><a href="mailto:${esc(D.correo)}">${esc(D.correo)}</a><a href="https://www.instagram.com/${esc(D.instagram)}/" target="_blank" rel="noopener">Instagram @${esc(D.instagram)}</a><a href="https://${esc(D.web)}" target="_blank" rel="noopener">${esc(D.web)}</a>`;

  /* ---------- PUNTOS LATERALES (igual que el sitio) ---------- */
  (function () {
    const cont = $("sectionDots"); if (!cont) return;
    const secs = [["proyecto", "El proyecto"], ["espacios", "Espacios"], ["plantas", "Plantas"], ["exterior", "Exterior"], ["nosotros", "Nosotros"], ["contacto", "Contacto"]]
      .filter(([id]) => $(id));
    secs.forEach(([id, et], i) => { const d = el("div", "section-dot" + (i ? "" : " active")); d.dataset.target = id; d.dataset.label = et;
      d.onclick = () => $(id).scrollIntoView({ behavior: "smooth", block: "start" }); cont.appendChild(d); });
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting)
      cont.querySelectorAll(".section-dot").forEach(d => d.classList.toggle("active", d.dataset.target === e.target.id)); }),
      { threshold: 0.2, rootMargin: "-10% 0px -10% 0px" });
    secs.forEach(([id]) => obs.observe($(id)));
  })();

  /* ---------- MODO REEL: línea de tiempo que se dibuja cuadro por cuadro ---------- */
  if (!REEL) return;
  const cur = $("reelCursor");
  const suave = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const topDe = id => { const e = $(id); return e ? e.getBoundingClientRect().top + scrollY : 0; };
  const fijarScroll = y => window.scrollTo(0, Math.round(y));
  const cursor = (x, y, clic) => { cur.style.left = x + "px"; cur.style.top = y + "px"; cur.style.opacity = x == null ? 0 : 1; cur.classList.toggle("clic", !!clic); };
  const ocultarCursor = () => { cur.style.opacity = 0; };
  const centroDe = n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const lerp = (a, b, u) => a + (b - a) * u;

  const cfg = P.reel_cfg || {}, porEsp = cfg.segundos_por_espacio || 4.5, maxEsp = cfg.max_espacios || 4;
  const seg = [];
  const agrega = (dur, f) => seg.push({ dur, f });
  const desplazar = (de, a, dur) => agrega(dur, u => { visorFuera(); fijarScroll(lerp(topDe(de), topDe(a), suave(u))); ocultarCursor(); });
  const visorFuera = () => { if (actual !== -1) cerrarVisor(); };

  agrega(3.2, u => { visorFuera(); fijarScroll(0); ocultarCursor(); });
  desplazar("portada", "proyecto", 1.3);
  agrega(3.0, u => { visorFuera(); fijarScroll(topDe("proyecto") + 60 * u); ocultarCursor(); });

  const recorrido = navegables.slice(0, maxEsp);
  if (niveles.length && recorrido.length) {
    desplazar("proyecto", "plantas", 1.3);
    const primero = recorrido[0];
    agrega(2.2, u => {
      visorFuera(); fijarScroll(topDe("plantas"));
      const nv = niveles.find(n => n.indice === primero.nivel); if (nv && nivelActivo !== nv) verNivel(nv);
      const p = document.querySelector(`#plantaLienzo .punto[data-id="${primero.id}"]`);
      const [x1, y1] = p ? centroDe(p) : [innerWidth / 2, innerHeight / 2];
      const k = suave(Math.min(1, u / .8));
      cursor(lerp(innerWidth * .78, x1, k), lerp(innerHeight * .8, y1, k), u > .85);
      if (p) p.classList.toggle("activo", u > .5);
    });
  }
  recorrido.forEach((e, i) => {
    agrega(porEsp, async u => {
      ocultarCursor();
      const idx = espacios.indexOf(e);
      if (actual !== idx) await abrirVisor(idx);
      if (pano.modo === "pano") { pano.yaw = -0.35 + 1.1 * u; pano.pitch = -0.04; } else { pano.yaw = -0.25 + 0.5 * u; pano.zoom = u; }
      pano.dibujar();
    });
  });
  desplazar(niveles.length && recorrido.length ? "plantas" : "proyecto", "exterior", 1.3);
  agrega(F.noche ? 4.2 : 2.6, u => {
    visorFuera(); fijarScroll(topDe("exterior") + (F.noche ? 0 : 120 * u));
    if (F.noche) {
      const x = u < .45 ? lerp(.5, .08, suave(u / .45)) : lerp(.08, .92, suave((u - .45) / .55));
      comparar(x); const r = $("compara").getBoundingClientRect(); cursor(r.left + r.width * x, r.top + r.height * .5 + 30, true);
    } else ocultarCursor();
  });
  desplazar("exterior", "nosotros", 1.3);
  agrega(2.6, u => { visorFuera(); fijarScroll(topDe("nosotros") + 40 * u); ocultarCursor(); });
  desplazar("nosotros", "contacto", 1.3);
  agrega(3.6, u => {
    visorFuera(); fijarScroll(topDe("contacto"));
    const [bx, by] = centroDe($("btnWa")); const k = suave(Math.min(1, u / .6));
    cursor(lerp(innerWidth * .8, bx, k), lerp(innerHeight * .85, by, k), u > .7);
  });

  const total = seg.reduce((s, x) => s + x.dur, 0);
  const listo = Promise.all([document.fonts ? document.fonts.ready : 0,
    ...[P.portada, ...(P.mosaico || []), F.dia, F.noche, ...recorrido.map(e => e.imagen)].filter(Boolean)
      .map(src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; }))]);
  window.reel = {
    duracion: total, listo,
    async frame(t) {
      let acc = 0;
      for (const s of seg) {
        if (t < acc + s.dur || s === seg[seg.length - 1]) { await s.f(Math.min(1, Math.max(0, (t - acc) / s.dur))); break; }
        acc += s.dur;
      }
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return true;
    }
  };
})();
