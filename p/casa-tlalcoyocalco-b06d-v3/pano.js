/* Visor 360° propio (WebGL, sin librerías ni internet).
   Pano(contenedor).cargar(url, esPano) → Promise.  Si no es panorama o WebGL falla,
   muestra la imagen fija con un zoom lento. */
(function () {
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fov,asp;
  void main(){float k=tan(fov*.5);vec3 d=normalize(vec3(v.x*k*asp,v.y*k,-1.));
  float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);
  float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
  float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));
  vec2 c=vec2(fract(lon/6.2831853+.5),.5-lat/3.1415927);gl_FragColor=texture2D(t,c);}`;

  function Pano(caja) {
    this.caja = caja; this.yaw = 0; this.pitch = 0; this.fov = 1.45; this.modo = null;
    this.auto = 0.0006; this._ultimo = performance.now();
    this._arrastre(); this._bucle();
  }

  Pano.prototype._gl = function () {
    if (this.gl) return this.gl;
    const cv = document.createElement("canvas");
    const gl = cv.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) return null;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ["yaw", "pitch", "fov", "asp"].forEach(n => this.u[n] = gl.getUniformLocation(pr, n));
    this.tex = gl.createTexture();
    this.cv = cv; this.gl = gl; return gl;
  };

  Pano.prototype.cargar = function (url, esPano) {
    this.yaw = this.yawInicial || 0; this.pitch = 0; this.zoom = 0; this.yawInicial = 0;
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        this.caja.innerHTML = "";
        if (esPano) {
          try {
            const gl = this._gl();
            if (!gl) throw new Error("sin WebGL");
            gl.bindTexture(gl.TEXTURE_2D, this.tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
            [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE));
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            this.caja.appendChild(this.cv); this.modo = "pano"; this.dibujar(); return res("pano");
          } catch (e) { /* abierto como archivo local o sin WebGL → imagen fija */ }
        }
        const d = document.createElement("div"); d.className = "visor-plano";
        d.style.backgroundImage = `url("${url}")`; this.caja.appendChild(d);
        this.plano = d; this.modo = "plano"; this.dibujar(); res("plano");
      };
      img.onerror = () => res(null);
      img.src = url;
    });
  };

  Pano.prototype.dibujar = function () {
    if (this.modo === "pano") {
      const gl = this.gl, cv = this.cv, r = Math.min(devicePixelRatio || 1, 2);
      const w = this.caja.clientWidth * r, h = this.caja.clientHeight * r;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(this.u.yaw, this.yaw); gl.uniform1f(this.u.pitch, this.pitch);
      gl.uniform1f(this.u.fov, this.fov); gl.uniform1f(this.u.asp, w / h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (this.alDibujar) this.alDibujar();
    } else if (this.modo === "plano") {
      // "mirar alrededor" en una imagen fija = desplazar + zoom suave
      const z = 1.08 + (this.zoom || 0) * 0.12;
      this.plano.style.transform = `scale(${z}) translateX(${(-this.yaw * 8).toFixed(2)}%)`;
    }
  };

  /* Dónde cae en pantalla una dirección del panorama (lon/lat en radianes). */
  Pano.prototype.proyectar = function (lon, lat) {
    const W = this.caja.clientWidth, H = this.caja.clientHeight;
    let x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = -Math.cos(lat) * Math.cos(lon);
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    [x, z] = [x * cy - z * sy, x * sy + z * cy];
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    if (z > -0.05) return null;
    const k = Math.tan(this.fov / 2), a = W / H;
    return [(x / -z / (k * a) + 1) / 2 * W, (1 - y / -z / k) / 2 * H];
  };

  /* Mueve la cámara con suavidad: animar({yaw, pitch, fov}, ms) → Promise */
  Pano.prototype.animar = function (fin, ms) {
    const ini = { yaw: this.yaw, pitch: this.pitch, fov: this.fov };
    if (fin.yaw != null) { let d = fin.yaw - ini.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); fin = Object.assign({}, fin, { yaw: ini.yaw + d }); }
    this.quieto = true; const t0 = performance.now();
    return new Promise(res => {
      const paso = ahora => {
        const u = Math.min(1, (ahora - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        for (const k in fin) this[k] = ini[k] + (fin[k] - ini[k]) * e;
        this.dibujar(); u < 1 ? requestAnimationFrame(paso) : res();
      };
      requestAnimationFrame(paso);
    });
  };

  Pano.prototype._bucle = function () {
    const paso = ahora => {
      const dt = ahora - this._ultimo; this._ultimo = ahora;
      if (!this.quieto && !this.arrastrando && this.modo && !document.body.classList.contains("reel")) {
        if (this.modo === "pano") this.yaw += this.auto * dt;
        else { this.zoom = Math.min(1, (this.zoom || 0) + dt / 9000); }
        this.dibujar();
      }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  Pano.prototype._arrastre = function () {
    let x0, y0, yaw0, pit0;
    const ini = e => { const p = e.touches ? e.touches[0] : e; this.arrastrando = true; this.quieto = true; x0 = p.clientX; y0 = p.clientY; yaw0 = this.yaw; pit0 = this.pitch; };
    const mov = e => {
      if (!this.arrastrando) return; const p = e.touches ? e.touches[0] : e;
      const k = this.fov / this.caja.clientHeight;
      this.yaw = yaw0 - (p.clientX - x0) * k;
      if (this.modo === "pano") this.pitch = Math.max(-1.3, Math.min(1.3, pit0 + (p.clientY - y0) * k));
      else this.yaw = Math.max(-0.5, Math.min(0.5, this.yaw));
      this.dibujar();
    };
    const fin = () => { this.arrastrando = false; };
    this.caja.addEventListener("mousedown", ini); addEventListener("mousemove", mov); addEventListener("mouseup", fin);
    this.caja.addEventListener("touchstart", ini, { passive: true }); addEventListener("touchmove", mov, { passive: true }); addEventListener("touchend", fin);
    this.caja.addEventListener("wheel", e => { if (this.modo !== "pano") return; e.preventDefault(); this.fov = Math.max(.6, Math.min(1.9, this.fov + e.deltaY * .001)); this.dibujar(); }, { passive: false });
  };

  window.Pano = Pano;
})();
