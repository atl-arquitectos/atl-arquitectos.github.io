/* Experiencia ATL — arma la página con window.PROYECTO y window.DESPACHO (datos.js). */
(function () {
  const P = window.PROYECTO, D = window.DESPACHO;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const REEL = new URLSearchParams(location.search).has("reel");
  if (REEL) { document.body.classList.add("reel"); document.documentElement.style.scrollBehavior = "auto"; }

  document.title = `${P.nombre} — ${D.nombre}`;
  const espacios = P.espacios || [], niveles = (P.niveles || []).filter(n => n.svg);
  if (!niveles.length) {
    // Sin plantas: los espacios se recorren desde tarjetas y el botón de portada abre el primero
    document.querySelectorAll('.nav-links [data-si="niveles"], #plantas').forEach(e => e.remove());
    const conImg = espacios.filter(e => e.imagen);
    const btn = $("btnRecorrer");
    if (conImg.length) {
      btn.href = "#espacios"; btn.onclick = ev => { ev.preventDefault(); abrirVisor(espacios.indexOf(conImg[0])); };
      const sec = el("section", "bloque", `<div class="caja"><div class="section-label">Recorrido</div><h2>Los espacios</h2><div class="galeria" id="tarjetas"></div></div>`);
      sec.id = "espacios"; sec.className = "bloque"; $("exterior").before(sec);
      conImg.forEach(e => { const d = el("div", "tarjeta", `<span>${esc(e.nombre)}${e.pano ? " · 360°" : ""}</span>`);
        d.style.backgroundImage = `url("${e.miniatura || e.imagen}")`; d.onclick = () => abrirVisor(espacios.indexOf(e)); $("tarjetas").appendChild(d); });
    } else btn.remove();
  }

  /* ---------- PORTADA ---------- */
  $("portadaImg").style.backgroundImage = `url("${P.portada}")`;
  $("portadaCeja").textContent = P.ubicacion || "Proyecto";
  $("titulo").textContent = P.nombre;
  $("lema").textContent = P.lema || "";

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
      p.onclick = () => abrirVisor(espacios.indexOf(e));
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
  function verNivel(n) {
    nivelActivo = n;
    const lienzo = $("plantaLienzo"); lienzo.innerHTML = "";
    const caja = plantaSVG(n, false); lienzo.appendChild(caja); ajustar(caja, lienzo);
    $("plantaNombre").textContent = n.nombre; $("plantaCota").textContent = n.cotaTxt || "";
    [...$("niveles").children].forEach(b => b.classList.toggle("activo", +b.dataset.i === n.indice));
    const ul = $("lista"); ul.innerHTML = "";
    espacios.filter(e => e.nivel === n.indice).forEach(e => ul.appendChild(itemLista(e)));
  }
  function itemLista(e) {
    const li = el("li", "", `<i style="background-image:url('${e.miniatura || ""}')"></i><div><b>${esc(e.nombre)}</b><small>${e.pano ? "Recorrido 360°" : e.imagen ? "Vista" : "Próximamente"}${e.area ? " · " + e.area + " m²" : ""}</small></div>`);
    li.dataset.id = e.id; li.onclick = () => abrirVisor(espacios.indexOf(e)); return li;
  }
  if (niveles.length) {
    niveles.forEach((n, i) => {
      const b = el("button", "", `<b>${String(i + 1).padStart(2, "0")}</b>${esc(n.nombre)}`);
      b.dataset.i = n.indice; b.onclick = () => verNivel(n); $("niveles").appendChild(b);
    });
    verNivel(niveles.find(n => espacios.some(e => e.nivel === n.indice)) || niveles[0]);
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
    return pano.cargar(e.imagen, !!e.pano);
  }
  function cerrarVisor() { visor.classList.remove("abierto"); visor.setAttribute("aria-hidden", "true"); actual = -1; }
  function mover(d) { const k = navegables.indexOf(espacios[actual]); const sig = navegables[(k + d + navegables.length) % navegables.length]; abrirVisor(espacios.indexOf(sig)); }
  $("visorCerrar").onclick = cerrarVisor; $("visorPrev").onclick = () => mover(-1); $("visorNext").onclick = () => mover(1);
  addEventListener("keydown", e => { if (actual < 0) return; if (e.key === "Escape") cerrarVisor(); if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); });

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
  (P.galeria || []).forEach(src => {
    const d = el("div"); d.style.backgroundImage = `url("${src}")`;
    d.onclick = () => { actual = -2; visor.classList.add("abierto"); $("visorNombre").textContent = P.nombre; $("visorNivel").textContent = "Galería"; $("visorTexto").textContent = ""; $("visorPista").textContent = ""; $("visorMini").innerHTML = ""; $("visorLista").innerHTML = ""; pano.cargar(src, false); };
    $("galeria").appendChild(d);
  });

  /* ---------- NOSOTROS / CONTACTO ---------- */
  $("nosTitulo").textContent = D.nosotros_titulo; $("nosTexto").textContent = D.nosotros_texto; $("frase").textContent = `“${D.frase}”`;
  if (D.nosotros_foto) $("nosFoto").style.backgroundImage = `url("${D.nosotros_foto}")`; else $("nosFoto").innerHTML = '<img src="assets/img/atl-logo-white.png" alt="ATL arquitectos">';
  (D.servicios || []).forEach(s => $("servicios").appendChild(el("li", "", esc(s))));
  const wa = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Hola, vi el proyecto ${P.nombre} y me gustaría cotizar el mío.`)}`;
  $("btnWa").href = wa;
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

  agrega(3.2, u => { visorFuera(); fijarScroll(0); $("portadaImg").style.transform = `scale(${1 + .07 * u})`; ocultarCursor(); });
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
