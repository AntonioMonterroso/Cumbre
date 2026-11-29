import * as THREE from "three";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";

const V2 = (x, y) => new THREE.Vector2(x, y);
const NEGRO = "#1a1b1e";
const ROSA = "#f08fb8";
const NOCHE = "#1b2340";

function acento(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  if ((hsl.h > 0.88 || hsl.h < 0.02) && hsl.s > 0.4 && hsl.l > 0.55) return NOCHE;
  return ROSA;
}

function claro(hex) {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.45;
}

const M = {
  tela: (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.35), ...extra }),
  plastico: (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4, ...extra }),
  pintura: (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.25, ...extra }),
  goma: (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, clearcoat: 0.15, ...extra }),
  metal: (color = "#c9ccd1", extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 1, ...extra }),
  hierro: (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0.45, clearcoat: 0.3, ...extra })
};

function rr(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function ext(shape, depth, bevel, seg = 5) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 28 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

function malla(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function anillo(rIn, rOut, alto, segs = 72) {
  const b = (rOut - rIn) * 0.5;
  const pts = [V2(rIn, -alto / 2 + b), V2(rIn + b * 0.3, -alto / 2), V2(rOut - b * 0.3, -alto / 2), V2(rOut, -alto / 2 + b), V2(rOut, alto / 2 - b), V2(rOut - b * 0.3, alto / 2), V2(rIn + b * 0.3, alto / 2), V2(rIn, alto / 2 - b), V2(rIn, -alto / 2 + b)];
  return new THREE.LatheGeometry(pts, segs);
}

function botella(color) {
  const g = new THREE.Group();
  const pts = [V2(0, 0), V2(0.27, 0), V2(0.31, 0.015), V2(0.335, 0.06), V2(0.34, 0.14), V2(0.34, 1.12), V2(0.33, 1.2), V2(0.29, 1.28), V2(0.235, 1.33), V2(0.225, 1.38), V2(0, 1.38)];
  g.add(malla(new THREE.LatheGeometry(pts, 80), M.pintura(color)));
  g.add(malla(anillo(0.337, 0.346, 0.07), M.pintura(claro(color) ? NEGRO : "#e6e1d6"), 0, 0.98));
  g.add(malla(new THREE.CylinderGeometry(0.235, 0.24, 0.2, 48), M.plastico(NEGRO), 0, 1.47));
  g.add(malla(new THREE.CylinderGeometry(0.2, 0.235, 0.04, 48), M.plastico(NEGRO), 0, 1.59));
  const asa = malla(new THREE.TorusGeometry(0.12, 0.032, 16, 40, Math.PI), M.plastico(NEGRO), 0, 1.6);
  g.add(asa);
  return g;
}

function shaker(color) {
  const g = new THREE.Group();
  const pts = [V2(0, 0), V2(0.28, 0), V2(0.31, 0.03), V2(0.36, 1.0), V2(0.36, 1.05), V2(0, 1.05)];
  g.add(malla(new THREE.LatheGeometry(pts, 72), M.plastico(color, { roughness: 0.3 })));
  for (let i = 0; i < 5; i++) g.add(malla(new THREE.BoxGeometry(0.06, 0.008, 0.01), M.plastico(claro(color) ? NEGRO : "#f2f2ef"), 0.08, 0.35 + i * 0.12, 0.33 + i * 0.006));
  g.add(malla(new THREE.CylinderGeometry(0.37, 0.37, 0.2, 60), M.plastico(NEGRO), 0, 1.15));
  g.add(malla(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 32), M.plastico(acento(color)), 0.12, 1.31));
  return g;
}

function calceta(color, forma = "media") {
  const g = new THREE.Group();
  const H = forma === "larga" ? 1.45 : forma === "tobillera" ? 0.6 : 1.0;
  const w = 0.42;
  const s = new THREE.Shape();
  s.moveTo(0, H);
  s.lineTo(0, 0.33);
  s.bezierCurveTo(0, 0.05, 0.1, -0.02, 0.32, -0.02);
  s.lineTo(0.84, -0.02);
  s.bezierCurveTo(1.09, -0.02, 1.11, 0.31, 0.87, 0.33);
  s.lineTo(0.56, 0.35);
  s.bezierCurveTo(0.45, 0.36, w, 0.44, w, 0.6);
  s.lineTo(w, H);
  s.closePath();
  g.add(malla(ext(s, 0.1, 0.07, 6), M.tela(color)));
  const ac = acento(color);
  const puno = forma === "tobillera" ? 0.1 : 0.2;
  g.add(malla(ext(rr(w, puno, 0.02), 0.1, 0.074, 4), M.tela(claro(color) ? color : color), w / 2, H - puno / 2));
  if (forma !== "tobillera") {
    g.add(malla(ext(rr(w, 0.045, 0.01), 0.1, 0.073, 3), M.tela(ac), w / 2, H - puno - 0.08));
    g.add(malla(ext(rr(w, 0.045, 0.01), 0.1, 0.073, 3), M.tela(ac), w / 2, H - puno - 0.17));
  }
  const p = new THREE.Shape();
  p.moveTo(0.78, -0.02);
  p.lineTo(0.84, -0.02);
  p.bezierCurveTo(1.09, -0.02, 1.11, 0.31, 0.87, 0.33);
  p.lineTo(0.78, 0.335);
  p.closePath();
  g.add(malla(ext(p, 0.1, 0.073, 5), M.tela(ac)));
  const t = new THREE.Shape();
  t.moveTo(0, 0.3);
  t.bezierCurveTo(0, 0.05, 0.1, -0.02, 0.3, -0.02);
  t.lineTo(0.3, 0.14);
  t.bezierCurveTo(0.17, 0.14, 0.1, 0.2, 0.1, 0.3);
  t.closePath();
  g.add(malla(ext(t, 0.1, 0.073, 5), M.tela(ac)));
  return g;
}

function guante(color) {
  const g = new THREE.Group();
  const tela = M.tela(color);
  g.add(malla(ext(rr(0.74, 0.72, 0.16), 0.12, 0.08), tela, 0, 0.1));
  const xs = [-0.27, -0.09, 0.09, 0.27];
  const hs = [0.2, 0.26, 0.25, 0.2];
  xs.forEach((x, i) => g.add(malla(ext(rr(0.15, hs[i], 0.07), 0.1, 0.07), tela, x, 0.46 + hs[i] / 2 - 0.08)));
  const pulgar = malla(ext(rr(0.17, 0.32, 0.08), 0.1, 0.07), tela, -0.46, 0.12);
  pulgar.rotation.z = 0.75;
  g.add(pulgar);
  g.add(malla(ext(rr(0.8, 0.22, 0.08), 0.13, 0.085), M.tela(NEGRO), 0, -0.34));
  g.add(malla(ext(rr(0.3, 0.16, 0.06), 0.14, 0.086), M.goma(acento(color)), 0.2, -0.34, 0.012));
  g.add(malla(ext(rr(0.5, 0.06, 0.03), 0.13, 0.084), M.goma(acento(color)), 0, 0.36));
  return g;
}

function banda(color) {
  const g = new THREE.Group();
  const a = malla(anillo(0.5, 0.535, 0.24, 120), M.goma(color, { roughness: 0.5 }));
  a.scale.set(1, 1, 0.72);
  a.rotation.x = Math.PI / 2;
  g.add(a);
  return g;
}

function cinturon(color) {
  const g = new THREE.Group();
  const cinta = malla(new THREE.LatheGeometry([V2(0.6, -0.08), V2(0.625, -0.08), V2(0.625, 0.08), V2(0.6, 0.08), V2(0.6, -0.08)], 96, Math.PI * 0.22, Math.PI * 1.56), M.tela(NEGRO));
  cinta.rotation.y = Math.PI * 0.5;
  g.add(cinta);
  const bolsa = malla(ext(rr(0.68, 0.3, 0.12), 0.12, 0.06), M.tela(color), 0, 0, 0.66);
  g.add(bolsa);
  g.add(malla(new THREE.BoxGeometry(0.6, 0.014, 0.012), M.metal("#2b2c30"), 0, 0.07, 0.785));
  g.add(malla(new THREE.BoxGeometry(0.34, 0.035, 0.006), new THREE.MeshStandardMaterial({ color: "#d9dce0", roughness: 0.2, metalness: 0.9 }), -0.08, -0.06, 0.785));
  g.add(malla(new THREE.BoxGeometry(0.06, 0.045, 0.02), M.plastico(acento(color)), 0.3, 0.07, 0.79));
  const hebilla = malla(ext(rr(0.13, 0.16, 0.03), 0.04, 0.02), M.plastico(NEGRO), 0, 0, -0.62);
  g.add(hebilla);
  g.rotation.x = 0.35;
  return g;
}

function lentes(color) {
  const g = new THREE.Group();
  const espejo = new THREE.MeshPhysicalMaterial({ color: "#c9a8ff", metalness: 1, roughness: 0.06, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 520] });
  const lente = malla(new THREE.SphereGeometry(0.62, 96, 32, Math.PI * 0.5 - 0.95, 1.9, Math.PI * 0.5 - 0.22, 0.46), espejo);
  lente.scale.set(1, 1, 0.9);
  g.add(lente);
  const marco = malla(new THREE.SphereGeometry(0.635, 96, 8, Math.PI * 0.5 - 0.97, 1.94, Math.PI * 0.5 - 0.29, 0.08), M.plastico(color));
  marco.scale.set(1, 1, 0.9);
  g.add(marco);
  for (const lado of [-1, 1]) {
    const brazo = malla(ext(rr(0.62, 0.05, 0.025), 0.02, 0.012), M.plastico(color));
    brazo.rotation.y = lado * Math.PI / 2;
    brazo.position.set(lado * 0.5, 0.08, -0.08);
    g.add(brazo);
    const punta = malla(ext(rr(0.18, 0.055, 0.027), 0.022, 0.012), M.goma(NEGRO));
    punta.rotation.y = lado * Math.PI / 2;
    punta.position.set(lado * 0.505, 0.075, -0.33);
    g.add(punta);
  }
  g.rotation.y = 0.5;
  return g;
}

function gorra(color) {
  const g = new THREE.Group();
  const corona = malla(new THREE.SphereGeometry(0.5, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), M.tela(color, { side: THREE.DoubleSide }));
  corona.scale.set(1, 0.78, 1.06);
  g.add(corona);
  const v = new THREE.Shape();
  v.absellipse(0, 0, 0.46, 0.36, Math.PI, Math.PI * 2, false);
  v.absellipse(0, -0.02, 0.44, 0.06, 0, Math.PI, true);
  const visera = malla(ext(v, 0.012, 0.012, 3), M.tela(color));
  visera.rotation.x = -Math.PI / 2 + 0.12;
  visera.position.set(0, 0.03, 0.42);
  g.add(visera);
  g.add(malla(new THREE.SphereGeometry(0.045, 20, 12), M.tela(color), 0, 0.39));
  const logo = malla(ext(rr(0.18, 0.08, 0.02), 0.01, 0.01), M.goma(acento(color)), 0, 0.22, 0.47);
  logo.rotation.x = -0.45;
  g.add(logo);
  return g;
}

function munequera(color) {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.28, 0], [0.32, -0.1]]) {
    const a = malla(anillo(0.3, 0.4, 0.42), M.tela(color));
    a.position.set(x, 0, z);
    a.rotation.x = 1.25;
    a.rotation.z = x * 0.6;
    g.add(a);
    const r = malla(anillo(0.4, 0.402, 0.06), M.tela(acento(color)));
    r.position.copy(a.position);
    r.rotation.copy(a.rotation);
    g.add(r);
  }
  return g;
}

function mancuerna(color) {
  const g = new THREE.Group();
  const goma = M.goma(color, { roughness: 0.72 });
  for (const lado of [-1, 1]) {
    const cab = malla(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 6), goma, lado * 0.52);
    cab.rotation.z = Math.PI / 2;
    g.add(cab);
    const tapa = malla(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 32), M.metal(), lado * 0.695);
    tapa.rotation.z = Math.PI / 2;
    g.add(tapa);
    const collar = malla(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32), M.metal(), lado * 0.33);
    collar.rotation.z = Math.PI / 2;
    g.add(collar);
  }
  const mango = malla(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 32), M.metal("#b9bcc2", { roughness: 0.45 }));
  mango.rotation.z = Math.PI / 2;
  g.add(mango);
  g.rotation.y = 0.5;
  return g;
}

function pesa(color) {
  const g = new THREE.Group();
  const mat = M.hierro(color);
  const cuerpo = malla(new THREE.SphereGeometry(0.5, 64, 48), mat, 0, 0.5);
  cuerpo.scale.set(1, 0.94, 1);
  g.add(cuerpo);
  g.add(malla(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 48), mat, 0, 0.04));
  g.add(malla(new THREE.TorusGeometry(0.3, 0.075, 24, 64, Math.PI), mat, 0, 1.12));
  for (const lado of [-1, 1]) {
    const poste = malla(new THREE.CylinderGeometry(0.078, 0.09, 0.28, 24), mat, lado * 0.3, 1.0);
    g.add(poste);
  }
  const placa = malla(ext(rr(0.22, 0.12, 0.03), 0.01, 0.01), M.metal("#d6d8dc"), 0, 0.55, 0.49);
  g.add(placa);
  return g;
}

function cuerda(color) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 2.2;
    pts.push(new THREE.Vector3(Math.sin(a) * (0.45 - t * 0.1), 0.05 + Math.sin(t * Math.PI) * 0.06, Math.cos(a) * (0.32 - t * 0.05) + (t - 0.5) * 0.5));
  }
  const curva = new THREE.CatmullRomCurve3(pts);
  g.add(malla(new THREE.TubeGeometry(curva, 220, 0.014, 10, false), M.goma(NEGRO, { roughness: 0.4 })));
  const extremos = [pts[0], pts[pts.length - 1]];
  extremos.forEach((p, i) => {
    const m = new THREE.Group();
    m.add(malla(new THREE.CylinderGeometry(0.05, 0.055, 0.36, 32), M.goma(color, { roughness: 0.55 })));
    m.add(malla(new THREE.CylinderGeometry(0.058, 0.058, 0.05, 32), M.metal(), 0, 0.2));
    m.position.copy(p);
    m.position.y += 0.05;
    m.rotation.z = Math.PI / 2 + (i ? 0.4 : -0.3);
    m.rotation.y = i ? 0.8 : -0.5;
    g.add(m);
  });
  return g;
}

let texBultos = null;
function bultos() {
  if (texBultos) return texBultos;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const gr = x.createRadialGradient(i * 32 + 16, j * 32 + 16, 2, i * 32 + 16, j * 32 + 16, 15);
    gr.addColorStop(0, "#fff");
    gr.addColorStop(1, "#000");
    x.fillStyle = gr;
    if ((i + j) % 2 === 0) x.fillRect(i * 32, j * 32, 32, 32);
    else x.fillRect(i * 32 + 8, j * 32 + 8, 16, 16);
  }
  texBultos = new THREE.CanvasTexture(c);
  texBultos.wrapS = texBultos.wrapT = THREE.RepeatWrapping;
  texBultos.repeat.set(6, 3);
  return texBultos;
}

function rodillo(color) {
  const g = new THREE.Group();
  const r = malla(new THREE.CylinderGeometry(0.32, 0.32, 1.2, 72, 1), M.goma(color, { roughness: 0.85, bumpMap: bultos(), bumpScale: 3 }));
  r.rotation.z = Math.PI / 2;
  g.add(r);
  for (const lado of [-1, 1]) {
    const tapa = malla(anillo(0.12, 0.322, 0.02), M.goma(NEGRO), lado * 0.605);
    tapa.rotation.z = Math.PI / 2;
    g.add(tapa);
  }
  g.rotation.y = 0.45;
  return g;
}

function toalla(color) {
  const g = new THREE.Group();
  const tela = M.tela(color);
  [0, 1, 2].forEach(i => {
    const capa = malla(ext(rr(1.0, 0.12, 0.06), 0.62, 0.05), tela, i * 0.02, i * 0.17, 0);
    g.add(capa);
  });
  const borde = malla(ext(rr(1.02, 0.03, 0.012), 0.64, 0.02), M.tela(acento(color)), 0.04, 0.3, 0);
  g.add(borde);
  g.add(malla(ext(rr(0.12, 0.09, 0.02), 0.005, 0.005), M.goma(NEGRO), 0.36, 0.38, 0.34));
  g.rotation.y = 0.5;
  return g;
}

const FABRICA = { botella, shaker, calceta, guante, banda, cinturon, lentes, gorra, munequera, mancuerna, pesa, cuerda, rodillo, toalla };
export const TIPOS = Object.keys(FABRICA);
export const NOMBRES_TIPO = { botella: "Botella", shaker: "Shaker", calceta: "Calceta", guante: "Guante", banda: "Banda", cinturon: "Cinturón", lentes: "Lentes", gorra: "Gorra", munequera: "Muñequera", mancuerna: "Mancuerna", pesa: "Pesa rusa", cuerda: "Cuerda", rodillo: "Rodillo", toalla: "Toalla" };

export function crear(tipo, color = NEGRO, forma, medida = 1.2) {
  const f = FABRICA[tipo] || botella;
  const crudo = f(color, forma);
  const caja = new THREE.Box3().setFromObject(crudo);
  const tam = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const esc = medida / Math.max(tam.x, tam.y, tam.z);
  crudo.position.sub(centro.multiplyScalar(1));
  const g = new THREE.Group();
  const pivote = new THREE.Group();
  pivote.add(crudo);
  pivote.scale.setScalar(esc);
  g.add(pivote);
  g.userData.alto = tam.y * esc;
  g.userData.tipo = tipo;
  return g;
}

export function liberar(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
  });
}

const POSE = {
  botella: [0.12, -0.5, -0.12], shaker: [0.15, -0.4, 0], calceta: [0.05, -0.45, 0.1], guante: [0.2, -0.35, 0.05], banda: [0.5, 0.3, 0],
  cinturon: [0.1, -0.45, 0], lentes: [0.15, -0.3, 0], gorra: [0.32, -0.6, 0], munequera: [0.1, 0.2, 0], mancuerna: [0.35, 0.1, 0.05],
  pesa: [0.15, -0.5, 0], cuerda: [0.7, 0.2, 0], rodillo: [0.3, 0.2, 0.05], toalla: [0.4, -0.2, 0]
};
export const pose = tipo => POSE[tipo] || [0.2, -0.4, 0];

let estudio = null;
const LADO = 640;
function prepararEstudio() {
  if (estudio) return estudio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(LADO, LADO, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.75;
  const luz = new THREE.DirectionalLight("#fff6ec", 2.4);
  luz.position.set(2.2, 4, 3);
  luz.castShadow = true;
  luz.shadow.mapSize.set(1024, 1024);
  luz.shadow.camera.left = luz.shadow.camera.bottom = -1.4;
  luz.shadow.camera.right = luz.shadow.camera.top = 1.4;
  luz.shadow.radius = 6;
  luz.shadow.bias = -0.0005;
  scene.add(luz);
  const rel = new THREE.DirectionalLight("#ffd2b8", 0.9);
  rel.position.set(-3, 1.5, -2);
  scene.add(rel);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.16 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  scene.add(piso);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  cam.position.set(0, 0.55, 3.25);
  cam.lookAt(0, 0.02, 0);
  estudio = { renderer, scene, cam, piso };
  return estudio;
}

const cache = new Map();
export function miniatura(tipo, color, forma) {
  const k = tipo + "|" + color + "|" + (forma || "");
  if (cache.has(k)) return cache.get(k);
  try {
    const e = prepararEstudio();
    const m = crear(tipo, color, forma, 1.25);
    const [rx, ry, rz] = pose(tipo);
    m.rotation.set(rx, ry, rz);
    m.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(m);
    m.position.y -= caja.min.y;
    e.piso.position.y = 0;
    e.scene.add(m);
    const alto = caja.max.y - caja.min.y;
    e.cam.position.set(0, 0.45 + alto * 0.35, 3.2);
    e.cam.lookAt(0, alto * 0.46, 0);
    e.renderer.render(e.scene, e.cam);
    const url = e.renderer.domElement.toDataURL("image/webp", 0.9);
    e.scene.remove(m);
    liberar(m);
    cache.set(k, url);
    return url;
  } catch (err) {
    return null;
  }
}

const giros = new Map();
export const CUADROS_GIRO = 9;
export function giro(tipo, color, forma, arco = 0.55) {
  const k = tipo + "|" + color + "|" + (forma || "");
  if (giros.has(k)) return giros.get(k);
  const pr = new Promise(ok => {
    try {
      const e = prepararEstudio();
      const m = crear(tipo, color, forma, 1.25);
      const [rx, ry, rz] = pose(tipo);
      m.rotation.set(rx, ry, rz);
      m.updateMatrixWorld(true);
      const caja = new THREE.Box3().setFromObject(m);
      m.position.y -= caja.min.y;
      const g = new THREE.Group();
      g.add(m);
      e.scene.add(g);
      const alto = caja.max.y - caja.min.y;
      e.cam.position.set(0, 0.45 + alto * 0.35, 3.2);
      e.cam.lookAt(0, alto * 0.46, 0);
      const tira = document.createElement("canvas");
      tira.width = LADO * CUADROS_GIRO;
      tira.height = LADO;
      const ctx = tira.getContext("2d");
      for (let i = 0; i < CUADROS_GIRO; i++) {
        g.rotation.y = -arco + (2 * arco * i) / (CUADROS_GIRO - 1);
        e.renderer.render(e.scene, e.cam);
        ctx.drawImage(e.renderer.domElement, i * LADO, 0);
      }
      e.scene.remove(g);
      liberar(m);
      tira.toBlob(b => ok(b ? URL.createObjectURL(b) : null), "image/webp", 0.86);
    } catch (err) { ok(null); }
  });
  giros.set(k, pr);
  return pr;
}

export function hayWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) { return false; }
}

export function visor(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const luz = new THREE.DirectionalLight("#fff6ec", 2.2);
  luz.position.set(2, 4, 3);
  luz.castShadow = true;
  luz.shadow.mapSize.set(1024, 1024);
  luz.shadow.radius = 8;
  luz.shadow.camera.left = luz.shadow.camera.bottom = -1.5;
  luz.shadow.camera.right = luz.shadow.camera.top = 1.5;
  scene.add(luz);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.14 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  scene.add(piso);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  let modelo = null, giro = 0, vel = 0.004, arrastre = null, base = [0, 0, 0], vivo = true, raf = 0;
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function poner(tipo, color, forma) {
    if (modelo) { scene.remove(modelo); liberar(modelo); }
    modelo = crear(tipo, color, forma, 1.3);
    base = pose(tipo);
    modelo.rotation.set(base[0], base[1] + giro, base[2]);
    modelo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(modelo);
    modelo.position.y -= caja.min.y - 0.02;
    const alto = caja.max.y - caja.min.y;
    cam.position.set(0, 0.5 + alto * 0.35, 3.3);
    cam.lookAt(0, alto * 0.48, 0);
    scene.add(modelo);
  }

  function medir() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / r.height;
    cam.updateProjectionMatrix();
  }

  canvas.addEventListener("pointerdown", e => { arrastre = { x: e.clientX, g: giro }; canvas.setPointerCapture(e.pointerId); vel = 0; });
  canvas.addEventListener("pointermove", e => {
    if (!arrastre) return;
    const n = arrastre.g + (e.clientX - arrastre.x) * 0.012;
    vel = n - giro;
    giro = n;
  });
  const soltar = () => { arrastre = null; };
  canvas.addEventListener("pointerup", soltar);
  canvas.addEventListener("pointercancel", soltar);

  function cuadro() {
    if (!vivo) return;
    raf = requestAnimationFrame(cuadro);
    if (!arrastre) {
      vel += ((reducir ? 0 : 0.004) - vel) * 0.03;
      giro += vel;
    }
    if (modelo) modelo.rotation.y = base[1] + giro;
    renderer.render(scene, cam);
  }
  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  medir();
  cuadro();

  return {
    poner,
    detener() { vivo = false; cancelAnimationFrame(raf); },
    seguir() { if (!vivo) { vivo = true; cuadro(); } },
    destruir() { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); if (modelo) liberar(modelo); renderer.dispose(); renderer.forceContextLoss(); }
  };
}

export { THREE, RoomEnvironment, acento };
