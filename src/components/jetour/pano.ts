/* ══════════════════════════════════════════════════════════════
   САЛОНЫ ПАНОРАМ — equirectangular (2:1) зургийг WebGL-ээр харуулна.

   Эх: CHERY сайтын `components/showroom/pano.ts` (ижил компанийн код).
   Хамааралгүй: бүтэн дэлгэцийн нэг гурвалжин + фрагмент шейдер — three.js
   мэт сан нэмэхгүй (CLAUDE.md: dependency нэмэхгүй).

   · Зөвхөн өөрчлөгдөхөд зурна (байнгын rAF гогцоо БИШ).
   · Хүрэлцэх дэлгэц: энгийн горимд босоо шудралт хуудсыг гүйлгэнэ.
     Түгжээтэй салонд босоо болон хэвтээ чиглэлд панорамыг эргүүлнэ.
   · WebGL байхгүй бол зургийг хавтгайгаар, хэвтээ гүйлгэж харуулна.
   ══════════════════════════════════════════════════════════════ */

export type Pano = {
  maxTextureSize: number;
  load(url: string): void;
  setYaw(deg: number): void;
  resize(): void;
  destroy(): void;
};

type Opts = {
  onYaw?(deg: number): void;
  onReady(): void;
  onProgress?(value: number): void;
  onError?(): void;
  onDrag?(): void;
  reduced: boolean;
  touchTilt?: boolean;
  initialPitch?: number;
};

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision highp float;
uniform sampler2D tex; uniform vec2 res, tsz; uniform float yaw, pitch, fov;
const float PI = 3.141592653589793;
/* Catmull-Rom (9 дээж): зураг дэлгэцэнд томордог тул энгийн шугаман
   дээж бүдгэрүүлнэ — энэ нь ирмэгийг хурц хадгална. */
vec4 crisp(vec2 uv){
  vec2 sp = uv * tsz;
  vec2 t1 = floor(sp - 0.5) + 0.5;
  vec2 f = sp - t1;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 a = (t1 - 1.0) / tsz, b = (t1 + w2 / w12) / tsz, c = (t1 + 2.0) / tsz;
  vec4 r = texture2D(tex, vec2(a.x, a.y)) * w0.x * w0.y + texture2D(tex, vec2(b.x, a.y)) * w12.x * w0.y + texture2D(tex, vec2(c.x, a.y)) * w3.x * w0.y;
  r += texture2D(tex, vec2(a.x, b.y)) * w0.x * w12.y + texture2D(tex, vec2(b.x, b.y)) * w12.x * w12.y + texture2D(tex, vec2(c.x, b.y)) * w3.x * w12.y;
  r += texture2D(tex, vec2(a.x, c.y)) * w0.x * w3.y + texture2D(tex, vec2(b.x, c.y)) * w12.x * w3.y + texture2D(tex, vec2(c.x, c.y)) * w3.x * w3.y;
  return clamp(r, 0.0, 1.0);
}
void main(){
  vec2 q = (gl_FragCoord.xy / res - 0.5) * 2.0;
  float t = tan(fov * 0.5);
  vec3 d = normalize(vec3(q.x * t * res.x / res.y, q.y * t, -1.0));
  float c = cos(pitch), s = sin(pitch);
  d = vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c);
  float lon = atan(d.x, -d.z) + yaw;
  float lat = asin(clamp(d.y, -1.0, 1.0));
  vec4 sampleColor = crisp(vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI));
  gl_FragColor = vec4(mix(vec3(0.955), sampleColor.rgb, sampleColor.a), 1.0);
}`;

const RAD = Math.PI / 180;
/** Босоо харах өнцөг — хэвтээ нь ~110° байхаар тайзны харьцаанаас.
 *  Босоо утсанд 92°-аар хязгаарлана (цааш бол ирмэг сунана). */
const fovFor = (w: number, h: number) =>
  Math.min(92 * RAD, Math.max(60 * RAD, 2 * Math.atan(Math.tan(55 * RAD) / (w / Math.max(1, h)))));
const PITCH_MAX = 38 * RAD;
const PITCH_REST = -0.06;

export function createPano(canvas: HTMLCanvasElement, opts: Opts): Pano {
  let yaw = 0;
  let pitch = opts.initialPitch === undefined ? PITCH_REST : opts.initialPitch * RAD;
  let raf = 0;
  let spin = 0;
  let img: HTMLImageElement | null = null;
  let want = "";
  let loaded = "";
  let dead = false;
  let request: XMLHttpRequest | null = null;

  const gl = (canvas.getContext("webgl2", { antialias: false, alpha: false }) ||
    canvas.getContext("webgl", { antialias: false, alpha: false })) as WebGLRenderingContext | null;
  const gl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  const maxTextureSize: number = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096;
  let u: Record<string, WebGLUniformLocation | null> = {};
  let ok = false;
  let tw = 1, th = 1;

  function setup() {
    if (!gl) return;
    const sh = (type: number, srcText: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, srcText);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    u = {};
    for (const n of ["res", "tsz", "yaw", "pitch", "fov"]) u[n] = gl.getUniformLocation(prog, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    ok = true;
  }

  function upload() {
    if (!gl || !ok || !img) return;
    // GPU-ийн хязгаарыг хүндэтгэнэ; WebGL1-д давтагдах текстур 2-ын зэрэгт байх ёстой.
    let source: TexImageSource = img;
    tw = img.naturalWidth;
    th = img.naturalHeight;
    if (!gl2 || Math.max(tw, th) > maxTextureSize) {
      const scale = Math.min(1, maxTextureSize / Math.max(tw, th));
      tw = gl2 ? Math.round(tw * scale) : 2 ** Math.floor(Math.log2(tw * scale));
      th = gl2 ? Math.round(th * scale) : 2 ** Math.floor(Math.log2(th * scale));
      const c = document.createElement("canvas");
      c.width = tw;
      c.height = th;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      source = c;
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function draw() {
    raf = 0;
    if (dead || !img) return;
    if (gl && ok) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.yaw, yaw);
      gl.uniform1f(u.pitch, pitch);
      gl.uniform2f(u.tsz, tw, th);
      gl.uniform1f(u.fov, fovFor(canvas.width, canvas.height));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    /* WebGL-гүй: хавтгай зураг, хэвтээ гүйнэ. */
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const k = (canvas.height / img.naturalHeight) * 1.6;
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    const y = (canvas.height - h) / 2 + pitch / Math.PI * h;
    let x = canvas.width / 2 - w / 2 - (yaw / (2 * Math.PI)) * w;
    x = ((x % w) + w) % w - w;
    for (; x < canvas.width; x += w) ctx.drawImage(img, x, y, w, h);
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  const deg = () => (((yaw / RAD) % 360) + 360) % 360;

  /* ---------- Чирэх ---------- */
  let on = false, id = -1, lx = 0, ly = 0, lt = 0, v = 0;
  const perPx = () => fovFor(canvas.clientWidth, canvas.clientHeight) / Math.max(1, canvas.clientHeight);
  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelAnimationFrame(spin);
    on = true; id = e.pointerId; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; v = 0;
    canvas.setPointerCapture(id);
    canvas.setAttribute("data-dragging", "");
    opts.onDrag?.();
  };
  const move = (e: PointerEvent) => {
    if (!on || e.pointerId !== id) return;
    const dx = e.clientX - lx;
    const dt = Math.max(1, e.timeStamp - lt);
    /* Зургийг «барьж» чирнэ: баруун тийш чирэхэд зүүн тал харагдана. */
    yaw -= dx * perPx();
    if (e.pointerType !== "touch" || opts.touchTilt) {
      pitch = Math.min(PITCH_MAX, Math.max(-PITCH_MAX, pitch + (e.clientY - ly) * perPx()));
    }
    v = v * 0.7 + (-dx * perPx() / dt) * 0.3;
    lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    opts.onYaw?.(deg());
    schedule();
  };
  const up = (e: PointerEvent) => {
    if (!on || e.pointerId !== id) return;
    on = false;
    canvas.removeAttribute("data-dragging");
    if (opts.reduced || Math.abs(v) < 0.0004 || e.timeStamp - lt > 80) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(32, now - last);
      last = now;
      yaw += v * dt;
      v *= Math.pow(0.994, dt);
      opts.onYaw?.(deg());
      schedule();
      if (Math.abs(v) > 0.0002) spin = requestAnimationFrame(step);
    };
    spin = requestAnimationFrame(step);
  };
  const lost = (e: Event) => { e.preventDefault(); ok = false; };
  const restored = () => { setup(); upload(); schedule(); };

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  setup();

  return {
    maxTextureSize,
    load(url) {
      if (url === want) {
        if (url === loaded) opts.onReady();
        return;
      }
      want = url;
      request?.abort();
      const xhr = new XMLHttpRequest();
      request = xhr;
      xhr.open("GET", url);
      xhr.responseType = "blob";
      xhr.timeout = 45000;
      const fail = () => { if (!dead && want === url) { want = ""; opts.onError?.(); } };
      xhr.onprogress = event => {
        if (!dead && want === url && event.lengthComputable) opts.onProgress?.(Math.max(1, Math.min(95, Math.floor(event.loaded / event.total * 95))));
      };
      xhr.onerror = xhr.ontimeout = fail;
      xhr.onload = () => {
        if (dead || want !== url) return;
        if (xhr.status < 200 || xhr.status >= 300) { fail(); return; }
        const blob = URL.createObjectURL(xhr.response);
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          const decoded = im.decode ? im.decode() : Promise.resolve();
          decoded.then(() => {
            if (dead || want !== url) return;
            img = im; loaded = url; upload(); schedule(); opts.onProgress?.(100); opts.onReady();
          }, fail).finally(() => URL.revokeObjectURL(blob));
        };
        im.onerror = () => { URL.revokeObjectURL(blob); fail(); };
        im.src = blob;
      };
      xhr.send();
    },
    setYaw(d) {
      cancelAnimationFrame(spin);
      yaw = d * RAD;
      schedule();
    },
    resize: schedule,
    destroy() {
      dead = true;
      request?.abort();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(spin);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    },
  };
}
