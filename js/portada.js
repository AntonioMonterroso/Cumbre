import { THREE, RoomEnvironment, crear, liberar } from "./modelos.js";

const lerp = (a, b, t) => a + (b - a) * t;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = t => t * t * t * (t * (t * 6 - 15) + 10);

function lienzo(w, h, dibujar) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function concreto() {
  const t = lienzo(512, 512, (g, w, h) => {
    g.fillStyle = "#232a3d"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const v = Math.random() < 0.5 ? "255,255,255" : "0,0,0";
      gr.addColorStop(0, `rgba(${v},0.05)`); gr.addColorStop(1, `rgba(${v},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.08})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

function madera() {
  const t = lienzo(1024, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#b4824f"); gr.addColorStop(0.5, "#c4935f"); gr.addColorStop(1, "#a9784a");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${Math.random() < 0.6 ? "90,55,25" : "235,200,150"},${0.05 + Math.random() * 0.12})`;
      g.lineWidth = 0.6 + Math.random() * 1.8;
      g.beginPath();
      const y0 = Math.random() * h;
      g.moveTo(0, y0);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.006 + i) * 5 + Math.sin(x * 0.03 + i * 3) * 1.2);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function puerta(n) {
  return lienzo(512, 1408, (g0) => {
    g0.scale(2, 2);
    const g = g0, w = 256, h = 704;
    g.fillStyle = "#222b45"; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "rgba(255,255,255,0.04)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.12)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = 46 + i * 22;
      g.fillStyle = "#0d1222"; g.beginPath(); g.roundRect(48, y, w - 96, 9, 4.5); g.fill();
      g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(52, y + 10, w - 104, 1.5);
    }
    for (let i = 0; i < 6; i++) {
      const y = h - 170 + i * 22;
      g.fillStyle = "#101114"; g.beginPath(); g.roundRect(48, y, w - 96, 9, 4.5); g.fill();
    }
    g.fillStyle = "#d9d6cf"; g.beginPath(); g.roundRect(w / 2 - 34, 210, 68, 40, 4); g.fill();
    g.fillStyle = "#1a1b1e"; g.font = "800 26px Archivo, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(n).padStart(2, "0"), w / 2, 231);
    g.fillStyle = "#15171a"; g.beginPath(); g.roundRect(w - 52, 330, 16, 70, 6); g.fill();
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(w - 50, 332, 3, 66);
  });
}

export function iniciar({ canvas, seccion, etiquetas, productos, alProgreso, poca }) {
  const movil = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)").matches;
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  let escala = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(escala);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0f1f");
  scene.fog = new THREE.Fog("#0a0f1f", 7, 15);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.28;

  scene.add(new THREE.HemisphereLight("#8fa3e0", "#0a0f1f", 0.55));
  const foco = new THREE.SpotLight("#eef2ff", 95, 12, 0.62, 0.75, 1.6);
  foco.position.set(0.4, 5.2, 1.8);
  foco.target.position.set(0, 0.4, 0);
  foco.castShadow = true;
  foco.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  foco.shadow.bias = -0.0004;
  foco.shadow.radius = 5;
  scene.add(foco, foco.target);
  const rosa = new THREE.PointLight("#ff8fc0", 18, 7, 1.6);
  rosa.position.set(-2.6, 1.6, -0.9);
  scene.add(rosa);
  const fria = new THREE.PointLight("#8fb6ff", 11, 7, 1.6);
  fria.position.set(2.8, 1.2, -0.6);
  scene.add(fria);
  const frente = new THREE.DirectionalLight("#ffffff", 0.55);
  frente.position.set(0, 2, 6);
  scene.add(frente);

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: concreto(), roughness: 0.82, metalness: 0.05 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  scene.add(piso);

  const pared = new THREE.Group();
  const nCasilleros = 9;
  const ancho = 0.8;
  for (let i = 0; i < nCasilleros; i++) {
    const x = (i - (nCasilleros - 1) / 2) * (ancho + 0.025);
    const mat = new THREE.MeshPhysicalMaterial({ map: puerta(i + 11), roughness: 0.5, metalness: 0.35, clearcoat: 0.25 });
    const c = new THREE.Mesh(new THREE.BoxGeometry(ancho, 2.3, 0.5), [new THREE.MeshStandardMaterial({ color: "#1a2238", roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: "#1a2238", roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: "#1a2238" }), new THREE.MeshStandardMaterial({ color: "#1a2238" }), mat, new THREE.MeshStandardMaterial({ color: "#1a2238" })]);
    c.position.set(x, 1.15 + 0.12, -1.7);
    c.castShadow = c.receiveShadow = true;
    pared.add(c);
  }
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(nCasilleros * (ancho + 0.025) + 0.1, 0.12, 0.46), new THREE.MeshStandardMaterial({ color: "#0e1427", roughness: 0.7 }));
  zocalo.position.set(0, 0.06, -1.68);
  pared.add(zocalo);
  const cornisa = new THREE.Mesh(new THREE.BoxGeometry(nCasilleros * (ancho + 0.025) + 0.2, 0.1, 0.62), new THREE.MeshStandardMaterial({ color: "#111830", roughness: 0.6 }));
  cornisa.position.set(0, 2.47, -1.64);
  pared.add(cornisa);
  const led = new THREE.Mesh(new THREE.BoxGeometry(nCasilleros * (ancho + 0.025), 0.018, 0.02), new THREE.MeshBasicMaterial({ color: "#ff9cc8" }));
  led.position.set(0, 2.415, -1.33);
  pared.add(led);
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ color: "#10162a", roughness: 0.95 }));
  muro.position.set(0, 4, -1.96);
  pared.add(muro);
  scene.add(pared);

  const banca = new THREE.Group();
  const tex = madera();
  const matMadera = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const ALTO = 0.48;
  for (const z of [-0.17, 0, 0.17]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 0.15), matMadera);
    t.position.set(0, ALTO - 0.025, z);
    t.castShadow = t.receiveShadow = true;
    banca.add(t);
  }
  const matPata = new THREE.MeshStandardMaterial({ color: "#2b3450", roughness: 0.35, metalness: 0.9 });
  for (const x of [-1.45, 1.45]) {
    for (const z of [-0.2, 0.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, ALTO - 0.05, 0.05), matPata);
      p.position.set(x, (ALTO - 0.05) / 2, z);
      p.castShadow = true;
      banca.add(p);
    }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.45), matPata);
    tr.position.set(x, ALTO - 0.075, 0);
    banca.add(tr);
  }
  scene.add(banca);

  const ACOSTAR = { calceta: [-Math.PI / 2, 0, -0.25], guante: [-Math.PI / 2, 0, 0.2], banda: [0, 0, 0], botella: [0, 0.5, Math.PI / 2], cinturon: [0.2, -0.2, 0], lentes: [-0.2, 0, 0] };
  const TAM = { botella: 0.66, guante: 0.5, calceta: 0.6, cinturon: 0.5, lentes: 0.46, banda: 0.42 };
  const BANDA_ACOSTADA = [-Math.PI / 2, 0, 0];
  const piezas = productos.map((pr, i) => {
    const obj = crear(pr.tipo, pr.color, pr.forma, (TAM[pr.tipo] || 0.55) * (movil ? 1.05 : 1));
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(obj);
    const n = productos.length;
    const x = (i - (n - 1) / 2) * (movil ? 0.5 : 0.56);
    const r = pr.tipo === "banda" ? BANDA_ACOSTADA : (ACOSTAR[pr.tipo] || [0, 0, 0]);
    const qB = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r));
    obj.quaternion.copy(qB);
    obj.position.set(0, 0, 0);
    obj.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(obj);
    const B = new THREE.Vector3(x, ALTO - caja.min.y + 0.002, (i % 2 ? 0.04 : -0.04));
    const disperso = movil
      ? [[-0.75, 2.15, 0.6], [0.7, 2.35, 0.3], [-0.2, 1.75, 1.2], [0.55, 1.45, 1.0], [-0.85, 1.25, 0.9], [0.1, 2.7, -0.2]]
      : [[-0.85, 2.05, 0.7], [0.75, 2.45, 0.1], [-0.05, 2.85, -0.4], [0.35, 1.35, 1.1], [1.35, 1.6, 0.3], [-1.25, 1.25, 0.9]];
    const A = new THREE.Vector3(...disperso[i % disperso.length]);
    const qA = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 + i * 0.7, i * 1.3, 0.2 - i * 0.5));
    return { obj, A, B, qA, qB, fase: i * 1.7, id: pr.id };
  });

  const cam = new THREE.PerspectiveCamera(movil ? 46 : 36, 1, 0.1, 60);
  const CAM = movil
    ? [{ p: [0, 1.75, 5.6], m: [0, 1.6, 0] }, { p: [0, 2.5, 6.6], m: [0, 0.75, 0] }, { p: [0.5, 6.5, -0.01], m: [0.5, 0.45, -0.35] }]
    : [{ p: [0, 1.55, 5.0], m: [0, 1.5, 0] }, { p: [0, 1.95, 4.3], m: [0, 0.7, 0] }, { p: [0, 3.35, 1.85], m: [0, 0.45, 0.05] }];
  const vp = new THREE.Vector3(), vm = new THREE.Vector3();
  const ARRIBA_M = new THREE.Vector3(-1, 0.0001, 0);
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!movil) addEventListener("pointermove", e => { raton.x = e.clientX / innerWidth - 0.5; raton.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  const marcas = piezas.map(() => null);
  if (etiquetas) [...etiquetas.children].forEach((el, i) => { marcas[i] = el; });

  function medir() {
    const r = canvas.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / r.height;
    cam.updateProjectionMatrix();
  }

  function progreso() {
    const r = seccion.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total > 0 ? lim(-r.top / total) : 0;
  }

  let visible = true, vivo = true, raf = 0, t0 = performance.now(), pSuave = progreso();
  const tiempos = [];
  let bajado = 0;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && vivo) bucle(); }, { rootMargin: "100px" });
  io.observe(seccion);

  const v = new THREE.Vector3();
  function cuadro(now) {
    const t = (now - t0) / 1000;
    const p = progreso();
    const dt = Math.min(0.25, Math.max(0, (now - (cuadro.ult || now)) / 1000));
    cuadro.ult = now;
    pSuave += (p - pSuave) * (reducir || dt > 0.2 ? 1 : 1 - Math.exp(-dt * 7.5));
    const q = pSuave;
    if (alProgreso) alProgreso(q);

    let cp, cm;
    if (q < 0.1) { cp = CAM[0].p; cm = CAM[0].m; vp.set(...cp); vm.set(...cm); }
    else if (q < 0.55) {
      const k = suave(lim((q - 0.1) / 0.45));
      vp.set(...CAM[0].p).lerp(new THREE.Vector3(...CAM[1].p), k);
      vm.set(...CAM[0].m).lerp(new THREE.Vector3(...CAM[1].m), k);
    } else {
      const k = suave(lim((q - 0.55) / 0.27));
      vp.set(...CAM[1].p).lerp(new THREE.Vector3(...CAM[2].p), k);
      vm.set(...CAM[1].m).lerp(new THREE.Vector3(...CAM[2].m), k);
    }
    if (movil) { const k = suave(lim((q - 0.55) / 0.27)); cam.up.set(0, 1, 0).lerp(ARRIBA_M, k).normalize(); }
    raton.sx += (raton.x - raton.sx) * 0.05;
    raton.sy += (raton.y - raton.sy) * 0.05;
    const influjo = 1 - lim(q / 0.5);
    vp.x += raton.sx * 0.6 * influjo;
    vp.y -= raton.sy * 0.3 * influjo;
    const kC = suave(lim((q - 0.55) / 0.27));
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    let ox = 0, oy = 0, lejos = 1;
    if (movil) {
      const fy = Math.min(0.56, 470 / h);
      oy = -(fy / 2) * h * (1 - kC);
      lejos = 1 + 0.3 * (1 - kC);
    } else {
      const f = Math.min(0.44, 620 / w);
      ox = -(f / 2) * w;
      lejos = (1 / (1 - f * 0.78)) * (1 + 0.32 * kC);
    }
    vp.sub(vm).multiplyScalar(lejos).add(vm);
    cam.setViewOffset(w, h, ox, oy, w, h);
    cam.position.copy(vp);
    cam.lookAt(vm);

    piezas.forEach((pz, i) => {
      const l = suave(lim((q - 0.12 - i * 0.035) / 0.34));
      const flota = reducir ? 0 : (1 - l);
      const ax = pz.A.x, ay = pz.A.y + Math.sin(t * 1.1 + pz.fase) * 0.06 * flota, az = pz.A.z;
      pz.obj.position.set(lerp(ax, pz.B.x, l), lerp(ay, pz.B.y, l) + Math.sin(Math.PI * l) * 0.35, lerp(az, pz.B.z, l));
      const giroA = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 0.4 + pz.fase) * 0.25 * flota, t * 0.35 * flota + pz.fase, 0));
      const qa = pz.qA.clone().multiply(giroA);
      pz.obj.quaternion.slerpQuaternions(qa, pz.qB, l);
      const el = marcas[i];
      if (el) {
        const alLado = movil && kC > 0.5;
        v.copy(pz.obj.position);
        if (alLado) v.z -= 0.3; else v.y += 0.22;
        v.project(cam);
        const op = lim((q - 0.6) / 0.12);
        el.classList.toggle("lado", alLado);
        el.style.transform = `translate(${(v.x * 0.5 + 0.5) * canvas.clientWidth}px, ${(-v.y * 0.5 + 0.5) * canvas.clientHeight}px) ${alLado ? "translate(0, -50%)" : "translate(-50%, -100%)"}`;
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op > 0.01 ? "visible" : "hidden";
      }
    });

    led.material.color.setHSL(0.93, 1, 0.78 + Math.sin(t * 2) * 0.02);
    renderer.render(scene, cam);

    tiempos.push(now);
    if (tiempos.length > 90) {
      const dt = (now - tiempos.shift()) / 90;
      if (dt > 26 && bajado < 2 && t > 4) {
        bajado++;
        escala = Math.max(0.75, escala * 0.8);
        renderer.setPixelRatio(escala);
        medir();
        tiempos.length = 0;
      }
    }
  }

  function bucle() {
    cancelAnimationFrame(raf);
    const f = now => {
      if (!vivo || !visible) return;
      raf = requestAnimationFrame(f);
      cuadro(now);
    };
    raf = requestAnimationFrame(f);
  }

  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  medir();
  renderer.compile(scene, cam);
  cuadro(performance.now());
  bucle();

  function destruir() {
    vivo = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    piezas.forEach(p => liberar(p.obj));
    renderer.dispose();
    renderer.forceContextLoss();
  }
  addEventListener("pagehide", destruir, { once: true });
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); vivo = false; canvas.dispatchEvent(new CustomEvent("cmb-3d-perdido", { bubbles: true })); });

  return { destruir };
}
