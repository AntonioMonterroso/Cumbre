const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { Q, esc } = CMB;
const GEO = window.CMB_GEO;
const ico = (n, extra = "") => `<svg class="icono" ${extra}><use href="#i-${n}"/></svg>`;
const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const leerLocal = (k, d) => { try { const x = localStorage.getItem(k); return x ? JSON.parse(x) : d; } catch (e) { return d; } };

let carrito = leerLocal("cumbre.carrito", []);
let favs = leerLocal("cumbre.favs", []);
let vistos = leerLocal("cumbre.vistos", []);
let calcAbierta = false;
const estrellas = (n, tam = 14) => `<span class="estrellas" role="img" aria-label="${n.toFixed(1)} de 5 estrellas">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= Math.round(n) ? "on" : ""}" style="width:${tam}px;height:${tam}px" aria-hidden="true"><use href="#i-estrella"/></svg>`).join("")}</span>`;
let cupon = leerLocal("cumbre.cupon", "");
const filtro = { cat: "", texto: "", tallas: new Set(), colores: new Set(), max: null, orden: "destacados" };
let lenis = null;

const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#e8e5de"/></svg>');
const esUnsplash = url => /images\.unsplash\.com/.test(url || "");
function fotoTam(url, w) {
  if (!url) return placeholder;
  if (!esUnsplash(url)) return url;
  return url.replace(/([?&])w=\d+/, "$1w=" + w).replace(/([?&])h=\d+/, "$1h=" + w);
}
function imagenDe(p, color, w = 400) { return p && p.foto ? fotoTam(p.foto, w) : placeholder; }
function srcsetDe(p) { return p && esUnsplash(p.foto) ? [400, 600, 800, 1000, 1300, 1600].map(w => fotoTam(p.foto, w).replace(/([?&])q=\d+/, "$1q=82") + " " + w + "w").join(", ") : ""; }
function encolar(img, p, tam = "(max-width: 640px) 64vw, (max-width: 1100px) 42vw, 380px") {
  const ss = srcsetDe(p);
  if (ss) { img.srcset = ss; img.sizes = tam; }
  img.decoding = "async";
  img.onload = () => img.classList.add("listo");
  img.src = imagenDe(p, null, 600);
  if (img.complete && img.naturalWidth) img.classList.add("listo");
}

const mov = { obj: 0, act: 0, raf: 0 };
function moverFotos(v) {
  mov.obj = Math.max(-1, Math.min(1, v));
  if (!mov.raf) mov.raf = requestAnimationFrame(pasoMov);
}
function pasoMov() {
  mov.raf = 0;
  mov.act += (mov.obj - mov.act) * 0.12;
  $("#rejilla").style.setProperty("--px", mov.act.toFixed(3));
  if (Math.abs(mov.obj - mov.act) > 0.002) mov.raf = requestAnimationFrame(pasoMov);
}
if (!reducir) {
  addEventListener("deviceorientation", e => {
    if (e.gamma == null) return;
    const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const v = ang === 90 ? e.beta : ang === -90 || ang === 270 ? -e.beta : e.gamma;
    moverFotos(v / 22);
  });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) $("#tienda").addEventListener("pointermove", e => moverFotos((e.clientX / innerWidth) * 2 - 1), { passive: true });
  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
    const pedir = () => { DeviceOrientationEvent.requestPermission().catch(() => {}); };
    document.addEventListener("touchend", pedir, { once: true });
  }
}

const ioRevelar = !reducir && "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add("visto");
  ioRevelar.unobserve(en.target);
}), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
function revelar(els, paso = 70, cada = 4, clase = "revelar") {
  if (!ioRevelar) return;
  [...els].forEach((el, i) => {
    if (el.classList.contains("visto")) return;
    el.classList.add(clase);
    el.style.setProperty("--d", (i % cada) * paso + "ms");
    ioRevelar.observe(el);
  });
}

function palabras(el) {
  if (!ioRevelar || !el || el.dataset.palabras) return;
  el.dataset.palabras = "1";
  let n = 0;
  const envolver = nodo => { const a = document.createElement("span"); a.className = "pal"; const b = document.createElement("span"); b.style.setProperty("--i", n++); a.append(b); b.append(nodo); return a; };
  [...el.childNodes].forEach(nodo => {
    if (nodo.nodeType === 3) {
      const partes = nodo.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      partes.forEach(t => { if (!t) return; if (/^\s+$/.test(t)) frag.append(document.createTextNode(" ")); else frag.append(envolver(document.createTextNode(t))); });
      nodo.replaceWith(frag);
    } else if (nodo.nodeType === 1) {
      const sitio = document.createElement("span");
      nodo.replaceWith(sitio);
      sitio.replaceWith(envolver(nodo));
    }
  });
  el.classList.add("palabras");
  ioRevelar.observe(el);
}

const finoPuntero = matchMedia("(hover: hover) and (pointer: fine)").matches;
function magnetizar(els) {
  if (reducir || !finoPuntero) return;
  els.forEach(b => {
    if (b.dataset.magnetico) return;
    b.dataset.magnetico = "1";
    b.classList.add("magnetico");
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      b.classList.add("siguiendo");
      b.style.translate = `${(x * 12).toFixed(1)}px ${(y * 10).toFixed(1)}px`;
    });
    b.addEventListener("pointerleave", () => { b.classList.remove("siguiendo"); b.style.translate = "0 0"; });
  });
}
function inclinar(raiz) {
  if (reducir || !finoPuntero) return;
  raiz.addEventListener("pointermove", e => {
    const f = e.target.closest(".tarjeta-foto");
    if (!f) return;
    const r = f.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    f.classList.add("inclinando");
    f.style.setProperty("--ry", ((x - 0.5) * 9).toFixed(2) + "deg");
    f.style.setProperty("--rx", (-(y - 0.5) * 7).toFixed(2) + "deg");
    f.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    f.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  });
  raiz.addEventListener("pointerout", e => {
    const f = e.target.closest(".tarjeta-foto");
    if (!f || f.contains(e.relatedTarget)) return;
    f.classList.remove("inclinando");
    f.style.setProperty("--rx", "0deg");
    f.style.setProperty("--ry", "0deg");
  });
}

const capasMov = { lista: [], raf: 0 };
function registrarCapas() {
  if (reducir) return;
  capasMov.lista = [
    ...$$(".portada-foto img").map(el => ({ el, f: 0.12, prop: "py" })),
    ...$$("#lista-categorias .cat img").map(el => ({ el, f: 0.04, prop: "py" })),
    ...$$("[data-franja]").map(el => ({ el, f: Number(el.dataset.franja), prop: "franja" }))
  ];
  moverCapas();
}
function moverCapas() {
  if (capasMov.raf) return;
  capasMov.raf = requestAnimationFrame(() => {
    capasMov.raf = 0;
    const ih = innerHeight;
    for (const c of capasMov.lista) {
      const r = c.el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > ih + 100) continue;
      const centro = r.top + r.height / 2 - ih / 2;
      if (c.prop === "py") c.el.style.setProperty("--py", (-centro * c.f).toFixed(1) + "px");
      else {
        const avance = (ih - r.top) / (ih + r.height);
        const ancho = c.el.scrollWidth - c.el.parentElement.clientWidth;
        const x = c.f < 0 ? -avance * ancho * 0.55 : -ancho * 0.55 + avance * ancho * 0.55;
        c.el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }
    }
  });
}
if (!reducir) { addEventListener("scroll", moverCapas, { passive: true }); addEventListener("resize", moverCapas); }

function aviso(texto, { img, accion, fn, tipo, ms = 3600 } = {}) {
  const el = document.createElement("div");
  el.className = "aviso" + (tipo ? " " + tipo : "");
  el.innerHTML = (img ? `<img src="${img}" alt="">` : "") + `<span>${texto}</span>` + (accion ? `<button class="accion">${esc(accion)}</button>` : "");
  if (accion) el.querySelector(".accion").onclick = () => { fn && fn(); quitar(); };
  $("#avisos").append(el);
  const quitar = () => { el.classList.add("sale"); setTimeout(() => el.remove(), 230); };
  setTimeout(quitar, ms);
}

const capas = [];
function abrirCapa(el, { fondo = true, alCerrar } = {}) {
  if (capas.some(c => c.el === el)) return;
  capas.push({ el, alCerrar, foco: document.activeElement });
  el.classList.add("abierto");
  el.setAttribute("aria-hidden", "false");
  if (el.classList.contains("cajon") && !reducir) { el.classList.add("entrando"); clearTimeout(el._entra); el._entra = setTimeout(() => el.classList.remove("entrando"), 900); }
  if (fondo) $("#fondo").classList.add("abierto");
  document.body.classList.add("bloqueado");
  if (lenis) lenis.stop();
  $("#wa").classList.add("oculto");
  setTimeout(() => { const f = el.querySelector("[data-enfoque]") || el.querySelector("button, a, input, select, textarea"); f && f.focus({ preventScroll: true }); }, 60);
}
function cerrarCapa(el) {
  const i = el ? capas.findIndex(c => c.el === el) : capas.length - 1;
  if (i < 0) return;
  const [c] = capas.splice(i, 1);
  c.el.classList.remove("abierto");
  c.el.setAttribute("aria-hidden", "true");
  if (c.alCerrar) c.alCerrar();
  if (!capas.length) {
    $("#fondo").classList.remove("abierto");
    document.body.classList.remove("bloqueado");
    if (lenis) lenis.start();
    $("#wa").classList.remove("oculto");
  } else if (!capas.some(x => x.el.classList.contains("cajon") || x.el.classList.contains("ficha") || x.el.classList.contains("dialogo"))) {
    $("#fondo").classList.remove("abierto");
  }
  if (c.foco && c.foco.focus) c.foco.focus({ preventScroll: true });
}
$("#fondo").addEventListener("click", () => cerrarCapa());
document.addEventListener("keydown", e => { if (e.key === "Escape" && capas.length) cerrarCapa(); });
document.addEventListener("click", e => {
  const b = e.target.closest("[data-cerrar]");
  if (b) cerrarCapa(b.closest(".cajon, .ficha, .dialogo, .pago"));
});

function irA(destino) {
  const el = typeof destino === "string" ? $(destino) : destino;
  if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY - 84;
  if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: reducir ? "auto" : "smooth" });
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const h = a.getAttribute("href");
  e.preventDefault();
  barraQuieta = performance.now() + 1600;
  if (a.closest(".menu-movil")) { a.classList.add("toca"); setTimeout(() => a.classList.remove("toca"), 460); }
  cerrarMenu();
  if (h === "#") return irA(document.body);
  irA(h);
});

let barraQuieta = 0;
function cerrarMenu() {
  $("#menu-movil").classList.remove("abierto");
  $("#velo-menu").classList.remove("abierto");
  $("#abrir-menu").setAttribute("aria-expanded", "false");
  if (!capas.length) $("#wa").classList.remove("oculto");
}
$("#abrir-menu").addEventListener("click", () => {
  const m = $("#menu-movil");
  const ab = !m.classList.contains("abierto");
  m.classList.toggle("abierto", ab);
  $("#velo-menu").classList.toggle("abierto", ab);
  $("#abrir-menu").setAttribute("aria-expanded", String(ab));
  if (ab) $("#wa").classList.add("oculto"); else if (!capas.length) $("#wa").classList.remove("oculto");
});
$("#velo-menu").addEventListener("click", cerrarMenu);
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#menu-movil").classList.contains("abierto")) { cerrarMenu(); $("#abrir-menu").focus(); } });
$("#abrir-busqueda").addEventListener("click", () => { irA("#tienda"); setTimeout(() => $("#buscar").focus({ preventScroll: true }), 700); });

function guardarCarrito() {
  guardarLocal("cumbre.carrito", carrito);
  guardarLocal("cumbre.cupon", cupon);
  pintarContador();
  pintarCarrito();
  pintarKit();
}
function piezas() { return carrito.reduce((a, x) => a + x.cant, 0); }
function enCarrito(id, color, talla) { const x = carrito.find(c => c.id === id && c.color === color && c.talla === talla); return x ? x.cant : 0; }
function pintarContador() {
  const c = $("#contador");
  const n = piezas();
  c.textContent = n;
  c.classList.toggle("vacio", !n);
  c.classList.remove("salta");
  void c.offsetWidth;
  if (n) c.classList.add("salta");
}

function volar(origen) {
  if (reducir || !origen || !origen.isConnected) return;
  const r = origen.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
  const boton = $("#abrir-carrito");
  const d = boton.getBoundingClientRect();
  const c = document.createElement("img");
  c.src = origen.currentSrc || origen.src;
  c.alt = "";
  c.className = "vuelo";
  c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  document.body.append(c);
  const dx = d.left + d.width / 2 - (r.left + r.width / 2);
  const dy = d.top + d.height / 2 - (r.top + r.height / 2);
  const e = 28 / r.width;
  const a = c.animate([
    { transform: "translate(0, 0) scale(1)", opacity: 1, borderRadius: "14px" },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(${((1 + e) / 2).toFixed(3)})`, opacity: 1, borderRadius: "40px", offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(${e.toFixed(3)})`, opacity: 0.3, borderRadius: "999px" }
  ], { duration: 850, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
  a.onfinish = () => {
    c.remove();
    boton.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  };
}

function agregar(id, color, talla, cant = 1, silencio = false, origen = null) {
  const p = CMB.producto(id);
  const hay = CMB.disponible(p, color, talla) - enCarrito(id, color, talla);
  if (hay < cant) {
    aviso(hay > 0 ? `Solo quedan ${hay + enCarrito(id, color, talla)} de esa talla.` : "Esa combinación se agotó.", { tipo: "mal" });
    return false;
  }
  const x = carrito.find(c => c.id === id && c.color === color && c.talla === talla);
  if (x) x.cant += cant; else carrito.push({ id, color, talla, cant });
  ultimaClave = id + "|" + color + "|" + talla;
  guardarCarrito();
  CMB.evento("agregar", { id });
  compraHecha = false;
  if (origen) volar(origen);
  if (!silencio) aviso(`<b>${esc(p.nombre)}</b> en tu canasta`, { img: imagenDe(p, color), accion: "Ver canasta", fn: abrirCarrito });
  return true;
}

function primeraVariante(p) {
  const tallas = p.tallas.slice().sort((a, b) => (b === "M") - (a === "M"));
  for (const c of p.colores) for (const t of tallas) if (CMB.disponible(p, c.n, t) - enCarrito(p.id, c.n, t) > 0) return { color: c.n, talla: t };
  return null;
}

function pintarCategorias() {
  const extra = (CMB.contenido || {}).categorias || {};
  const cats = CMB.categorias.map(c => ({ ...c, frase: (extra[c.id] && extra[c.id].frase) || c.frase, foto: extra[c.id] && extra[c.id].foto ? (/^https?:/.test(extra[c.id].foto) ? extra[c.id].foto : FOTO_U(extra[c.id].foto) + "?auto=format&fit=crop&w=1100&h=1300&q=80") : c.foto }));
  $("#lista-categorias").innerHTML = cats.map(c => {
    const n = CMB.productos.filter(p => p.activo && p.cat === c.id).length;
    return `<button class="cat" data-cat="${c.id}"><span class="cuantos">${n} productos</span><img alt="" src="${esc(c.foto || "")}" loading="lazy" decoding="async"><h3>${esc(c.nombre)}</h3><p>${esc(c.frase)}</p></button>`;
  }).join("");
  revelar($$("#lista-categorias .cat"), 110, 4, "cortina");
  $("#lista-categorias").onclick = e => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    filtro.cat = b.dataset.cat;
    pintarTienda();
    irA("#tienda");
  };
  $("#pie-cats").innerHTML = cats.map(c => `<li><button type="button" data-pie-cat="${c.id}">${esc(c.nombre)}</button></li>`).join("");
  $("#pie-cats").onclick = e => { const b = e.target.closest("[data-pie-cat]"); if (b) { filtro.cat = b.dataset.pieCat; pintarTienda(); irA("#tienda"); } };
}

const TALLAS_ROPA = ["S", "M", "L", "XL", "S-M", "L-XL"];
function opcionesFiltro() {
  const base = CMB.productos.filter(p => p.activo && (!filtro.cat || p.cat === filtro.cat));
  const tallas = TALLAS_ROPA.filter(t => base.some(p => p.tallas.includes(t)));
  const colores = new Map();
  base.forEach(p => p.colores.forEach(c => { if (!["Ligera", "Media", "Fuerte"].includes(c.n) && !colores.has(c.n)) colores.set(c.n, c.hex); }));
  const tope = Math.ceil(Math.max(...CMB.productos.map(p => Math.max(p.precio, ...Object.values(p.precioTalla || {})))) / 10) * 10;
  return { tallas, colores, tope };
}

function htmlFiltros() {
  const { tallas, colores, tope } = opcionesFiltro();
  const max = filtro.max ?? tope;
  return `
    ${tallas.length ? `<div><h3>Talla</h3><div class="tallas-filtro">${tallas.map(t => `<button class="chip" data-f-talla="${esc(t)}" aria-pressed="${filtro.tallas.has(t)}">${esc(t)}</button>`).join("")}</div></div>` : ""}
    <div><h3>Color</h3><div class="colores-filtro">${[...colores].map(([n, hex]) => `<button class="punto" style="--c:${hex}" data-f-color="${esc(n)}" aria-pressed="${filtro.colores.has(n)}" aria-label="${esc(n)}" title="${esc(n)}"></button>`).join("")}</div></div>
    <div class="rango"><h3 style="margin:0">Precio máximo</h3><input type="range" min="40" max="${tope}" step="5" value="${max}" data-f-max aria-label="Precio máximo"><output class="num">Hasta ${Q(max)}</output></div>`;
}

function pintarFiltros() {
  ["#filtros-lado", "#filtros-cajon"].forEach(s => { $(s).innerHTML = htmlFiltros(); });
  const n = filtro.tallas.size + filtro.colores.size + (filtro.max != null ? 1 : 0);
  $("#n-filtros").textContent = n ? `(${n})` : "";
}
function alFiltrar(e) {
  const t = e.target.closest("[data-f-talla]");
  const c = e.target.closest("[data-f-color]");
  if (t) { const v = t.dataset.fTalla; filtro.tallas.has(v) ? filtro.tallas.delete(v) : filtro.tallas.add(v); pintarTienda(); }
  if (c) { const v = c.dataset.fColor; filtro.colores.has(v) ? filtro.colores.delete(v) : filtro.colores.add(v); pintarTienda(); }
}
["#filtros-lado", "#filtros-cajon"].forEach(s => {
  $(s).addEventListener("click", alFiltrar);
  $(s).addEventListener("input", e => {
    if (!e.target.matches("[data-f-max]")) return;
    filtro.max = Number(e.target.value);
    e.target.nextElementSibling.textContent = "Hasta " + Q(filtro.max);
    pintarRejilla();
    const n = filtro.tallas.size + filtro.colores.size + 1;
    $("#n-filtros").textContent = `(${n})`;
  });
  $(s).addEventListener("change", e => { if (e.target.matches("[data-f-max]")) pintarFiltros(); });
});
$("#abrir-filtros").addEventListener("click", () => abrirCapa($("#cajon-filtros")));

function pintarChips() {
  const cats = [{ id: "", nombre: "Todo" }, ...CMB.categorias];
  const caja = $("#chips-cat");
  const cuenta = c => CMB.productos.filter(p => p.activo && (!c.id || p.cat === c.id)).length;
  const hay = $$(".chip", caja);
  if (hay.length === cats.length && hay.every((b, i) => b.dataset.chip === cats[i].id)) {
    hay.forEach((b, i) => { b.setAttribute("aria-pressed", String(filtro.cat === cats[i].id)); $("small", b).textContent = cuenta(cats[i]); });
    moverPastilla(false);
    return;
  }
  caja.innerHTML = `<span class="pastilla quieta" aria-hidden="true"></span>` + cats.map(c => `<button class="chip" data-chip="${c.id}" aria-pressed="${filtro.cat === c.id}">${esc(c.nombre)} <small>${cuenta(c)}</small></button>`).join("");
  caja.classList.add("con-pastilla");
  moverPastilla(true);
}
function moverPastilla(quieta) {
  const caja = $("#chips-cat");
  const p = $(".pastilla", caja);
  const a = $('.chip[aria-pressed="true"]', caja);
  if (!p) return;
  if (!a) { p.style.opacity = "0"; return; }
  p.style.opacity = "1";
  if (quieta) p.classList.add("quieta");
  const W = caja.clientWidth, H = caja.clientHeight;
  const t = a.offsetTop, l = a.offsetLeft, r = W - l - a.offsetWidth, b = H - t - a.offsetHeight;
  p.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round 999px)`;
  if (quieta) { void p.offsetWidth; requestAnimationFrame(() => p.classList.remove("quieta")); }
}
if ("ResizeObserver" in window) new ResizeObserver(() => moverPastilla(true)).observe($("#chips-cat"));

let cuentaAnt = null, cuentaRaf = 0;
function pintarCuenta(n) {
  const el = $("#resultado");
  const txt = k => k === 1 ? "1 producto" : `${k} productos`;
  cancelAnimationFrame(cuentaRaf);
  const desde = cuentaAnt;
  cuentaAnt = n;
  if (reducir || desde == null || desde === n) { el.innerHTML = `<span class="solo-lector">${txt(n)}</span><span aria-hidden="true">${txt(n)}</span>`; return; }
  el.innerHTML = `<span class="solo-lector">${txt(n)}</span><span aria-hidden="true" class="cuenta-viva">${txt(desde)}</span>`;
  const vivo = $(".cuenta-viva", el);
  const t0 = performance.now(), dur = 460;
  const paso = ahora => {
    const k = Math.min(1, (ahora - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    vivo.textContent = txt(Math.round(desde + (n - desde) * e));
    if (k < 1) cuentaRaf = requestAnimationFrame(paso);
  };
  cuentaRaf = requestAnimationFrame(paso);
}
$("#chips-cat").addEventListener("click", e => {
  const b = e.target.closest("[data-chip]");
  if (!b) return;
  filtro.cat = b.dataset.chip;
  filtro.tallas.clear();
  filtro.colores.clear();
  pintarTienda();
});
const sinAcentos = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
let relojBusca = 0;
$("#buscar").addEventListener("input", e => {
  filtro.texto = e.target.value;
  pintarRejilla();
  clearTimeout(relojBusca);
  const q = e.target.value.trim().toLowerCase();
  if (q.length >= 3) relojBusca = setTimeout(() => CMB.evento("buscar", { q, n: lista().length }), 1200);
});
$("#orden").addEventListener("change", e => { filtro.orden = e.target.value; pintarRejilla(); });
$("#limpiar").addEventListener("click", () => {
  Object.assign(filtro, { cat: "", texto: "", max: null });
  filtro.tallas.clear();
  filtro.colores.clear();
  $("#buscar").value = "";
  pintarTienda();
});

function lista() {
  const txt = sinAcentos(filtro.texto.trim());
  let r = CMB.productos.filter(p => {
    if (!p.activo) return false;
    if (filtro.cat && p.cat !== filtro.cat) return false;
    if (txt) {
      const cat = (CMB.categorias.find(c => c.id === p.cat) || {}).nombre || "";
      if (!sinAcentos([p.nombre, p.marca, cat, p.desc, p.colores.map(c => c.n).join(" ")].join(" ")).includes(txt)) return false;
    }
    if (filtro.tallas.size && !p.tallas.some(t => filtro.tallas.has(t))) return false;
    if (filtro.colores.size && !p.colores.some(c => filtro.colores.has(c.n))) return false;
    if (filtro.max != null && p.precio > filtro.max) return false;
    return true;
  });
  const o = filtro.orden;
  if (o === "menor") r.sort((a, b) => a.precio - b.precio);
  else if (o === "mayor") r.sort((a, b) => b.precio - a.precio);
  else if (o === "vendidos") r.sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0));
  else if (o === "nuevos") r.sort((a, b) => (b.nuevo ? 1 : 0) - (a.nuevo ? 1 : 0));
  else r.sort((a, b) => (b.nuevo ? 1 : 0) - (a.nuevo ? 1 : 0) || (b.vendidos || 0) - (a.vendidos || 0));
  return r;
}

function tarjeta(p) {
  const total = CMB.totalDisponible(p);
  const ins = [];
  if (!total) ins.push('<span class="insignia">Agotado</span>');
  else if (total <= 3) ins.push(`<span class="insignia pocas">Quedan ${total}</span>`);
  if (p.antes) ins.push(`<span class="insignia oferta">−${Math.round((1 - p.precio / p.antes) * 100)} %</span>`);
  if (p.nuevo) ins.push('<span class="insignia">Nuevo</span>');
  const desde = p.precioTalla ? "Desde " : "";
  const pr = CMB.promedio(p.id);
  return `<article class="tarjeta" data-id="${p.id}">
    <div class="tarjeta-media">
      <button class="tarjeta-foto" data-ver="${p.id}" aria-label="Ver ${esc(p.nombre)}"><img alt="${esc(p.nombre)}" src="${placeholder}" loading="lazy"><span class="insignias">${ins.join("")}</span></button>
      <button class="fav" data-fav="${p.id}" aria-pressed="${favs.includes(p.id)}" aria-label="Guardar ${esc(p.nombre)} en favoritos">${icoFav()}</button>
      ${total ? htmlRapida(p) : ""}
    </div>
    ${total ? `<button class="agregar-rapido" data-rapido="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${ico("mas")}</button>` : ""}
    <div class="tarjeta-info">
      <span class="marca-p">${esc(p.marca)}</span>
      <h3><button data-ver="${p.id}">${esc(p.nombre)}</button></h3>
      <span class="precio">${desde}${Q(p.precio)} ${p.antes ? `<s>${Q(p.antes)}</s>` : ""}</span>
      ${pr ? `<span class="calif">${estrellas(pr.prom, 12)} <small>(${pr.n})</small></span>` : ""}
      <span class="colores-mini">${p.colores.map(c => `<i style="--c:${c.hex}" title="${esc(c.n)}"></i>`).join("")}</span>
    </div>
  </article>`;
}

function htmlRapida(p) {
  const libre = t => p.colores.find(c => CMB.disponible(p, c.n, t) - enCarrito(p.id, c.n, t) > 0);
  if (p.tallas.length === 1) {
    const c = libre(p.tallas[0]);
    return c ? `<div class="rapida"><button type="button" class="rapida-una" data-rap="${p.id}" data-talla="${esc(p.tallas[0])}" data-color="${esc(c.n)}">${ico("canasta")} Agregar · ${Q(p.precio)}</button></div>` : "";
  }
  return `<div class="rapida"><span>${p.precioTalla ? "Agrega tu peso" : "Agrega tu talla"}</span><div class="rapida-tallas">${p.tallas.map(t => { const c = libre(t); return `<button type="button" ${c ? `data-rap="${p.id}" data-talla="${esc(t)}" data-color="${esc(c.n)}"` : "disabled"} aria-label="Agregar talla ${esc(t)}">${esc(t)}</button>`; }).join("")}</div></div>`;
}

let rejillaVista = false;
const paralaje = (() => {
  if (reducir || finoPuntero || !("IntersectionObserver" in window)) return null;
  const vivas = new Set();
  const io = new IntersectionObserver(es => es.forEach(en => en.isIntersecting ? vivas.add(en.target) : vivas.delete(en.target)), { rootMargin: "60px 0px" });
  let raf = 0;
  const mover = () => {
    raf = 0;
    const h = innerHeight;
    vivas.forEach(f => {
      if (!f.isConnected) { vivas.delete(f); return; }
      const r = f.getBoundingClientRect();
      const c = Math.max(-1, Math.min(1, ((r.top + r.height / 2) / h) * 2 - 1));
      f.style.setProperty("--cy", c.toFixed(3));
    });
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(mover); }, { passive: true });
  document.addEventListener("touchstart", () => {}, { passive: true });
  return { observar(fotos) { io.disconnect(); vivas.clear(); fotos.forEach(f => io.observe(f)); requestAnimationFrame(mover); } };
})();
const SUAVE = "cubic-bezier(0.23, 1, 0.32, 1)";
function olear(tarjetas, rej) {
  if (!ioRevelar) return;
  const cols = Math.max(1, getComputedStyle(rej).gridTemplateColumns.split(" ").filter(Boolean).length);
  tarjetas.forEach((t, i) => {
    const col = i % cols, fila = Math.floor(i / cols);
    t.style.setProperty("--d", (col * 85 + (fila % 3) * 55) + "ms");
    t.classList.add("ola");
    ioRevelar.observe(t);
  });
}
function pintarRejilla() {
  const r = lista();
  const rej = $("#rejilla");
  const caja = rej.getBoundingClientRect();
  const enVista = caja.bottom > 0 && caja.top < innerHeight;
  const flip = rejillaVista && enVista && !reducir && "animate" in Element.prototype;
  const antes = new Map();
  if (flip) $$(".tarjeta:not(.saliendo)", rej).forEach(t => antes.set(t.dataset.id, { r: t.getBoundingClientRect(), el: t }));
  $$(".tarjeta.saliendo", rej).forEach(t => t.remove());
  rej.innerHTML = r.length ? r.map(tarjeta).join("") : `<div class="vacio-lista" style="grid-column:1/-1"><p><b>No encontramos nada con esos filtros.</b></p><button class="btn claro chico" id="limpiar-vacio">Quitar filtros</button></div>`;
  const tarjetas = $$(".tarjeta", rej);
  tarjetas.forEach(t => { const p = CMB.producto(t.dataset.id); encolar($(".tarjeta-foto img", t), p); });
  if (!flip) {
    if (rejillaVista) tarjetas.forEach(t => t.classList.add("ola", "visto"));
    else olear(tarjetas, rej);
    rejillaVista = true;
  } else {
    let nuevas = 0;
    tarjetas.forEach(t => {
      t.classList.add("ola", "visto");
      const a = antes.get(t.dataset.id);
      if (a) {
        const n = t.getBoundingClientRect();
        const dx = a.r.left - n.left, dy = a.r.top - n.top;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) t.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 700, easing: SUAVE });
        antes.delete(t.dataset.id);
      } else {
        t.animate([{ opacity: 0, transform: "scale(0.94)", filter: "blur(10px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration: 650, delay: 140 + Math.min(nuevas++, 8) * 45, easing: SUAVE, fill: "backwards" });
      }
    });
    const base = rej.getBoundingClientRect();
    antes.forEach(({ r: a, el }) => {
      el.classList.add("saliendo");
      el.style.cssText += `;position:absolute;left:${a.left - base.left}px;top:${a.top - base.top}px;width:${a.width}px;margin:0;pointer-events:none`;
      rej.append(el);
      const an = el.animate([{ opacity: 1, transform: "none", filter: "blur(0px)" }, { opacity: 0, transform: "scale(0.9)", filter: "blur(8px)" }], { duration: 420, easing: SUAVE, fill: "forwards" });
      an.onfinish = () => el.remove();
    });
  }
  const activos = filtro.cat || filtro.texto || filtro.tallas.size || filtro.colores.size || filtro.max != null;
  pintarCuenta(r.length);
  if (paralaje) paralaje.observar($$(".tarjeta-foto", rej));
  $("#limpiar").hidden = !activos;
  const lv = $("#limpiar-vacio");
  if (lv) lv.onclick = () => $("#limpiar").click();
}
function chispas(el, k = 1) {
  if (reducir || !el) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const caja = document.createElement("span");
  caja.className = "chispas";
  caja.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
  const n = Math.round(9 * Math.min(k, 1.6));
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2 + (Math.random() - 0.5) * 0.35;
    const d0 = 9 * k, d1 = (24 + Math.random() * 12) * k;
    const x0 = Math.cos(ang) * d0, y0 = Math.sin(ang) * d0, x1 = Math.cos(ang) * d1, y1 = Math.sin(ang) * d1;
    caja.append(s);
    s.animate([
      { transform: `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px) scale(1)`, opacity: 0 },
      { transform: `translate(${(x0 + (x1 - x0) * 0.45).toFixed(1)}px, ${(y0 + (y1 - y0) * 0.45).toFixed(1)}px) scale(1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${x1.toFixed(1)}px, ${y1.toFixed(1)}px) scale(0.4)`, opacity: 0 }
    ], { duration: 560 + Math.random() * 160, easing: SUAVE, fill: "forwards" });
  }
  document.body.append(caja);
  setTimeout(() => caja.remove(), 900);
}
function icoFav() { return `${ico("corazon")}<svg class="icono lleno" aria-hidden="true"><use href="#i-corazon"/></svg>`; }
function ponerFav(id, si) { $$(`.fav[data-fav="${id}"], .fav-ficha[data-fav="${id}"]`).forEach(b => b.setAttribute("aria-pressed", String(si))); }
function volarCorazon(origen) {
  if (reducir || !origen || !origen.isConnected) return false;
  const r = origen.getBoundingClientRect();
  const boton = $("#abrir-favs");
  const d = boton.getBoundingClientRect();
  if (!r.width || !d.width || r.bottom < 0 || r.top > innerHeight) return false;
  const c = document.createElement("span");
  c.className = "vuelo-corazon";
  c.innerHTML = ico("corazon");
  c.style.cssText = `left:${(r.left + r.width / 2 - 14).toFixed(1)}px;top:${(r.top + r.height / 2 - 14).toFixed(1)}px`;
  document.body.append(c);
  const dx = d.left + d.width / 2 - (r.left + r.width / 2);
  const dy = d.top + d.height / 2 - (r.top + r.height / 2);
  const a = c.animate([
    { transform: "translate(0px, 0px) scale(0.95) rotate(0deg)", opacity: 0 },
    { transform: "translate(0px, -22px) scale(1.3) rotate(-10deg)", opacity: 1, offset: 0.2 },
    { transform: `translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5 - 70).toFixed(1)}px) scale(1.05) rotate(8deg)`, opacity: 1, offset: 0.62 },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.55) rotate(0deg)`, opacity: 0.5 }
  ], { duration: 860, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
  const llega = () => {
    c.remove();
    pintarContadorFavs();
    boton.classList.add("recibe");
    clearTimeout(boton._t);
    boton._t = setTimeout(() => boton.classList.remove("recibe"), 700);
    boton.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 420, easing: SUAVE });
  };
  a.finished.then(llega, llega);
  return true;
}
let contadorFavs = null;
function pintarContadorFavs() {
  const c = $("#contador-favs");
  const n = favs.length;
  c.textContent = n;
  c.classList.toggle("vacio", !n);
  if (contadorFavs != null && n > contadorFavs && !reducir) { c.classList.remove("salta"); void c.offsetWidth; c.classList.add("salta"); }
  contadorFavs = n;
}
function alternarFav(id, origen = null) {
  const p = CMB.producto(id);
  const ya = favs.includes(id);
  if (!ya) chispas(origen);
  favs = ya ? favs.filter(x => x !== id) : [id, ...favs];
  guardarLocal("cumbre.favs", favs);
  ponerFav(id, !ya);
  if (!ya && !reducir) $$(`.fav[data-fav="${id}"], .fav-ficha[data-fav="${id}"]`).forEach(b => { b.classList.remove("late"); void b.offsetWidth; b.classList.add("late"); });
  const volo = !ya && volarCorazon(origen);
  pintarFavs({ contador: !volo });
  if (!ya && p) aviso(`<b>${esc(p.nombre)}</b> en favoritos`, { img: imagenDe(p, p.colores[0].n), accion: "Ver", fn: () => abrirCapa($("#favoritos")) });
}
let brillaFav = null;
function medirFavs() {
  const caja = $("#favs-cuerpo");
  if (!$("#favoritos").classList.contains("abierto")) return null;
  const base = caja.getBoundingClientRect().top - caja.scrollTop;
  const filas = new Map();
  $$(".fav-env", caja).forEach(f => filas.set(f.dataset.favid, f.getBoundingClientRect().top - base));
  return { filas, scroll: caja.scrollTop };
}
function vivirFavs(antes) {
  const caja = $("#favs-cuerpo");
  const filas = $$(".fav-env", caja);
  if (brillaFav) { const f = filas.find(x => x.dataset.favid === brillaFav); if (f) f.classList.add("nueva"); brillaFav = null; }
  if (!antes) return;
  caja.scrollTop = antes.scroll;
  if (reducir) return;
  const entra = (el, d = 0) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: d, easing: SUAVE, fill: "backwards" });
  if (!antes.filas.size !== !filas.length) { [...caja.children].forEach((el, i) => entra(el, i * 50)); return; }
  const base = caja.getBoundingClientRect().top - caja.scrollTop;
  filas.forEach(f => {
    const a = antes.filas.get(f.dataset.favid);
    if (a == null) { entra(f); return; }
    const dy = a - (f.getBoundingClientRect().top - base);
    if (Math.abs(dy) > 0.5) f.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 440, easing: CURVA_VUELO });
  });
}
function pintarFavs({ contador = true } = {}) {
  favs = favs.filter(id => CMB.producto(id));
  if (contador) pintarContadorFavs();
  const antes = medirFavs();
  const cuerpo = $("#favs-cuerpo");
  cuerpo.innerHTML = favs.length ? favs.map(id => {
    const p = CMB.producto(id);
    const hay = CMB.totalDisponible(p);
    return `<div class="fila-env fav-env${hay ? "" : " agotado"}" data-favid="${p.id}"><button type="button" class="quitar-fondo" data-quitar-fav="${p.id}" tabindex="-1" aria-hidden="true">${ico("basura")}<span>Quitar</span></button><div class="fila-c"><img src="${imagenDe(p, p.colores[0].n)}" alt=""><div><h3>${esc(p.nombre)}</h3>${hay ? `<span class="detalle">${Q(p.precio)}</span>` : `<span class="chip-agotado">Agotado por ahora</span>`}<div style="margin-top:8px"><button class="btn oscuro chico" data-fav-ver="${p.id}">Ver y escoger talla</button></div></div><div class="derecha"><button class="quitar" data-quitar-fav="${p.id}" aria-label="Quitar ${esc(p.nombre)} de favoritos">${ico("basura")}</button></div></div></div>`;
  }).join("") : `<div class="carrito-vacio">${ico("corazon", 'style="width:40px;height:40px"')}<strong>Aún no guardas nada</strong><span>Toca el corazón de un producto para tenerlo a mano.</span></div>`;
  vivirFavs(antes);
}
function quitarFav(id, fila, desliz = false) {
  if (fila && fila.classList.contains("saliendo")) return;
  const idx = favs.indexOf(id);
  const p = CMB.producto(id);
  const fuera = () => {
    favs = favs.filter(x => x !== id);
    guardarLocal("cumbre.favs", favs);
    ponerFav(id, false);
    pintarFavs();
    aviso(`Quitaste <b>${esc(p ? p.nombre : "el producto")}</b> de favoritos.`, { accion: "Deshacer", fn: () => {
      if (favs.includes(id)) return;
      favs.splice(Math.max(0, Math.min(idx, favs.length)), 0, id);
      guardarLocal("cumbre.favs", favs);
      ponerFav(id, true);
      brillaFav = id;
      pintarFavs();
    } });
  };
  if (!fila || reducir) { fuera(); return; }
  fila.classList.add("saliendo");
  const fc = $(".fila-c", fila);
  const desde = desliz ? getComputedStyle(fc).transform : "none";
  const an = fc.animate([{ transform: desde === "none" ? "translateX(0px)" : desde, opacity: 1 }, { transform: "translateX(-110%)", opacity: 0 }], { duration: 280, easing: SUAVE, fill: "forwards" });
  $(".quitar-fondo", fila)?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: SUAVE, fill: "forwards" });
  an.finished.then(fuera, () => {});
}
$("#abrir-favs").addEventListener("click", () => { pintarFavs(); abrirCapa($("#favoritos")); });
deslizarFilas($("#favs-cuerpo"));
$("#favoritos").addEventListener("click", e => {
  const f = e.target.closest("[data-quitar-fav]");
  const v = e.target.closest("[data-fav-ver]");
  if (f) { const fila = f.closest(".fav-env"); quitarFav(f.dataset.quitarFav, fila, !!(fila && fila.classList.contains("abierta"))); }
  if (v) abrirFicha(v.dataset.favVer, $("img", v.closest(".fila-c")));
});

function pintarVistos() {
  vistos = vistos.filter(id => CMB.producto(id) && CMB.producto(id).activo);
  const el = $("#vistos");
  if (vistos.length < 2) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<h3>Viste hace poco</h3><div class="fila-vistos">${vistos.map(id => { const p = CMB.producto(id); return `<button class="sugerido" data-visto="${p.id}"><img alt="" src="${imagenDe(p, p.colores[0].n)}"><span>${esc(p.nombre)}</span><b>${Q(p.precio)}</b></button>`; }).join("")}</div>`;
}
$("#vistos").addEventListener("click", e => { const b = e.target.closest("[data-visto]"); if (b) abrirFicha(b.dataset.visto, $("img", b)); });

$("#rejilla").addEventListener("click", e => {
  const fv = e.target.closest("[data-fav]");
  if (fv) { alternarFav(fv.dataset.fav, fv); return; }
  const rp = e.target.closest("[data-rap]");
  if (rp) {
    const foto = $(".tarjeta-foto img", rp.closest(".tarjeta"));
    if (agregar(rp.dataset.rap, rp.dataset.color, rp.dataset.talla, 1, false, foto)) {
      const t = rp.closest(".tarjeta");
      const pr = CMB.producto(rp.dataset.rap);
      const vieja = $(".rapida", t);
      if (vieja) {
        $(".rapida-ok", vieja)?.remove();
        vieja.classList.add("hecho");
        vieja.insertAdjacentHTML("beforeend", `<div class="rapida-ok" role="status"><span class="ok-check">${ico("check")}</span> ${pr.tallas.length > 1 ? (pr.precioTalla ? esc(rp.dataset.talla) : "Talla " + esc(rp.dataset.talla)) + " en tu canasta" : "En tu canasta"}</div>`);
        clearTimeout(vieja._ok);
        vieja._ok = setTimeout(() => {
          if (!vieja.isConnected) return;
          const nueva = htmlRapida(CMB.producto(pr.id));
          if (nueva) vieja.outerHTML = nueva; else vieja.remove();
        }, 1500);
      }
    }
    return;
  }
  const v = e.target.closest("[data-ver]");
  const r = e.target.closest("[data-rapido]");
  if (r) {
    const p = CMB.producto(r.dataset.rapido);
    if (p.colores.length === 1 && p.tallas.length === 1) {
      const v1 = primeraVariante(p);
      if (v1 && agregar(p.id, v1.color, v1.talla, 1, false, $(".tarjeta-foto img", r.closest(".tarjeta")))) {
        r.classList.add("hecho");
        r.innerHTML = `<span class="ok-check">${ico("check")}</span>`;
        clearTimeout(r._ok);
        r._ok = setTimeout(() => { if (!r.isConnected) return; r.classList.remove("hecho"); r.innerHTML = ico("mas"); }, 1500);
      }
    }
    else abrirFicha(p.id);
    return;
  }
  if (v) abrirFicha(v.dataset.ver, $(".tarjeta-foto img", v.closest(".tarjeta")));
});

function pintarTienda() { pintarChips(); pintarFiltros(); pintarRejilla(); }

const sel = { id: null, color: null, talla: null, cant: 1 };
const CURVA_VUELO = "cubic-bezier(0.32, 0.72, 0, 1)";
let fichaVuelo = null;
function enPantalla(el) {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  return r.width > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null;
}
function mapaFoto(S, F, radio) {
  const k = Math.max(S.width / F.width, S.height / F.height);
  const tx = S.left + S.width / 2 - F.left - F.width * k / 2;
  const ty = S.top + S.height / 2 - F.top - F.height * k / 2;
  const ix = Math.max(0, (F.width - S.width / k) / 2), iy = Math.max(0, (F.height - S.height / k) / 2);
  const rr = (radio / k).toFixed(2) + "px";
  return { transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(4)})`, clipPath: `inset(${iy.toFixed(2)}px ${ix.toFixed(2)}px ${iy.toFixed(2)}px ${ix.toFixed(2)}px round ${rr} ${rr} ${rr} ${rr})` };
}
function marcoFoto() {
  const movil = matchMedia("(max-width: 860px)").matches;
  return { transform: "translate(0px, 0px) scale(1)", clipPath: `inset(0px 0px 0px 0px round ${movil ? "20px 20px 0px 0px" : "20px 0px 0px 20px"})` };
}
function clonFoto(src, F) {
  const c = document.createElement("img");
  c.src = src;
  c.alt = "";
  c.className = "vuelo-ficha";
  c.style.cssText = `left:${F.left}px;top:${F.top}px;width:${F.width}px;height:${F.height}px`;
  document.body.append(c);
  return c;
}
function radioDe(img) { return parseFloat(getComputedStyle(img.parentElement).borderTopLeftRadius) || 14; }
function cortarVuelo() {
  if (!fichaVuelo) return;
  if (fichaVuelo.anim) fichaVuelo.anim.cancel();
  if (fichaVuelo.clon) fichaVuelo.clon.remove();
  fichaVuelo.anim = fichaVuelo.clon = null;
  if (fichaVuelo.origen) fichaVuelo.origen.classList.remove("en-vuelo");
  $("#ficha").classList.remove("volando");
}
function vueloAbrir(origen, S) {
  const ficha = $("#ficha");
  const F = $("#ficha-visor").getBoundingClientRect();
  if (!F.width || !F.height) { ficha.classList.remove("volando"); return; }
  const clon = clonFoto(origen.currentSrc || origen.src, F);
  origen.classList.add("en-vuelo");
  const anim = clon.animate([mapaFoto(S, F, radioDe(origen)), marcoFoto()], { duration: 560, easing: CURVA_VUELO });
  fichaVuelo = { origen, clon, anim };
  anim.onfinish = () => {
    origen.classList.remove("en-vuelo");
    const im = $("#ficha-img");
    const soltar = () => {
      if (!fichaVuelo || fichaVuelo.clon !== clon) return;
      ficha.classList.remove("volando");
      fichaVuelo.anim = clon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: SUAVE, fill: "forwards" });
      fichaVuelo.anim.onfinish = () => { clon.remove(); if (fichaVuelo && fichaVuelo.clon === clon) fichaVuelo.clon = fichaVuelo.anim = null; };
    };
    if (im.complete && im.naturalWidth) soltar();
    else { im.addEventListener("load", soltar, { once: true }); setTimeout(soltar, 700); }
  };
}
function vueloCerrar() {
  const ficha = $("#ficha");
  const v = fichaVuelo;
  cortarVuelo();
  fichaVuelo = null;
  const fin = () => { if (!ficha.classList.contains("abierto")) ficha.classList.remove("sin-salto"); };
  if (!v || reducir || !ficha.classList.contains("sin-salto")) { setTimeout(fin, 320); return; }
  const S = enPantalla(v.origen);
  const F = $("#ficha-visor").getBoundingClientRect();
  const im = $("#ficha-img");
  if (!S || !F.width) { setTimeout(fin, 320); return; }
  const clon = clonFoto(im.currentSrc || im.src || v.origen.currentSrc, F);
  ficha.classList.add("volando");
  v.origen.classList.add("en-vuelo");
  const anim = clon.animate([marcoFoto(), mapaFoto(S, F, radioDe(v.origen))], { duration: 420, easing: CURVA_VUELO, fill: "forwards" });
  fichaVuelo = { origen: v.origen, clon, anim, cerrando: true };
  anim.onfinish = () => {
    v.origen.classList.remove("en-vuelo");
    const fuera = clon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: SUAVE, fill: "forwards" });
    fuera.onfinish = () => { clon.remove(); if (!ficha.classList.contains("abierto")) ficha.classList.remove("volando", "sin-salto"); if (fichaVuelo && fichaVuelo.clon === clon) fichaVuelo = null; };
  };
}

function abrirFicha(id, origen = null) {
  const p = CMB.producto(id);
  if (!p) return;
  CMB.evento("ver", { id });
  const ficha = $("#ficha");
  const yaAbierta = ficha.classList.contains("abierto");
  if (yaAbierta) { cortarVuelo(); fichaVuelo = null; }
  if (fichaVuelo && fichaVuelo.cerrando) { cortarVuelo(); fichaVuelo = null; }
  const S = !yaAbierta && !reducir && origen && (origen.currentSrc || origen.src) && origen.complete ? enPantalla(origen) : null;
  const v = primeraVariante(p) || { color: p.colores[0].n, talla: p.tallas[0] };
  Object.assign(sel, { id, color: v.color, talla: v.talla, cant: 1 });
  calcAbierta = false;
  vistos = [id, ...vistos.filter(x => x !== id)].slice(0, 8);
  guardarLocal("cumbre.vistos", vistos);
  $("#ficha-info").dataset.id = "";
  pintarFicha();
  cascadaFicha();
  $("#ficha-info").scrollTop = 0;
  $("#ficha").scrollTop = 0;
  const im = $("#ficha-img");
  im.removeAttribute("srcset");
  im.classList.remove("listo");
  im.alt = p.nombre;
  $("#ficha-visor").classList.remove("lupa");
  encolar(im, p, finoPuntero ? "(max-width: 860px) 110vw, 1000px" : "(max-width: 860px) 110vw, 640px");
  if (yaAbierta) return;
  ficha.classList.toggle("sin-salto", !!S);
  ficha.classList.toggle("volando", !!S);
  abrirCapa(ficha, { alCerrar: () => { pintarVistos(); vueloCerrar(); } });
  if (S) vueloAbrir(origen, S);
}

function medirFicha(info) {
  if (info.dataset.id !== sel.id || !info.firstElementChild) return null;
  const t = $(".tallas-op .talla[aria-pressed='true']", info);
  const c = $(".colores-op .punto[aria-pressed='true']", info);
  const num = $(".comprar .num", info);
  return { t: t && [t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight], c: c && [c.offsetLeft, c.offsetTop], color: c && c.dataset.color, cant: num ? Number(num.textContent) : null, arriba: info.scrollTop, fichaArriba: $("#ficha").scrollTop };
}
function marcaTalla(info, antes) {
  const caja = $(".tallas-op", info);
  if (!caja) return;
  const t = $(".talla[aria-pressed='true']", caja);
  if (!t || t.disabled) return;
  caja.classList.add("con-marca");
  const m = document.createElement("span");
  m.className = "marca-talla";
  m.setAttribute("aria-hidden", "true");
  caja.prepend(m);
  const recorte = r => `inset(${r[1]}px ${caja.clientWidth - r[0] - r[2]}px ${caja.clientHeight - r[1] - r[3]}px ${r[0]}px round 10px)`;
  const medir = () => [t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight];
  const ahora = medir();
  if (window.ResizeObserver) {
    if (caja._ro) caja._ro.disconnect();
    let previo = ahora.join() + "|" + caja.clientWidth + "x" + caja.clientHeight;
    caja._ro = new ResizeObserver(() => {
      if (!caja.isConnected) { caja._ro.disconnect(); return; }
      const r = medir();
      const clave = r.join() + "|" + caja.clientWidth + "x" + caja.clientHeight;
      if (clave === previo) return;
      previo = clave;
      m.classList.remove("anda");
      m.style.clipPath = recorte(r);
    });
    caja._ro.observe(caja);
    $$(".talla", caja).forEach(b => caja._ro.observe(b));
  }
  if (antes && antes.t && !reducir && antes.t.join() !== ahora.join()) {
    m.style.clipPath = recorte(antes.t);
    void m.offsetWidth;
    caja.classList.add("desliza");
    m.classList.add("anda");
    m.style.clipPath = recorte(ahora);
    setTimeout(() => caja.classList.remove("desliza"), 520);
  } else m.style.clipPath = recorte(ahora);
}
function anilloColor(info, antes) {
  const caja = $(".colores-op", info);
  if (!caja) return;
  const c = $(".punto[aria-pressed='true']", caja);
  if (!c) return;
  caja.classList.add("con-anillo");
  const a = document.createElement("span");
  a.className = "anillo";
  a.setAttribute("aria-hidden", "true");
  caja.append(a);
  const lugar = (x, y) => `translate(${x - 2}px, ${y - 2}px)`;
  a.style.transform = lugar(c.offsetLeft, c.offsetTop);
  if (antes && antes.c && !reducir && (antes.c[0] !== c.offsetLeft || antes.c[1] !== c.offsetTop)) {
    a.animate([{ transform: lugar(antes.c[0], antes.c[1]) }, { transform: lugar(c.offsetLeft, c.offsetTop) }], { duration: 420, easing: CURVA_VUELO });
    const b = $(".grupo-op .titulo-op b", info);
    if (b) b.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: SUAVE });
  }
}
function girarCantidad(info, antes) {
  const num = $(".comprar .num", info);
  if (!num || !antes || antes.cant == null || reducir) return;
  const n = Number(num.textContent);
  if (n === antes.cant) return;
  const d = n > antes.cant ? 1 : -1;
  num.animate([{ opacity: 0, transform: `translateY(${d * 70}%)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: SUAVE });
  const pr = $("#ficha-agregar", info);
  if (pr) pr.animate([{ transform: "scale(0.985)" }, { transform: "none" }], { duration: 200, easing: SUAVE });
}
function cascadaFicha() {
  const info = $("#ficha-info");
  [...info.children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 11)));
  info.classList.remove("entra");
  void info.offsetWidth;
  info.classList.add("entra");
  clearTimeout(info._entra);
  info._entra = setTimeout(() => info.classList.remove("entra"), 1300);
}

function pintarFicha() {
  const p = CMB.producto(sel.id);
  const infoF = $("#ficha-info");
  const antes = medirFicha(infoF);
  if (antes) { infoF.classList.remove("entra"); clearTimeout(infoF._entra); }
  const cat = CMB.categorias.find(c => c.id === p.cat);
  const precio = CMB.precioDe(p, sel.talla);
  const hay = CMB.disponible(p, sel.color, sel.talla) - enCarrito(p.id, sel.color, sel.talla);
  const unica = p.tallas.length === 1;
  const guia = ["calcetas"].includes(p.cat) || ["guante", "cinturon"].includes(p.modelo);
  const juntos = CMB.productos.filter(x => x.activo && x.cat !== p.cat && CMB.totalDisponible(x)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0)).slice(0, 3);
  const totalLook = juntos.reduce((a, x) => a + x.precio, 0);
  const pr = CMB.promedio(p.id);
  const resenas = CMB.resenasDe(p.id).slice(0, 4);
  const calc = TIPO_CALC(p);
  $("#ficha-info").innerHTML = `
    <button class="btn-icono ficha-cerrar" data-cerrar aria-label="Cerrar">${ico("x")}</button>
    <div>
      <span class="antetitulo" style="color:var(--rosa-osc)">${esc(p.marca)} · ${esc(cat ? cat.nombre : "")}</span>
      <h2 id="ficha-nombre">${esc(p.nombre)}</h2>
    </div>
    <span class="precio">${Q(precio)} ${p.antes ? `<s>${Q(p.antes)}</s>` : ""}</span>
    ${pr ? `<a class="calif" href="#ficha-resenas" data-ir-resenas>${estrellas(pr.prom)} <small>${pr.prom.toFixed(1)} · ${pr.n === 1 ? "1 reseña" : pr.n + " reseñas"}</small></a>` : ""}
    <p>${esc(p.desc)}</p>
    <div class="grupo-op">
      <span class="titulo-op">Color <b>${esc(sel.color)}</b></span>
      <div class="colores-op">${p.colores.map(c => `<button class="punto" style="--c:${c.hex}" data-color="${esc(c.n)}" aria-pressed="${c.n === sel.color}" aria-label="${esc(c.n)}" title="${esc(c.n)}"></button>`).join("")}</div>
    </div>
    ${unica ? "" : `<div class="grupo-op">
      <span class="titulo-op">${p.precioTalla ? "Peso" : "Talla"} ${guia ? `<button class="enlace" data-guia style="padding:0">${ico("regla", 'style="width:14px;height:14px;vertical-align:-2px"')} Guía de tallas</button>` : ""}</span>
      <div class="tallas-op">${p.tallas.map(t => { const d = CMB.disponible(p, sel.color, t); return `<button class="talla" data-talla="${esc(t)}" aria-pressed="${t === sel.talla}" ${d ? "" : "disabled"} aria-label="${esc(t)}${d ? "" : ", agotada"}">${esc(t)}</button>`; }).join("")}</div>
    </div>`}
    ${calc && !unica ? `<details class="calc-talla" ${calcAbierta ? "open" : ""}><summary>¿Cuál es mi talla?</summary><div class="campo"><label for="calc-v">${calc.etiqueta}</label><div class="cupon"><input class="entrada-texto" id="calc-v" inputmode="decimal" placeholder="${calc.ejemplo}" style="min-height:42px"><button class="btn claro chico" type="button" data-calc>Calcular</button></div><span class="cupon-msg" id="calc-r"></span></div></details>` : ""}
    <span class="existencia ${hay <= 0 ? "pocas" : hay <= 3 ? "pocas" : "hay"}">${hay <= 0 ? (CMB.disponible(p, sel.color, sel.talla) ? "Ya tienes todas las disponibles en tu canasta" : "Agotado en esta combinación") : hay <= 3 ? `Quedan ${hay}. Apártala hoy.` : "Disponible para envío inmediato"}</span>
    <div class="comprar">
      <div class="cantidad" aria-label="Cantidad"><button data-cant="-1" aria-label="Menos">−</button><span class="num">${sel.cant}</span><button data-cant="1" aria-label="Más">+</button></div>
      <button class="btn oscuro" id="ficha-agregar" ${hay <= 0 ? "disabled" : ""} data-enfoque>${ico("canasta")} Agregar · ${Q(precio * sel.cant)}</button>
      <button class="btn-icono fav-ficha" data-fav="${p.id}" aria-pressed="${favs.includes(p.id)}" aria-label="Guardar en favoritos">${icoFav()}</button>
    </div>
    <div class="datos-ficha">
      <div>${ico("camion")} Envío a toda Guatemala. Gratis desde ${Q(CMB.ajustes.envioGratis)}.</div>
      <div>${ico("cambio")} 15 días para cambiar de talla.</div>
      <div>${ico("escudo")} Te apartamos la talla ${CMB.ajustes.apartadoHoras} horas mientras pagas.</div>
    </div>
    ${juntos.length ? `<div class="sugeridos"><h3 style="margin-top:0">Completa el look</h3><div class="sugeridos-lista">${juntos.map(x => `<button class="sugerido" data-otro="${x.id}"><img alt="" data-src-p="${x.id}"><span>${esc(x.nombre)}</span><b>${Q(x.precio)}</b></button>`).join("")}</div><button class="btn claro chico ancho-total" style="margin-top:var(--s3)" data-look="${juntos.map(x => x.id).join(",")}">${ico("mas")} Agregar los ${juntos.length} · ${Q(totalLook)}</button></div>` : ""}
    ${resenas.length ? `<div class="resenas" id="ficha-resenas"><h3>Lo que dicen</h3>${resenas.map(r => `<article class="resena">${estrellas(r.estrellas, 13)}<p>${esc(r.texto)}</p><small>${esc(r.nombre)} · ${new Date(r.t).toLocaleDateString("es-GT", { day: "numeric", month: "short", year: "numeric" })} · Compra verificada</small></article>`).join("")}</div>` : ""}`;
  $$("[data-src-p]", $("#ficha-info")).forEach(img => { const x = CMB.producto(img.dataset.srcP); img.src = imagenDe(x, x.colores[0].n); });
  infoF.dataset.id = sel.id;
  marcaTalla(infoF, antes);
  anilloColor(infoF, antes);
  girarCantidad(infoF, antes);
  if (antes) { infoF.scrollTop = antes.arriba; $("#ficha").scrollTop = antes.fichaArriba; }
}

function TIPO_CALC(p) {
  if (p.cat === "calcetas") return { tipo: "pie", etiqueta: "Tu talla de zapato (US o EU)", ejemplo: "Ej.: 9 o 42" };
  if (p.modelo === "guante") return { tipo: "mano", etiqueta: "Contorno de tu mano en cm, sin el pulgar", ejemplo: "Ej.: 20" };
  if (p.modelo === "cinturon") return { tipo: "cintura", etiqueta: "Tu cintura en cm", ejemplo: "Ej.: 82" };
  return null;
}
function sugerirTalla(p, v) {
  const c = TIPO_CALC(p);
  if (!c || !(v > 0)) return null;
  if (c.tipo === "pie") { const eu = v <= 16 ? v + 33 : v; return eu <= 38 ? "S" : eu <= 42 ? "M" : "L"; }
  if (c.tipo === "mano") return v < 19 ? "S" : v < 21 ? "M" : v < 23 ? "L" : "XL";
  return v <= 85 ? "S-M" : "L-XL";
}

$("#ficha-info").addEventListener("toggle", e => { if (e.target.matches(".calc-talla")) calcAbierta = e.target.open; }, true);
$("#ficha-info").addEventListener("keydown", e => { if (e.target.id === "calc-v" && e.key === "Enter") { e.preventDefault(); $("[data-calc]").click(); } });
$("#ficha-info").addEventListener("click", e => {
  const p = CMB.producto(sel.id);
  const fv = e.target.closest("[data-fav]");
  if (fv) { alternarFav(fv.dataset.fav, fv); return; }
  if (e.target.closest("[data-ir-resenas]")) { e.preventDefault(); $("#ficha-resenas")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const lk = e.target.closest("[data-look]");
  if (lk) {
    let n = 0;
    lk.dataset.look.split(",").forEach(id => { const x = CMB.producto(id); const v = x && primeraVariante(x); if (v && agregar(id, v.color, v.talla, 1, true)) n++; });
    if (n) aviso(`Agregaste ${n} piezas para completar el look.`, { accion: "Ver canasta", fn: () => { cortarVuelo(); fichaVuelo = null; cerrarCapa($("#ficha")); abrirCarrito(); } });
    return;
  }
  if (e.target.closest("[data-calc]")) {
    const v = Number(String($("#calc-v").value).replace(",", "."));
    const t = sugerirTalla(p, v);
    const r = $("#calc-r");
    if (!t) { r.textContent = "Escribe un número."; r.className = "cupon-msg mal"; return; }
    if (!p.tallas.includes(t)) { r.textContent = `Te queda la ${t}, pero este producto no la tiene.`; r.className = "cupon-msg mal"; return; }
    const hay = CMB.disponible(p, sel.color, t);
    sel.talla = t;
    sel.cant = 1;
    calcAbierta = true;
    pintarFicha();
    const r2 = $("#calc-r");
    r2.textContent = hay ? `Tu talla es ${t}. Ya la escogimos.` : `Tu talla es ${t}, pero se agotó en ${sel.color}. Prueba otro color.`;
    r2.className = "cupon-msg " + (hay ? "ok" : "mal");
    $("#calc-v").value = String(v);
    return;
  }
  const c = e.target.closest("[data-color]");
  const t = e.target.closest("[data-talla]");
  const k = e.target.closest("[data-cant]");
  const o = e.target.closest("[data-otro]");
  if (c) {
    sel.color = c.dataset.color;
    if (!CMB.disponible(p, sel.color, sel.talla)) { const t2 = p.tallas.find(x => CMB.disponible(p, sel.color, x)); if (t2) sel.talla = t2; }
    sel.cant = 1;
    pintarFicha();
  } else if (t) { sel.talla = t.dataset.talla; sel.cant = 1; pintarFicha(); }
  else if (k) {
    const hay = CMB.disponible(p, sel.color, sel.talla) - enCarrito(p.id, sel.color, sel.talla);
    sel.cant = Math.max(1, Math.min(Math.max(1, hay), sel.cant + Number(k.dataset.cant)));
    pintarFicha();
  } else if (e.target.closest("#ficha-agregar")) {
    const boton = $("#ficha-agregar");
    if (boton.classList.contains("hecho")) return;
    if (agregar(p.id, sel.color, sel.talla, sel.cant, false, $("#ficha-img"))) {
      cortarVuelo();
      fichaVuelo = null;
      if (reducir) { cerrarCapa($("#ficha")); return; }
      boton.classList.add("hecho");
      boton.innerHTML = `<span class="ok-check">${ico("check")}</span> En tu canasta`;
      const id = p.id;
      setTimeout(() => { if ($("#ficha").classList.contains("abierto") && sel.id === id && boton.isConnected) { fichaVuelo = null; cerrarCapa($("#ficha")); } }, 760);
    }
  } else if (e.target.closest("[data-guia]")) abrirGuia();
  else if (o) abrirFicha(o.dataset.otro);
});

(() => {
  const vis = $("#ficha-visor");
  const ficha = $("#ficha");
  const apuntar = (x, y) => {
    const r = vis.getBoundingClientRect();
    vis.style.setProperty("--zx", (Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100).toFixed(1) + "%");
    vis.style.setProperty("--zy", (Math.max(0, Math.min(1, (y - r.top) / r.height)) * 100).toFixed(1) + "%");
  };
  if (finoPuntero) {
    vis.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || ficha.classList.contains("volando")) return; apuntar(e.clientX, e.clientY); vis.classList.add("lupa"); });
    vis.addEventListener("pointerleave", () => vis.classList.remove("lupa"));
  }
  let toque = 0;
  vis.addEventListener("touchend", e => {
    if (e.changedTouches.length !== 1 || arrastre.activo) return;
    const ahora = Date.now();
    const t = e.changedTouches[0];
    if (ahora - toque < 320) {
      e.preventDefault();
      toque = 0;
      if (vis.classList.contains("lupa")) vis.classList.remove("lupa");
      else { apuntar(t.clientX, t.clientY); vis.classList.add("lupa"); }
    } else toque = ahora;
  }, { passive: false });
  vis.addEventListener("touchmove", e => {
    if (!vis.classList.contains("lupa") || e.touches.length !== 1) return;
    e.preventDefault();
    apuntar(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });

  const arrastre = { activo: false, posible: false, decidido: false, y0: 0, x0: 0, dy: 0, muestras: [] };
  const movil = () => matchMedia("(max-width: 860px)").matches;
  ficha.addEventListener("touchstart", e => {
    arrastre.posible = false;
    if (!movil() || !ficha.classList.contains("abierto") || e.touches.length !== 1) return;
    if (e.target.closest(".ficha-visor.lupa, input, textarea, select, .sugeridos-lista")) return;
    const t = e.touches[0];
    Object.assign(arrastre, { posible: ficha.scrollTop <= 0, decidido: false, activo: false, y0: t.clientY, x0: t.clientX, dy: 0, muestras: [[t.clientY, e.timeStamp]] });
  }, { passive: true });
  ficha.addEventListener("touchmove", e => {
    if (!arrastre.posible) return;
    const t = e.touches[0];
    const dy = t.clientY - arrastre.y0, dx = t.clientX - arrastre.x0;
    if (!arrastre.decidido) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      arrastre.decidido = true;
      arrastre.activo = dy > 0 && Math.abs(dy) > Math.abs(dx) && ficha.scrollTop <= 0;
      if (!arrastre.activo) { arrastre.posible = false; return; }
      cortarVuelo();
      ficha.classList.add("arrastrando");
    }
    e.preventDefault();
    arrastre.dy = Math.max(0, dy);
    ficha.style.transform = `translateY(${arrastre.dy.toFixed(1)}px)`;
    $("#fondo").style.opacity = String(1 - Math.min(1, arrastre.dy / Math.max(1, ficha.offsetHeight)) * 0.85);
    arrastre.muestras.push([t.clientY, e.timeStamp]);
    if (arrastre.muestras.length > 6) arrastre.muestras.shift();
  }, { passive: false });
  const soltar = () => {
    if (!arrastre.activo) { arrastre.posible = false; return; }
    arrastre.activo = arrastre.posible = false;
    const m = arrastre.muestras;
    const [ya, ta] = m[0], [yb, tb] = m[m.length - 1];
    const v = tb > ta ? (yb - ya) / (tb - ta) : 0;
    ficha.classList.remove("arrastrando");
    ficha.classList.add("soltando");
    clearTimeout(ficha._suelta);
    ficha._suelta = setTimeout(() => ficha.classList.remove("soltando"), 420);
    $("#fondo").style.opacity = "";
    if (arrastre.dy > Math.min(160, ficha.offsetHeight * 0.25) || v > 0.55) {
      fichaVuelo = null;
      ficha.classList.remove("sin-salto", "volando");
      ficha.style.transform = "";
      cerrarCapa(ficha);
    } else ficha.style.transform = "";
  };
  ficha.addEventListener("touchend", soltar);
  ficha.addEventListener("touchcancel", soltar);
})();

function abrirGuia() {
  $("#guia-tabla").innerHTML = `<thead><tr><th>Producto</th><th>Talla</th><th>Medida</th></tr></thead><tbody>${CMB.guia.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td><td>${esc(c)}</td></tr>`).join("")}</tbody>`;
  abrirCapa($("#guia"));
}
$("#pie-guia").addEventListener("click", abrirGuia);

function abrirCarrito() { pintarCarrito({ abriendo: true }); abrirCapa($("#carrito")); }
deslizarFilas($("#carrito-cuerpo"));
$("#abrir-carrito").addEventListener("click", abrirCarrito);

function htmlKitAviso(calc) {
  const k = calc.kit;
  const min = CMB.ajustes.kitMin;
  const medidor = `<span class="medidor">${Array.from({ length: min }, (_, i) => `<i class="${i < k.cats.length ? "on" : ""}"></i>`).join("")}</span>`;
  if (k.aplica) return `<div class="aviso-kit listo">${medidor}<span>Kit completo: ${k.pct} % menos en todo.</span></div>`;
  return `<div class="aviso-kit">${medidor}<span>Agrega ${k.faltan === 1 ? "1 categoría más" : k.faltan + " categorías más"} y te descontamos ${k.pct} % de todo.</span></div>`;
}

let ultimaClave = null, ultimoGratis = null, celebrarGratis = false;
function montoTxt(v) { return v < 0 ? "−" + Q(-v) : Q(v); }
function contarMonto(el, desde, hasta, dur = 520) {
  if (reducir || desde === hasta || !el) return;
  const t0 = performance.now();
  el.textContent = montoTxt(desde);
  const paso = ahora => {
    if (!el.isConnected) return;
    const k = Math.min(1, (ahora - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = montoTxt(k < 1 ? Math.round((desde + (hasta - desde) * e) * 100) / 100 : hasta);
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
function camionGratis(m) {
  const c = $(".envio-txt .icono", m);
  if (!c) return;
  const rm = m.getBoundingClientRect(), rc = c.getBoundingClientRect();
  if (!rm.width || !rc.width) { chispas(c); return; }
  const sale = rm.right - rc.left + 16;
  const entra = rc.right - rm.left + 16;
  const a = c.animate([
    { transform: "translateX(0px) rotate(0deg)", filter: "blur(0px)", easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    { transform: "translateX(-5px) rotate(-7deg)", filter: "blur(0px)", offset: 0.12, easing: "cubic-bezier(0.77, 0, 0.175, 1)" },
    { transform: `translateX(${sale.toFixed(1)}px) rotate(-3deg)`, filter: "blur(1.2px)", offset: 0.42 },
    { transform: `translateX(${(-entra).toFixed(1)}px) rotate(-3deg)`, filter: "blur(1.2px)", offset: 0.4201, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    { transform: "translateX(0px) rotate(6deg)", filter: "blur(0px)", offset: 0.84, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    { transform: "translateX(0px) rotate(0deg)", filter: "blur(0px)" }
  ], { duration: 1500 });
  m.classList.add("viaja");
  const polvo = document.createElement("span");
  polvo.className = "polvo";
  polvo.style.left = (rc.left - rm.left - 6).toFixed(1) + "px";
  polvo.style.top = (rc.top - rm.top + rc.height - 8).toFixed(1) + "px";
  polvo.innerHTML = "<i></i><i></i><i></i>";
  m.append(polvo);
  $$("i", polvo).forEach((p, k) => p.animate([{ opacity: 0, transform: "translate(0px, 0px) scale(0.6)" }, { opacity: 0.55, transform: `translate(${-6 - k * 7}px, ${-2 - k * 3}px) scale(1)`, offset: 0.4 }, { opacity: 0, transform: `translate(${-14 - k * 12}px, ${-6 - k * 4}px) scale(1.3)` }], { duration: 520, delay: 120 + k * 50, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" }));
  setTimeout(() => polvo.remove(), 900);
  const fin = () => { m.classList.remove("viaja"); if (c.isConnected) chispas(c, 1.2); };
  a.finished.then(fin, () => m.classList.remove("viaja"));
}
function medirCanasta() {
  const cuerpo = $("#carrito-cuerpo");
  if (!$("#carrito").classList.contains("abierto") || !cuerpo.firstElementChild) return null;
  const base = cuerpo.getBoundingClientRect().top - cuerpo.scrollTop;
  const filas = new Map();
  $$(".fila-env", cuerpo).forEach(f => {
    const b = $(".derecha b", f);
    filas.set(f.dataset.clave, { top: f.getBoundingClientRect().top - base, cant: Number($(".num", f).textContent), total: Number(b && b.dataset.monto) });
  });
  const montos = {};
  $$("[data-m]", $("#carrito-pie")).forEach(el => { montos[el.dataset.m] = Number(el.dataset.monto); });
  const barra = $(".envio-barra", cuerpo);
  return { filas, montos, pct: barra ? Number(barra.getAttribute("aria-valuenow")) : null, scroll: cuerpo.scrollTop, base };
}
function vivirCanasta(antes, abriendo) {
  const cuerpo = $("#carrito-cuerpo");
  const visible = abriendo || $("#carrito").classList.contains("abierto");
  if (antes) cuerpo.scrollTop = antes.scroll;
  const filas = $$(".fila-env", cuerpo);
  if (visible && ultimaClave) {
    const f = filas.find(x => x.dataset.clave === ultimaClave);
    if (f) { f.classList.add("nueva"); ultimaClave = null; }
  }
  const barra = $(".envio-barra", cuerpo);
  const relleno = barra && $("span", barra);
  const pct = barra ? Number(barra.getAttribute("aria-valuenow")) : null;
  if (relleno && !reducir) {
    const desde = antes && antes.pct != null ? antes.pct : abriendo ? 0 : null;
    if (desde != null && desde !== pct) relleno.animate([{ clipPath: `inset(0 ${100 - desde}% 0 0 round 999px)` }, { clipPath: `inset(0 ${100 - pct}% 0 0 round 999px)` }], { duration: 760, delay: abriendo ? 260 : 0, easing: CURVA_VUELO, fill: "backwards" });
  }
  const gratis = !!$(".envio-meta.lista", cuerpo);
  if (ultimoGratis === false && gratis) celebrarGratis = true;
  if (!gratis) celebrarGratis = false;
  ultimoGratis = gratis;
  if (visible && celebrarGratis) {
    celebrarGratis = false;
    const m = $(".envio-meta", cuerpo);
    if (m && !reducir) {
      setTimeout(() => {
        if (!m.isConnected) return;
        m.classList.add("celebra");
        camionGratis(m);
      }, abriendo ? 520 : 320);
    }
  }
  if (!antes || reducir) return;
  const base = cuerpo.getBoundingClientRect().top - cuerpo.scrollTop;
  filas.forEach(f => {
    const a = antes.filas.get(f.dataset.clave);
    if (!a) {
      f.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: SUAVE });
      return;
    }
    const dy = a.top - (f.getBoundingClientRect().top - base);
    if (Math.abs(dy) > 0.5) f.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 420, easing: CURVA_VUELO });
    const num = $(".num", f);
    const n = Number(num.textContent);
    if (n !== a.cant) num.animate([{ opacity: 0, transform: `translateY(${n > a.cant ? 70 : -70}%)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: SUAVE });
    const b = $(".derecha b", f);
    if (b) contarMonto(b, a.total, Number(b.dataset.monto), 420);
  });
  $$("[data-m]", $("#carrito-pie")).forEach(el => {
    const v = Number(el.dataset.monto);
    const d = antes.montos[el.dataset.m];
    if (d == null) { el.parentElement.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: SUAVE }); return; }
    contarMonto(el, d, v);
  });
}
function quitarFila(idx, fila, desliz = false) {
  if (fila && fila.classList.contains("saliendo")) return;
  const fuera = () => {
    const [x] = carrito.splice(idx, 1);
    guardarCarrito();
    aviso("Quitaste un producto.", { accion: "Deshacer", fn: () => { carrito.splice(Math.min(idx, carrito.length), 0, x); ultimaClave = x.id + "|" + x.color + "|" + x.talla; guardarCarrito(); } });
  };
  if (!fila || reducir) { fuera(); return; }
  fila.classList.add("saliendo");
  const fc = $(".fila-c", fila);
  const desde = desliz ? getComputedStyle(fc).transform : "none";
  const a = fc.animate([{ transform: desde === "none" ? "translateX(0px)" : desde, opacity: 1 }, { transform: "translateX(-110%)", opacity: 0 }], { duration: 280, easing: SUAVE, fill: "forwards" });
  $(".quitar-fondo", fila)?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: SUAVE, fill: "forwards" });
  a.onfinish = fuera;
}
function deslizarFilas(cuerpo, permitir = null) {
  if (finoPuntero) return;
  let g = null;
  const cerrarOtras = menos => $$(".fila-env.abierta", cuerpo).forEach(f => { if (f === menos) return; f.classList.remove("abierta"); $(".fila-c", f).style.transform = ""; });
  cuerpo.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    const f = e.target.closest(".fila-env");
    const boton = e.target.closest("button, a, input");
    if (!f || f.classList.contains("saliendo") || (boton && !(permitir && boton.matches(permitir)))) { if (!e.target.closest(".quitar-fondo")) cerrarOtras(null); return; }
    cerrarOtras(f);
    g = { f, fc: $(".fila-c", f), x0: e.clientX, y0: e.clientY, base: f.classList.contains("abierta") ? -96 : 0, dx: 0, decidido: false, activo: false, t0: e.timeStamp, id: e.pointerId };
  });
  cuerpo.addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.decidido) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.decidido = true;
      g.activo = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!g.activo) { g = null; return; }
      g.f.classList.add("moviendo");
    }
    g.dx = Math.max(-140, Math.min(0, g.base + dx));
    g.fc.style.transform = `translateX(${g.dx.toFixed(1)}px)`;
    g.f.style.setProperty("--rev", Math.min(1, -g.dx / 96).toFixed(3));
  });
  const fin = e => {
    if (!g || e.pointerId !== g.id) return;
    const h = g;
    g = null;
    if (!h.activo) { if (h.base && !h.decidido) { h.f.classList.remove("abierta"); h.fc.style.transform = ""; h.f.style.setProperty("--rev", "0"); } return; }
    h.f.classList.remove("moviendo");
    cuerpo._sinClic = performance.now();
    const v = (h.dx - h.base) / Math.max(1, e.timeStamp - h.t0);
    if (h.dx < -48 || v < -0.5) { h.f.classList.add("abierta"); h.fc.style.transform = "translateX(-96px)"; h.f.style.setProperty("--rev", "1"); }
    else { h.f.classList.remove("abierta"); h.fc.style.transform = ""; h.f.style.setProperty("--rev", "0"); }
  };
  cuerpo.addEventListener("pointerup", fin);
  cuerpo.addEventListener("pointercancel", fin);
}

function pintarCarrito({ abriendo = false } = {}) {
  const cuerpo = $("#carrito-cuerpo");
  const pie = $("#carrito-pie");
  const antes = abriendo ? null : medirCanasta();
  carrito = carrito.filter(x => CMB.producto(x.id));
  if (!carrito.length) {
    ultimoGratis = false;
    cuerpo.innerHTML = `<div class="carrito-vacio">${ico("canasta", 'style="width:40px;height:40px"')}<strong>Tu canasta está vacía</strong><span>Empieza por lo que más usas.</span><button class="btn oscuro" data-cerrar data-ir="#tienda">Ver la tienda</button></div>`;
    pie.innerHTML = "";
    pie.style.display = "none";
    return;
  }
  pie.style.display = "";
  const calc = CMB.calcular(carrito, null, cupon);
  const meta = CMB.ajustes.envioGratis || 0;
  const pct = meta ? Math.min(100, Math.round((calc.neto / meta) * 100)) : 100;
  const piezas = carrito.reduce((a, x) => a + x.cant, 0);
  cuerpo.innerHTML = `<ol class="flujo" aria-label="Pasos de tu compra"><li class="actual" aria-current="step"><i>1</i>Canasta</li><li><i>2</i>Tus datos</li><li><i>3</i>Entrega</li><li><i>4</i>Pago</li></ol>
    <div class="envio-meta ${calc.faltaGratis > 0 ? "" : "lista"}"><div class="envio-txt">${ico("camion")}<span>${calc.faltaGratis > 0 ? `Te faltan <b>${Q(calc.faltaGratis)}</b> para el envío gratis` : `<b>Tu envío va gratis</b> a todo Guatemala`}</span></div><div class="envio-barra" role="progressbar" aria-label="Avance al envío gratis" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="--pct:${100 - pct}%"></span></div></div>
    <p class="canasta-cuenta">${piezas} ${piezas === 1 ? "pieza" : "piezas"} en tu canasta</p>` + htmlKitAviso(calc) + calc.lineas.map((l, i) => {
    const p = CMB.producto(l.id);
    return `<div class="fila-env" data-clave="${esc(l.id + "|" + l.color + "|" + l.talla)}"><button class="quitar-fondo" data-quitar="${i}" tabindex="-1" aria-hidden="true">${ico("basura")}<span>Quitar</span></button><div class="fila-c">
      <img src="${imagenDe(p, l.color)}" alt="">
      <div><h3>${esc(l.nombre)}</h3><span class="detalle">${esc(l.color)}${l.talla !== "Única" ? " · " + esc(l.talla) : ""} · ${Q(l.precio)} c/u</span>
        <div class="cantidad"><button data-mas="${i}" data-d="-1" aria-label="Quitar uno">−</button><span class="num">${l.cant}</span><button data-mas="${i}" data-d="1" aria-label="Agregar uno">+</button></div></div>
      <div class="derecha"><b data-monto="${l.total}">${Q(l.total)}</b><button class="quitar" data-quitar="${i}" aria-label="Quitar ${esc(l.nombre)}">${ico("basura")}</button></div>
    </div></div>`;
  }).join("") + htmlSugeridos();
  pie.innerHTML = `
    <details class="cupon-plegable" ${cupon ? "open" : ""}><summary>${ico("cupones")} <span>${calc.cupon.ok ? "Cupón " + esc(cupon.toUpperCase()) + " aplicado" : "¿Tienes un cupón?"}</span></summary><div class="campo"><label for="cupon-carrito">Cupón</label><div class="cupon"><input class="entrada-texto" id="cupon-carrito" value="${esc(cupon)}" autocomplete="off" style="text-transform:uppercase;min-height:42px"><button class="btn claro chico" id="aplicar-cupon">Aplicar</button></div><span class="cupon-msg ${calc.cupon.ok ? "ok" : cupon ? "mal" : ""}">${esc(calc.cupon.msg)}</span></div></details>
    <div class="resumen">
      <div><span>Subtotal</span><span data-m="sub" data-monto="${calc.subtotal}">${Q(calc.subtotal)}</span></div>
      ${calc.kit.monto ? `<div class="verde"><span>Kit CUMBRE (−${calc.kit.pct} %)</span><span data-m="kit" data-monto="${-calc.kit.monto}">−${Q(calc.kit.monto)}</span></div>` : ""}
      ${calc.cupon.monto ? `<div class="verde"><span>Cupón ${esc(cupon.toUpperCase())}</span><span data-m="cup" data-monto="${-calc.cupon.monto}">−${Q(calc.cupon.monto)}</span></div>` : ""}
      <div><span>Envío</span><span>${calc.faltaGratis > 0 ? "Se calcula en el pago" : "Gratis"}</span></div>
      <div class="total"><span>Total estimado</span><span data-m="total" data-monto="${calc.neto}">${Q(calc.neto)}</span></div>
    </div>
    <button class="btn ancho-total brilla" id="continuar">${ico("candado")} Continuar a tus datos <svg class="icono flecha-btn"><use href="#i-flecha"/></svg></button>
    <ul class="confianza" aria-label="Compra segura"><li>${ico("escudo")}<span>No pagas nada hasta confirmar</span></li><li>${ico("reloj")}<span>Tus tallas se apartan ${CMB.ajustes.apartadoHoras} h</span></li><li>${ico("cambio")}<span>Cambio de talla en 15 días</span></li></ul>`;
  $$("img[data-src-p]", cuerpo).forEach(img => { const x = CMB.producto(img.dataset.srcP); img.src = imagenDe(x, x.colores[0].n); });
  vivirCanasta(antes, abriendo);
}
function htmlSugeridos() {
  const cats = new Set(carrito.map(x => CMB.producto(x.id).cat));
  const ids = new Set(carrito.map(x => x.id));
  const s = CMB.productos.filter(p => p.activo && !ids.has(p.id) && !cats.has(p.cat) && CMB.totalDisponible(p)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0));
  const lista = (s.length >= 3 ? s : s.concat(CMB.productos.filter(p => p.activo && !ids.has(p.id) && !s.includes(p)))).slice(0, 3);
  if (!lista.length) return "";
  return `<div class="sugeridos"><h3>También le puede servir</h3><div class="sugeridos-lista">${lista.map(p => `<button class="sugerido" data-otro-c="${p.id}"><img alt="" data-src-p="${p.id}"><span>${esc(p.nombre)}</span><b>${Q(p.precio)}</b></button>`).join("")}</div></div>`;
}
$("#carrito").addEventListener("click", e => {
  const m = e.target.closest("[data-mas]");
  const q = e.target.closest("[data-quitar]");
  const o = e.target.closest("[data-otro-c]");
  const ir = e.target.closest("[data-ir]");
  if (m) {
    const it = carrito[Number(m.dataset.mas)];
    const d = Number(m.dataset.d);
    if (d > 0) {
      const p = CMB.producto(it.id);
      if (CMB.disponible(p, it.color, it.talla) <= it.cant) { aviso("No hay más de esa talla.", { tipo: "mal" }); return; }
    }
    if (it.cant + d <= 0) { quitarFila(Number(m.dataset.mas), m.closest(".fila-env")); return; }
    it.cant += d;
    guardarCarrito();
  } else if (q) {
    const f = q.closest(".fila-env");
    quitarFila(Number(q.dataset.quitar), f, !!(f && f.classList.contains("abierta")));
  } else if (o) { abrirFicha(o.dataset.otroC); }
  else if (ir) { setTimeout(() => irA(ir.dataset.ir), 50); }
  else if (e.target.closest("#aplicar-cupon")) { cupon = $("#cupon-carrito").value.trim().toUpperCase(); guardarCarrito(); }
  else if (e.target.closest("#continuar")) { cerrarCapa($("#carrito")); abrirPago(); }
});
$("#carrito").addEventListener("keydown", e => { if (e.target.id === "cupon-carrito" && e.key === "Enter") { e.preventDefault(); $("#aplicar-cupon").click(); } });

function pintarKit() {
  const cats = new Set(carrito.map(x => (CMB.producto(x.id) || {}).cat));
  $("#pasos-kit").innerHTML = CMB.categorias.map((c, i) => `<div class="paso-kit ${cats.has(c.id) ? "hecho" : ""}"><span class="paso-num num">0${i + 1}</span><span class="check" aria-label="${cats.has(c.id) ? "Listo" : "Falta"}">${ico("check", 'style="width:16px;height:16px"')}</span><span class="paso-txt"><b>${esc(c.nombre)}</b><small>${cats.has(c.id) ? "Ya está en tu canasta" : esc(c.frase)}</small></span></div>`).join("");
  const calc = CMB.calcular(carrito, null, "");
  const k = calc.kit;
  $("#kit-pct-t").textContent = CMB.ajustes.kitPct + " %";
  $("#kit-mensaje").innerHTML = !carrito.length ? "Tu canasta está vacía. Empieza por cualquier categoría."
    : k.aplica ? `Kit completo: te ahorras <em>${Q(k.monto)}</em>.`
    : `Llevas ${k.cats.length} de ${CMB.ajustes.kitMin}. Agrega ${k.faltan === 1 ? "una categoría más" : k.faltan + " categorías más"} y ahorras <em>${k.pct} %</em>.`;
}

const pago = { paso: 1, datos: leerLocal("cumbre.datos", {}), zona: null, pedido: null, metodo: "transferencia" };
function itemsPago() { return carrito.map(x => ({ ...x })); }
function abrirPago() {
  if (!carrito.length) return;
  CMB.evento("pago");
  pago.pedido = null;
  const d = pago.datos;
  $("#f-nombre").value = d.nombre || "";
  $("#f-tel").value = d.tel || "";
  $("#f-correo").value = d.correo || "";
  $("#f-dir").value = d.dir || "";
  $("#f-ref").value = d.ref || "";
  $("#f-cupon").value = cupon;
  $("#f-depto").innerHTML = GEO.opcionesDepto(d.depto || "", "Escoge…");
  llenarMunis(d.muni);
  pago.zona = d.zona || sugerirZona();
  pintarZonas();
  Object.keys(reglasCampo).forEach(id => { marcar(id, ""); revisarCampo(id); });
  pago.paso = 1;
  irPaso(1);
  abrirCapa($("#pago"), { fondo: false });
}
function llenarMunis(actual) {
  const ms = GEO.municipios($("#f-depto").value);
  $("#f-muni").innerHTML = `<option value="">${ms.length ? "Escoge…" : "Primero el departamento"}</option>` + ms.map(m => `<option ${m === actual ? "selected" : ""}>${esc(m)}</option>`).join("");
}
function sugerirZona() {
  const d = $("#f-depto").value, m = $("#f-muni").value;
  if (d === "Guatemala") return m === "Guatemala" ? "capital" : "depto";
  return d ? "pais" : "capital";
}
$("#f-depto").addEventListener("change", () => { llenarMunis(); revisarCampo("f-muni"); if (pago.zona !== "tienda") { pago.zona = sugerirZona(); pintarZonas(); } });
$("#f-muni").addEventListener("change", () => { if (pago.zona !== "tienda") { pago.zona = sugerirZona(); pintarZonas(); } });

function pintarZonas() {
  const calc = CMB.calcular(itemsPago(), null, cupon);
  $("#zonas").innerHTML = CMB.ajustes.zonas.map(z => {
    const gratis = z.id !== "tienda" && CMB.ajustes.envioGratis && calc.neto >= CMB.ajustes.envioGratis;
    return `<label class="zona"><input type="radio" name="zona" value="${z.id}" ${pago.zona === z.id ? "checked" : ""}><span><b>${esc(z.nombre)}</b><small>${esc(z.dias)}</small></span><span class="monto">${z.precio === 0 ? "Sin costo" : gratis ? `<s style="color:var(--suave);font-weight:500">${Q(z.precio)}</s> Gratis` : Q(z.precio)}</span></label>`;
  }).join("");
  mostrarDireccion();
  pintarResumenPago();
}
function mostrarDireccion() {
  const d = $("#direccion"), ver = pago.zona !== "tienda";
  const antes = d.style.display !== "none";
  d.style.display = ver ? "" : "none";
  if (ver && !antes && !reducir && $("#pago").classList.contains("abierto")) d.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: SUAVE });
}
$("#zonas").addEventListener("change", e => { pago.zona = e.target.value; mostrarDireccion(); pintarResumenPago(); });

function pintarMetodos() {
  const ok = CMB.contraPermitida(pago.zona);
  const c = CMB.ajustes.contra || {};
  if (!ok && pago.metodo === "contra") pago.metodo = "transferencia";
  const zonasC = (c.zonas || []).filter(id => id !== "tienda").map(id => (CMB.ajustes.zonas.find(z => z.id === id) || {}).nombre).filter(Boolean).join(" y ");
  const enTienda = pago.zona === "tienda";
  const rec = CMB.ajustes.recoger || {};
  $("#metodos").innerHTML = `
    <label class="zona"><input type="radio" name="metodo" value="transferencia" ${pago.metodo === "transferencia" ? "checked" : ""}><span><b>${ico("banco", 'style="width:16px;height:16px;vertical-align:-3px"')} Transferencia bancaria</b><small>Apartamos tus tallas ${CMB.ajustes.apartadoHoras} horas mientras pagas</small></span><span class="monto">Sin recargo</span></label>
    ${c.activo ? `<label class="zona ${ok ? "" : "apagada"}"><input type="radio" name="metodo" value="contra" ${pago.metodo === "contra" ? "checked" : ""} ${ok ? "" : "disabled"}><span><b>${ico("billete", 'style="width:16px;height:16px;vertical-align:-3px"')} ${enTienda ? "Pagar al recoger" : "Contra entrega"}</b><small>${enTienda ? (rec.tarjeta ? "En efectivo o con tarjeta, en la tienda" : "En efectivo, en la tienda") : ok ? "Pagas en efectivo cuando te llega" : "Solo para " + esc(zonasC || "algunas zonas") + " o al recoger en tienda"}</small></span><span class="monto">${enTienda || !Number(c.recargo) ? "Sin recargo" : "+ " + Q(c.recargo)}</span></label>` : ""}`;
  notaMetodo();
  pintarResumenPago();
}
function notaMetodo(animar = false) {
  const nota = $("#nota-metodo");
  const rec = CMB.ajustes.recoger || {};
  nota.innerHTML = pago.metodo === "contra" && pago.zona === "tienda" ? `Te avisamos por WhatsApp cuando esté listo. Lo recoges en <b>${esc(rec.direccion || "la tienda")}</b>, ${esc((rec.horario || "").replace(/^./, x => x.toLowerCase()))}, y pagas ahí.` : pago.metodo === "contra" ? "Te confirmamos por WhatsApp antes de enviarlo. Ten el monto exacto a mano, por favor." : `Al confirmar apartamos tus tallas por <b>${CMB.ajustes.apartadoHoras} horas</b>. Te damos el código para que lo pongas en la descripción de la transferencia.`;
  const b = $("#confirmar");
  if (!b.classList.contains("procesando") && !b.classList.contains("hecho")) b.textContent = pago.metodo === "contra" ? "Confirmar pedido" : "Confirmar y apartar";
  if (animar && !reducir) nota.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: SUAVE });
}
$("#metodos").addEventListener("change", e => { pago.metodo = e.target.value; notaMetodo(true); pintarResumenPago(); });

function pintarResumenPago() {
  const calc = CMB.calcular(itemsPago(), pago.paso >= 2 ? pago.zona : null, cupon, pago.paso >= 3 ? pago.metodo : null);
  const items = pago.pedido ? pago.pedido.items : calc.lineas;
  $("#mini-items").innerHTML = items.map(l => { const p = CMB.producto(l.id); return `<div class="mini-item"><img src="${p ? imagenDe(p, l.color) : placeholder}" alt=""><span>${esc(l.nombre)}<small>${esc(l.color)}${l.talla !== "Única" ? " · " + esc(l.talla) : ""} · ${l.cant} u.</small></span><b class="num">${Q(l.precio * l.cant)}</b></div>`; }).join("");
  const r = pago.pedido || { subtotal: calc.subtotal, kit: calc.kit.monto, descCupon: calc.cupon.monto, envio: calc.envio, recargo: calc.recargo, total: calc.total, cupon: calc.cupon.ok ? cupon : "" };
  const caja = $("#resumen-pago");
  const vivo = $("#pago").classList.contains("abierto") && caja.firstElementChild;
  const antes = {};
  $$("[data-m]", caja).forEach(el => { antes[el.dataset.m] = el.dataset.monto === "" ? null : Number(el.dataset.monto); });
  const celda = (m, v, txt) => `<span data-m="${m}" data-monto="${v == null ? "" : v}">${txt == null ? montoTxt(v) : txt}</span>`;
  const sinEnvio = pago.paso < 2 && !pago.pedido;
  const total = pago.pedido ? r.total : pago.paso < 2 ? calc.neto : calc.total;
  caja.innerHTML = `
    <div><span>Subtotal</span>${celda("sub", r.subtotal)}</div>
    ${r.kit ? `<div class="verde"><span>Kit CUMBRE</span>${celda("kit", -r.kit)}</div>` : ""}
    ${r.descCupon ? `<div class="verde"><span>Cupón ${esc(r.cupon)}</span>${celda("cup", -r.descCupon)}</div>` : ""}
    <div><span>Envío</span>${sinEnvio ? celda("env", null, "Siguiente paso") : r.envio ? celda("env", r.envio) : celda("env", null, "Sin costo")}</div>
    ${r.recargo ? `<div><span>Contra entrega</span>${celda("rec", r.recargo)}</div>` : ""}
    <div class="total"><span>Total</span>${celda("total", total)}</div>`;
  if (!vivo) return;
  $$("[data-m]", caja).forEach(el => {
    const m = el.dataset.m, v = el.dataset.monto === "" ? null : Number(el.dataset.monto);
    if (!(m in antes)) { el.parentElement.classList.add("fila-nueva"); return; }
    if (v != null && antes[m] != null && antes[m] !== v) contarMonto(el, antes[m], v);
    else if (v !== antes[m] && !reducir) el.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: SUAVE });
    if (m === "total" && antes[m] !== v) el.parentElement.classList.add("cambia");
  });
}

function irPaso(n) {
  const antes = pago.paso;
  pago.paso = n;
  const pasos = $("#pago-pasos");
  pasos.style.setProperty("--dx", n > antes ? "32px" : n < antes ? "-32px" : "0px");
  pasos.style.setProperty("--dy", n === antes ? "12px" : "0px");
  $$(".pago-paso", pasos).forEach(el => el.classList.remove("activo"));
  void pasos.offsetWidth;
  $$(".pago-paso", pasos).forEach(el => el.classList.toggle("activo", Number(el.dataset.paso) === n));
  $$("#pasos li").forEach(li => { const p = Number(li.dataset.p); li.classList.toggle("actual", p === Math.min(n, 3)); li.classList.toggle("hecho", p < n); });
  $("#pago-volver").style.visibility = n === 1 || n === 4 ? "hidden" : "visible";
  pintarResumenPago();
  $("#pago").scrollTo({ top: 0 });
}
$$("[data-atras]").forEach(b => b.addEventListener("click", () => irPaso(pago.paso - 1)));
$("#pago-volver").addEventListener("click", () => irPaso(pago.paso - 1));
$("#pago-cerrar").addEventListener("click", () => cerrarCapa($("#pago")));

function sacudir(el) {
  if (reducir || !el) return;
  el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(2px)" }, { transform: "translateX(0)" }], { duration: 380, easing: "linear" });
}
function marcar(id, msg) {
  const el = $("#" + id), c = el.closest(".campo");
  c.classList.toggle("mal", !!msg);
  const e = $(".error", c);
  if (e) e.textContent = msg || "";
  if (msg) sacudir(el);
  return !msg;
}
const digitos = s => s.replace(/\D/g, "");
const reglasCampo = {
  "f-nombre": v => v.trim().length >= 3,
  "f-tel": v => digitos(v).length >= 8,
  "f-correo": v => !!v.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()),
  "f-depto": v => !!v,
  "f-muni": v => !!v,
  "f-dir": v => v.trim().length >= 5
};
function revisarCampo(id) {
  const el = $("#" + id), c = el.closest(".campo");
  const bien = reglasCampo[id](el.value);
  c.classList.toggle("bien", bien);
  if (c.classList.contains("mal") && (bien || (id === "f-correo" && !el.value.trim()))) marcar(id, "");
}
Object.keys(reglasCampo).forEach(id => {
  const el = $("#" + id), c = el.closest(".campo");
  c.classList.add("vivo");
  c.insertAdjacentHTML("beforeend", `<span class="campo-check" aria-hidden="true">${ico("check")}</span>`);
  el.addEventListener("input", () => revisarCampo(id));
  el.addEventListener("change", () => revisarCampo(id));
});
$('[data-paso="1"]').addEventListener("submit", e => {
  e.preventDefault();
  const n = $("#f-nombre").value.trim(), t = $("#f-tel").value.trim(), c = $("#f-correo").value.trim();
  const ok = [
    marcar("f-nombre", n.length < 3 ? "Escribe tu nombre." : ""),
    marcar("f-tel", digitos(t).length < 8 ? "Escribe un número de 8 dígitos." : ""),
    marcar("f-correo", c && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c) ? "Revisa el correo." : "")
  ].every(Boolean);
  if (!ok) { $(".campo.mal input", e.target)?.focus(); return; }
  Object.assign(pago.datos, { nombre: n, tel: t, correo: c });
  guardarLocal("cumbre.datos", pago.datos);
  irPaso(2);
});
$('[data-paso="2"]').addEventListener("submit", e => {
  e.preventDefault();
  if (!pago.zona) { aviso("Escoge cómo lo recibes.", { tipo: "mal" }); return; }
  if (pago.zona !== "tienda") {
    const ok = [
      marcar("f-depto", $("#f-depto").value ? "" : "Escoge el departamento."),
      marcar("f-muni", $("#f-muni").value ? "" : "Escoge el municipio."),
      marcar("f-dir", $("#f-dir").value.trim().length < 5 ? "Escribe la dirección." : "")
    ].every(Boolean);
    if (!ok) return;
  }
  Object.assign(pago.datos, { zona: pago.zona, depto: $("#f-depto").value, muni: $("#f-muni").value, dir: $("#f-dir").value.trim(), ref: $("#f-ref").value.trim() });
  guardarLocal("cumbre.datos", pago.datos);
  irPaso(3);
  pintarMetodos();
});
function aplicarCuponPago() {
  cupon = $("#f-cupon").value.trim().toUpperCase();
  guardarLocal("cumbre.cupon", cupon);
  const calc = CMB.calcular(itemsPago(), pago.zona, cupon);
  const m = $("#cupon-msg-pago");
  m.innerHTML = calc.cupon.ok ? `<span class="ok-check verde">${ico("check")}</span>${esc(calc.cupon.msg)}` : esc(calc.cupon.msg);
  m.className = "cupon-msg " + (calc.cupon.ok ? "ok" : cupon ? "mal" : "");
  if (!calc.cupon.ok && cupon) sacudir($("#f-cupon"));
  pintarResumenPago();
  pintarCarrito();
}
$("#aplicar-cupon-pago").addEventListener("click", aplicarCuponPago);
$("#f-cupon").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicarCuponPago(); } });

$("#confirmar").addEventListener("click", () => {
  const b = $("#confirmar");
  if (b.disabled) return;
  b.disabled = true;
  const r = CMB.pedir({
    cliente: { nombre: pago.datos.nombre, tel: pago.datos.tel, correo: pago.datos.correo },
    entrega: { zona: pago.zona, depto: pago.zona === "tienda" ? "" : pago.datos.depto, muni: pago.zona === "tienda" ? "" : pago.datos.muni, dir: pago.zona === "tienda" ? "" : pago.datos.dir, ref: pago.datos.ref || "", notas: $("#f-notas").value.trim() },
    items: itemsPago(),
    cupon,
    metodo: pago.metodo
  });
  if (r.error) { b.disabled = false; aviso(esc(r.error), { tipo: "mal", ms: 5000 }); return; }
  pago.pedido = r.pedido;
  recordar(r.pedido);
  carrito = [];
  cupon = "";
  guardarCarrito();
  b.style.width = b.offsetWidth + "px";
  b.classList.add("procesando");
  b.innerHTML = `<span class="ruedita" aria-hidden="true"></span><span class="solo-lector">Confirmando tu pedido</span>`;
  const fin = () => {
    b.classList.remove("procesando", "hecho");
    b.style.width = "";
    b.disabled = false;
    notaMetodo();
    CMB.evento("compra", { codigo: r.pedido.codigo, total: r.pedido.total });
    compraHecha = true;
    if (r.pedido.metodo === "contra") pintarListoContra(r.pedido); else pintarTransferir();
    irPaso(4);
  };
  setTimeout(() => {
    b.classList.replace("procesando", "hecho");
    b.innerHTML = `<span class="ok-check">${ico("check")}</span><span class="solo-lector">Pedido confirmado</span>`;
    setTimeout(fin, reducir ? 200 : 560);
  }, reducir ? 250 : 720);
});
function codigoVivo(c) {
  return `<span class="solo-lector">${c}</span><span class="letras" aria-hidden="true">${[...c].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join("")}</span>`;
}
function selloListo(raiz, dibuja) {
  const s = $(".sello", raiz);
  if (!s) return;
  s.classList.toggle("dibuja", dibuja);
  if (dibuja) setTimeout(() => chispas(s, 2.2), 520);
}

function filaCopiar(etq, valor, copiable = true) {
  return `<div class="fila-t"><span>${etq}</span><b>${esc(valor)}${copiable ? `<button class="copiar" data-copiar="${esc(valor)}">Copiar</button>` : ""}</b></div>`;
}
function htmlTicket(ped) {
  const b = CMB.ajustes.banco;
  return `<div class="ticket">
    <span class="antetitulo">Transfiere a</span>
    ${filaCopiar("Banco", b.banco, false)}
    ${filaCopiar("Cuenta " + b.tipo.toLowerCase(), b.numero)}
    ${filaCopiar("A nombre de", b.nombre, false)}
    ${filaCopiar("Descripción", ped.codigo)}
    <div class="linea-corte"></div>
    <span style="color:#aab0b9;font-size:var(--t-s)">Total a transferir</span>
    <span class="grande">${Q(ped.total)}</span>
  </div>`;
}
function htmlSubir(ped) {
  return `<div class="tarjeta-blanca" data-subir="${ped.codigo}">
    <h2>Sube tu comprobante</h2>
    <label class="subir" tabindex="0">
      ${ico("subir", 'style="width:32px;height:32px"')}
      <strong>Toca para escoger la foto o el PDF</strong>
      <small>Lo leemos aquí mismo para revisar el monto. No sale de tu teléfono hasta que lo envíes.</small>
      <input type="file" accept="image/*,application/pdf" class="sr" data-archivo>
    </label>
    <div data-lectura></div>
  </div>`;
}
function pintarTransferir() {
  const ped = pago.pedido;
  $("#paso-transferir").innerHTML = `
    <div class="tarjeta-blanca">
      <span class="antetitulo" style="color:var(--rosa-osc)">Pedido apartado</span>
      <h2>Tu código es <span class="codigo">${codigoVivo(ped.codigo)}</span></h2>
      <p style="margin:0;color:var(--suave)">Tus tallas quedan apartadas ${CMB.ajustes.apartadoHoras} horas. Haz la transferencia con el código en la descripción y sube el comprobante.</p>
      ${htmlTicket(ped)}
      ${htmlVence(ped)}
    </div>
    ${htmlSubir(ped)}
    <div class="navegacion-pago"><button class="btn claro" type="button" id="luego">Lo subo después</button></div>`;
  activarSubir($("#paso-transferir"), ped, () => pintarListo(ped, true));
  $("#luego").onclick = () => pintarListo(ped, false);
  const g = $("#paso-transferir .ticket .grande");
  if (g && !reducir) { g.textContent = montoTxt(0); setTimeout(() => contarMonto(g, 0, ped.total, 900), 860); }
}

document.addEventListener("click", async e => {
  const c = e.target.closest("[data-copiar]");
  if (!c) return;
  try {
    await navigator.clipboard.writeText(c.dataset.copiar);
    clearTimeout(c._t);
    c.innerHTML = `${ico("check")}Copiado`;
    c.classList.add("hecho");
    c._t = setTimeout(() => { c.textContent = "Copiar"; c.classList.remove("hecho"); }, 1400);
  }
  catch (err) { aviso("No se pudo copiar. Mantén presionado el texto.", { tipo: "mal" }); }
});

async function achicar(archivo) {
  let blob = archivo;
  if (archivo.type === "application/pdf" || /\.pdf$/i.test(archivo.name)) blob = await CMB_OCR.pdfAImagen(archivo);
  const url = URL.createObjectURL(blob);
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
  const k = Math.min(1, 1100 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return { dataUrl: c.toDataURL("image/jpeg", 0.72), blob };
}

function activarSubir(raiz, ped, alEnviar) {
  const caja = $("[data-subir]", raiz);
  const zona = $(".subir", caja);
  const input = $("[data-archivo]", caja);
  const lectura = $("[data-lectura]", caja);
  zona.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  ["dragenter", "dragover"].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.add("encima"); }));
  ["dragleave", "drop"].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.remove("encima"); }));
  zona.addEventListener("drop", e => { if (e.dataTransfer.files[0]) leer(e.dataTransfer.files[0]); });
  input.addEventListener("change", () => { if (input.files[0]) leer(input.files[0]); });

  async function leer(archivo) {
    if (archivo.size > 12e6) { aviso("El archivo es muy pesado. Prueba con una captura de pantalla.", { tipo: "mal" }); return; }
    lectura.innerHTML = `<div class="lectura"><span role="status">Abriendo el comprobante…</span><div class="progreso"><i style="--p:0.05"></i></div></div>`;
    let img;
    try { img = await achicar(archivo); } catch (err) { lectura.innerHTML = `<p class="cupon-msg mal">No pudimos abrir ese archivo. Prueba con una foto.</p>`; return; }
    lectura.innerHTML = `<div class="vista-comp escaneando"><div class="comp-foto"><img src="${img.dataUrl}" alt="Tu comprobante"><i class="escaner" aria-hidden="true"></i></div><div class="lectura"><span role="status">Leyendo el comprobante…</span><div class="progreso"><i style="--p:0.05"></i></div></div></div>`;
    let r = null;
    const inicio = performance.now();
    try {
      r = await CMB_OCR.leer(img.blob, ped.total, p => { const i = $(".progreso i", lectura); if (i) i.style.setProperty("--p", Math.max(0.05, p)); });
    } catch (err) { r = null; }
    const falta = reducir ? 0 : 1500 - (performance.now() - inicio);
    if (falta > 0) await new Promise(ok => setTimeout(ok, falta));
    const coincide = r && r.monto != null && Math.abs(r.monto - ped.total) < 0.01;
    lectura.innerHTML = `<div class="vista-comp leido">
      <div class="comp-foto"><img src="${img.dataUrl}" alt="Tu comprobante"></div>
      <div class="lectura">
        ${r ? `<div class="lee" style="--i:0"><span>Banco</span><b>${esc(r.banco || "No se leyó")}</b></div>
        <div class="lee" style="--i:1"><span>Monto</span><b class="${coincide ? "ok" : "mal"}">${r.monto != null ? Q(r.monto) : "No se leyó"}${coincide ? `<span class="ok-check verde">${ico("check")}</span><span class="solo-lector">Coincide</span>` : ""}</b></div>
        <div class="lee" style="--i:2"><span>Referencia</span><b>${esc(r.referencia || "No se leyó")}</b></div>
        <div class="lee" style="--i:3"><span>Fecha</span><b>${esc(r.fecha || "No se leyó")}</b></div>` : `<div class="lee" style="--i:0"><span>No pudimos leerlo solo, pero lo revisamos a mano.</span></div>`}
        ${r && !coincide && r.monto != null ? `<p class="cupon-msg mal lee" style="margin:6px 0 0;--i:4">El monto no coincide con ${Q(ped.total)}. Revísalo antes de enviar.</p>` : ""}
      </div>
    </div>
    <div class="navegacion-pago" style="margin-top:var(--s4)"><button class="btn claro chico" type="button" data-otra>Escoger otra</button><button class="btn" type="button" data-enviar>Enviar comprobante</button></div>`;
    $("[data-otra]", lectura).onclick = () => input.click();
    $("[data-enviar]", lectura).onclick = () => {
      CMB.adjuntarComprobante(ped.codigo, img.dataUrl, r ? { banco: r.banco, monto: r.monto, referencia: r.referencia, fecha: r.fecha } : null);
      alEnviar();
    };
  }
}

function mensajeWa(ped) {
  const lineas = ped.items.map(i => `• ${i.cant} × ${i.nombre} (${i.color}${i.talla !== "Única" ? ", " + i.talla : ""}) — ${Q(i.precio * i.cant)}`);
  return [`Hola CUMBRE, hice el pedido ${ped.codigo}.`, "", ...lineas, "", `Total: ${Q(ped.total)}`, `A nombre de: ${ped.cliente.nombre}`].join("\n");
}

function htmlVence(ped) {
  return `<div class="vence"><span>${ico("reloj")} Tu apartado vence en <b data-vence="${CMB.vence(ped)}">${restante(CMB.vence(ped))}</b></span><span class="vence-acc"><button class="btn claro chico" type="button" data-ics="${ped.codigo}">${ico("calendario")} Recordármelo</button><button class="btn claro chico" type="button" data-resumen="${ped.codigo}">${ico("descargar")} Resumen PDF</button></span></div>`;
}
function restante(fin) {
  const ms = fin - Date.now();
  if (ms <= 0) return "unos minutos";
  const h = Math.floor(ms / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return h ? `${h} h ${m} min` : `${m} min`;
}
setInterval(() => $$("[data-vence]").forEach(el => { el.textContent = restante(Number(el.dataset.vence)); }), 30000);

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function recordatorio(ped) {
  const b = CMB.ajustes.banco;
  const fin = new Date(CMB.vence(ped));
  const ini = new Date(Math.max(Date.now() + 36e5, fin.getTime() - 4 * 36e5));
  const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const t = s => String(s).replace(/[\\;,]/g, m => "\\" + m);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CUMBRE//Tienda//ES", "BEGIN:VEVENT", `UID:${ped.codigo}@cumbre`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(ini)}`, `DTEND:${f(new Date(ini.getTime() + 30 * 6e4))}`, `SUMMARY:${t(`Transferir ${Q(ped.total)} a CUMBRE (${ped.codigo})`)}`, `DESCRIPTION:${t(`${b.banco} · cuenta ${b.tipo.toLowerCase()} ${b.numero} a nombre de ${b.nombre}. Pon ${ped.codigo} en la descripción y sube el comprobante en Mi pedido.`)}`, "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:CUMBRE", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  descargar(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `${ped.codigo}-recordatorio.ics`);
}
function imprimir(html) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  f.setAttribute("aria-hidden", "true");
  document.body.append(f);
  f.onload = async () => {
    try { await Promise.race([f.contentDocument.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    f.contentWindow.focus();
    f.contentWindow.print();
    setTimeout(() => f.remove(), 60000);
  };
  f.srcdoc = html;
}
function resumenPdf(ped) {
  const b = CMB.ajustes.banco;
  const z = (CMB.ajustes.zonas.find(x => x.id === ped.entrega.zona) || {}).nombre || "";
  const fila = (a, v, cl = "") => `<tr class="${cl}"><td>${a}</td><td class="d">${v}</td></tr>`;
  imprimir(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Pedido ${ped.codigo} · CUMBRE</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>
    @page{size:letter;margin:16mm}*{box-sizing:border-box}body{margin:0;font-family:Archivo,sans-serif;color:#0d1326;font-size:12px}
    .cab{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:14px;border-bottom:3px solid #0a0f1f}
    .marca{display:flex;align-items:center;gap:10px;font-weight:900;font-size:22px;letter-spacing:.06em;font-stretch:125%}
    h1{margin:18px 0 4px;font-size:22px;font-stretch:118%;text-transform:uppercase}.suave{color:#4e5774}
    .dos{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:16px 0}.caja{padding:12px;border:1px solid #d6dbeb;border-radius:10px}.caja b{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#4e5774;margin-bottom:6px}
    table{width:100%;border-collapse:collapse}th,td{padding:8px 6px;border-bottom:1px solid #e3e6f2;text-align:left}th{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#4e5774}.d{text-align:right;font-variant-numeric:tabular-nums}
    .tot td{border:0;padding:4px 6px}.gran td{font-size:16px;font-weight:900;border-top:2px solid #0a0f1f;padding-top:8px}.verde td{color:#17804a}
    .pie{margin-top:22px;padding:12px;border-radius:10px;background:#eef0f8}
  </style></head><body>
    <div class="cab"><span class="marca"><svg width="30" height="30" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span><span class="suave">Supera tus límites. Conquista tu cima.</span></div>
    <h1>Pedido ${ped.codigo}</h1><div class="suave">${new Date(ped.t).toLocaleString("es-GT", { dateStyle: "long", timeStyle: "short" })} · ${esc(CMB.estadoN(ped.estado))}</div>
    <div class="dos"><div class="caja"><b>Cliente</b>${esc(ped.cliente.nombre)}<br>${esc(ped.cliente.tel)}${ped.cliente.correo ? "<br>" + esc(ped.cliente.correo) : ""}</div>
    <div class="caja"><b>Entrega</b>${esc(z)}${ped.entrega.zona === "tienda" ? "" : `<br>${esc(ped.entrega.dir)}<br>${esc(ped.entrega.muni)}, ${esc(ped.entrega.depto)}`}</div></div>
    <table><thead><tr><th>Producto</th><th>Variante</th><th class="d">Cant.</th><th class="d">Precio</th><th class="d">Total</th></tr></thead><tbody>
    ${ped.items.map(i => `<tr><td>${esc(i.nombre)}</td><td>${esc(i.color)}${i.talla !== "Única" ? " · " + esc(i.talla) : ""}</td><td class="d">${i.cant}</td><td class="d">${Q(i.precio)}</td><td class="d">${Q(i.precio * i.cant)}</td></tr>`).join("")}
    </tbody></table>
    <table style="width:280px;margin-left:auto;margin-top:10px" class="tot">${fila("Subtotal", Q(ped.subtotal))}${ped.kit ? fila("Kit CUMBRE", "−" + Q(ped.kit), "verde") : ""}${ped.descCupon ? fila("Cupón " + esc(ped.cupon), "−" + Q(ped.descCupon), "verde") : ""}${fila("Envío", ped.envio ? Q(ped.envio) : "Sin costo")}${ped.recargo ? fila("Contra entrega", Q(ped.recargo)) : ""}${fila("Total", Q(ped.total), "gran")}</table>
    <div class="pie">${ped.metodo === "contra" ? `<b>Pago contra entrega.</b> Pagas ${Q(ped.total)} en efectivo al recibir.` : `<b>Pago por transferencia.</b> ${esc(b.banco)} · cuenta ${esc(b.tipo.toLowerCase())} ${esc(b.numero)} a nombre de ${esc(b.nombre)}. Escribe <b>${ped.codigo}</b> en la descripción.`}</div>
  </body></html>`);
}
document.addEventListener("click", e => {
  const i = e.target.closest("[data-ics]");
  const r = e.target.closest("[data-resumen]");
  const ped = (i || r) && CMB.pedido((i || r).dataset.ics || (i || r).dataset.resumen);
  if (!ped) return;
  if (i) recordatorio(ped); else resumenPdf(ped);
});

function pintarListoContra(ped) {
  $("#paso-transferir").innerHTML = `<div class="tarjeta-blanca listo-pedido">
    <span class="sello">${ico("check", 'style="width:34px;height:34px"')}</span>
    <h2>Pedido confirmado</h2>
    <span class="codigo">${codigoVivo(ped.codigo)}</span>
    <p style="margin:0;color:var(--suave);max-width:44ch">${ped.entrega.zona === "tienda" ? `Te avisamos por WhatsApp cuando esté listo para recoger en ${esc((CMB.ajustes.recoger || {}).direccion || "la tienda")}. Pagas <b style="color:var(--texto)">${Q(ped.total)}</b> al recogerlo.` : `Te escribimos por WhatsApp para coordinar la entrega. Pagas <b style="color:var(--texto)">${Q(ped.total)}</b> en efectivo cuando te llegue.`}</p>
    ${htmlOtroCel(ped, true)}
    <div class="navegacion-pago" style="justify-content:center">
      <button class="btn claro" type="button" data-resumen="${ped.codigo}">${ico("descargar")} Resumen PDF</button>
      <a class="btn claro" href="${CMB.waUrl(mensajeWa(ped))}" target="_blank" rel="noopener">${ico("chat")} Avisar por WhatsApp</a>
      <button class="btn oscuro" type="button" id="ver-mio">Ver mi pedido</button>
    </div>
  </div>`;
  $("#pasos").querySelectorAll("li").forEach(li => { li.classList.remove("actual"); li.classList.add("hecho"); });
  pintarQRs($("#paso-transferir"));
  selloListo($("#paso-transferir"), true);
  $("#ver-mio").onclick = () => { cerrarCapa($("#pago")); abrirPedido(ped); };
}

function pintarListo(ped, subido) {
  $("#paso-transferir").innerHTML = `<div class="tarjeta-blanca listo-pedido">
    <span class="sello">${ico(subido ? "check" : "reloj", 'style="width:34px;height:34px"')}</span>
    <h2>${subido ? "Recibimos tu comprobante" : "Tu pedido está apartado"}</h2>
    <span class="codigo">${codigoVivo(ped.codigo)}</span>
    <p style="margin:0;color:var(--suave);max-width:44ch">${subido ? "Lo revisamos y te avisamos por WhatsApp cuando el pago esté aprobado. Puedes ver el avance en «Mi pedido»." : `Tienes ${CMB.ajustes.apartadoHoras} horas para transferir. Cuando tengas el comprobante, súbelo en «Mis pedidos»: el paquete de arriba.`}</p>
    ${subido ? "" : htmlVence(ped)}
    ${htmlOtroCel(ped, true)}
    <div class="navegacion-pago" style="justify-content:center">
      ${subido ? `<button class="btn claro" type="button" data-resumen="${ped.codigo}">${ico("descargar")} Resumen PDF</button>` : ""}
      <a class="btn claro" href="${CMB.waUrl(mensajeWa(ped))}" target="_blank" rel="noopener">${ico("chat")} Avisar por WhatsApp</a>
      <button class="btn oscuro" type="button" id="ver-mio">Ver mi pedido</button>
    </div>
  </div>`;
  $("#pasos").querySelectorAll("li").forEach(li => { li.classList.remove("actual"); li.classList.add("hecho"); });
  pintarQRs($("#paso-transferir"));
  selloListo($("#paso-transferir"), subido);
  $("#ver-mio").onclick = () => { cerrarCapa($("#pago")); abrirPedido(ped); };
}

let miPedido = null;
let mios = leerLocal("cumbre.mios", []);
(() => {
  const u = leerLocal("cumbre.ultimo", null);
  if (u) { const p = CMB.buscarPedido(u.codigo, u.tel); if (p && !mios.includes(CMB.seguimiento(p))) mios.unshift(CMB.seguimiento(p)); try { localStorage.removeItem("cumbre.ultimo"); } catch (e) {} guardarLocal("cumbre.mios", mios); }
})();
const ACTIVOS = new Set(["recibido", "revision", "pagado", "preparando", "enviado"]);
function misPedidos() { return mios.map(s => CMB.porSeguimiento(s)).filter(Boolean); }
function recordar(p) {
  const s = CMB.seguimiento(p);
  mios = [s, ...mios.filter(x => x !== s)].slice(0, 30);
  guardarLocal("cumbre.mios", mios);
  pintarPuntoPedidos();
}
function olvidar(s) {
  mios = mios.filter(x => x !== s);
  guardarLocal("cumbre.mios", mios);
  pintarPuntoPedidos();
}
let brillaPed = null;
function medirPeds() {
  const caja = $("#mped-lista");
  if (!$("#mispedidos").classList.contains("abierto")) return null;
  const base = caja.getBoundingClientRect().top;
  const filas = new Map();
  $$(".ped-env", caja).forEach(f => filas.set(f.dataset.ped, { top: f.getBoundingClientRect().top - base, e: $(".chip-e", f).dataset.e }));
  return { filas, vacio: !filas.size };
}
function vivirPeds(antes) {
  const caja = $("#mped-lista");
  const filas = $$(".ped-env", caja);
  if (brillaPed) { const f = filas.find(x => x.dataset.ped === brillaPed); if (f) f.classList.add("nueva"); brillaPed = null; }
  if (!antes || reducir) return;
  const entra = (el, d = 0) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: d, easing: SUAVE, fill: "backwards" });
  if (antes.vacio !== !filas.length) { [...caja.children].forEach((el, i) => entra(el, i * 50)); return; }
  const base = caja.getBoundingClientRect().top;
  filas.forEach(f => {
    const a = antes.filas.get(f.dataset.ped);
    if (!a) { entra(f); return; }
    const dy = a.top - (f.getBoundingClientRect().top - base);
    if (Math.abs(dy) > 0.5) f.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 440, easing: CURVA_VUELO });
    const chip = $(".chip-e", f);
    if (chip.dataset.e !== a.e) {
      chip.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 120, easing: SUAVE, fill: "backwards" });
      $(".ped-ico", f).animate([{ transform: "scale(1)" }, { transform: "scale(1.12) rotate(-6deg)" }, { transform: "scale(1)" }], { duration: 460, easing: SUAVE });
    }
  });
}
function quitarPed(s, fila, desliz = false) {
  if (fila && fila.classList.contains("saliendo")) return;
  const idx = mios.indexOf(s);
  const fuera = () => {
    const antes = medirPeds();
    olvidar(s);
    pintarMisPedidos();
    vivirPeds(antes);
    aviso("Lo quitamos de este dispositivo. El pedido sigue activo.", { accion: "Deshacer", fn: () => {
      const a = medirPeds();
      mios = mios.filter(x => x !== s);
      mios.splice(Math.max(0, Math.min(idx, mios.length)), 0, s);
      guardarLocal("cumbre.mios", mios);
      pintarPuntoPedidos();
      brillaPed = s;
      pintarMisPedidos();
      vivirPeds(a);
    } });
  };
  if (!fila || reducir) { fuera(); return; }
  fila.classList.add("saliendo");
  const fc = $(".fila-c", fila);
  const desde = desliz ? getComputedStyle(fc).transform : "none";
  const an = fc.animate([{ transform: desde === "none" ? "translateX(0px)" : desde, opacity: 1 }, { transform: "translateX(-110%)", opacity: 0 }], { duration: 280, easing: SUAVE, fill: "forwards" });
  $(".quitar-fondo", fila)?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: SUAVE, fill: "forwards" });
  an.finished.then(fuera, () => {});
}
function pintarPuntoPedidos() {
  const n = misPedidos().filter(p => ACTIVOS.has(p.estado)).length;
  const punto = $("#punto-ped");
  const estaba = !punto.hidden;
  punto.hidden = !n;
  if (n && !estaba && !reducir) punto.animate([{ opacity: 0, transform: "scale(0.5)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: SUAVE });
  $("#abrir-pedidos").setAttribute("aria-label", n ? `Mis pedidos, ${n} en curso` : "Mis pedidos");
}
const fechaCorta = t => new Date(t).toLocaleDateString("es-GT", { day: "numeric", month: "short" });
function filaPedido(p, quitar) {
  const s = CMB.seguimiento(p);
  const piezas = p.items.reduce((a, i) => a + i.cant, 0);
  const vivo = ACTIVOS.has(p.estado);
  const fila = `<div class="ped-fila${quitar ? " fila-c" : ""}"><button type="button" class="ped-abrir" data-abrir-ped="${s}"><span class="ped-ico">${ico("paquete")}</span><span class="ped-info"><b>${p.codigo}</b><small>${fechaCorta(p.t)} · ${piezas} ${piezas === 1 ? "pieza" : "piezas"}</small></span><span class="ped-der"><i class="chip-e${vivo ? " vivo" : ""}" data-e="${p.estado}">${vivo ? `<span class="chip-punto" aria-hidden="true"></span>` : ""}${esc(CMB.estadoN(p.estado))}</i><b>${Q(p.total)}</b></span></button>${quitar ? `<button type="button" class="quitar" data-olvidar="${s}" aria-label="Quitar ${p.codigo} de este dispositivo">${ico("x")}</button>` : ""}</div>`;
  return quitar ? `<div class="fila-env ped-env" data-ped="${s}"><button type="button" class="quitar-fondo" data-olvidar="${s}" tabindex="-1" aria-hidden="true">${ico("basura")}<span>Quitar</span></button>${fila}</div>` : fila;
}
function pintarMisPedidos() {
  CMB.recargar();
  const lista = misPedidos();
  $("#mped-lista").innerHTML = lista.length
    ? `<p class="mped-nota">${ico("candado")} Guardados en este dispositivo. Nadie más los ve aquí.</p>${lista.map(p => filaPedido(p, true)).join("")}`
    : `<div class="carrito-vacio">${ico("paquete", 'style="width:40px;height:40px"')}<strong>Aún no hay pedidos aquí</strong><span>Cuando compres desde este dispositivo, tu pedido queda guardado y lo sigues con un toque.</span></div>`;
}
let modoBusca = "codigo";
$("#mispedidos").addEventListener("click", e => {
  const a = e.target.closest("[data-abrir-ped]");
  const o = e.target.closest("[data-olvidar]");
  const m = e.target.closest("[data-modo]");
  if (a && performance.now() - ($("#mped-lista")._sinClic || 0) > 400) { const p = CMB.porSeguimiento(a.dataset.abrirPed); if (p) abrirPedido(p); }
  if (o) { const f = o.closest(".ped-env"); quitarPed(o.dataset.olvidar, f, !!(f && f.classList.contains("abierta"))); }
  if (m) {
    modoBusca = m.dataset.modo;
    $$("#mispedidos [data-modo]").forEach(b => b.setAttribute("aria-selected", String(b === m)));
    const tel = modoBusca === "tel";
    $("#bp-etq").textContent = tel ? "Teléfono con el que compraste" : "Código de seguimiento";
    if (!reducir) $("#bp-etq").animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: SUAVE });
    const i = $("#bp-dato");
    i.closest(".campo").classList.remove("mal");
    i.value = "";
    i.placeholder = tel ? "5555 1234" : "CMB-1048-K7QM";
    i.inputMode = tel ? "tel" : "text";
    i.autocapitalize = tel ? "off" : "characters";
    $("#bp-msg").textContent = "";
    $("#bp-res").innerHTML = "";
    i.focus();
  }
});
$("#bp-forma").addEventListener("submit", e => {
  e.preventDefault();
  CMB.recargar();
  const v = $("#bp-dato").value.trim();
  const msg = $("#bp-msg");
  msg.textContent = "";
  $("#bp-dato").closest(".campo").classList.remove("mal");
  $("#bp-res").innerHTML = "";
  const falla = texto => {
    msg.textContent = texto;
    $("#bp-dato").closest(".campo").classList.add("mal");
    sacudir($("#bp-dato"));
    if (!reducir) msg.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: SUAVE });
  };
  if (modoBusca === "codigo") {
    const p = CMB.porSeguimiento(v);
    if (!p) { falla("Ese código no coincide. Revisa que lleve las 4 letras del final."); return; }
    $("#bp-dato").value = "";
    abrirPedido(p);
    return;
  }
  const ps = CMB.pedidosDeTel(v);
  if (!ps.length) { falla("No hay pedidos con ese teléfono. Escribe los 8 dígitos."); return; }
  $("#bp-res").innerHTML = `<p class="mped-nota">Encontramos ${ps.length} ${ps.length === 1 ? "pedido" : "pedidos"}. Al abrirlo queda guardado aquí.</p>` + ps.map(p => filaPedido(p, false)).join("");
  if (!reducir) [...$("#bp-res").children].forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: i * 60, easing: SUAVE, fill: "backwards" }));
});
$("#bp-dato").addEventListener("input", () => { $("#bp-dato").closest(".campo").classList.remove("mal"); $("#bp-msg").textContent = ""; });
$("#abrir-pedidos").addEventListener("click", () => { pintarMisPedidos(); abrirCapa($("#mispedidos")); });
deslizarFilas($("#mped-lista"), ".ped-abrir");

let qrListo = null;
function cargarQR() {
  if (window.qrcode) return Promise.resolve();
  if (!qrListo) qrListo = new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
  return qrListo;
}
function enlacePedido(p) { return location.origin + location.pathname + "?pedido=" + CMB.seguimiento(p); }
function pintarQRs(raiz) {
  const cajas = $$("[data-qr]", raiz);
  if (!cajas.length) return;
  cargarQR().then(() => cajas.forEach(c => {
    const q = window.qrcode(0, "M");
    q.addData(c.dataset.qr);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) d += `M${k} ${r}h1v1h-1z`;
    c.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Código QR del pedido" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#0a0f1f"/></svg>`;
    if (reducir) return;
    const sv = $("svg", c);
    const alto = sv.getBoundingClientRect().height;
    if (!alto) return;
    sv.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }], { duration: 950, easing: SUAVE });
    const barra = document.createElement("i");
    barra.className = "qr-barra";
    c.append(barra);
    barra.animate([{ transform: "translateY(0px)", opacity: 1 }, { transform: `translateY(${alto.toFixed(1)}px)`, opacity: 1, offset: 0.8 }, { transform: `translateY(${alto.toFixed(1)}px)`, opacity: 0 }], { duration: 950, easing: SUAVE, fill: "forwards" }).onfinish = () => barra.remove();
  })).catch(() => cajas.forEach(c => { c.innerHTML = `<span class="qr-falla">Sin conexión para el QR. Usa el código.</span>`; }));
}
function htmlOtroCel(p, abierto) {
  const s = CMB.seguimiento(p);
  const url = enlacePedido(p);
  return `<details class="otro-cel" ${abierto ? "open" : ""}><summary>${ico("qr")} <span>Código QR de tu pedido</span></summary><div class="otro-cel-in"><div class="qr" data-qr="${esc(url)}"></div><div class="otro-cel-txt"><span>Código de seguimiento</span><b class="num">${codigoVivo(s)}</b><div class="fila-botones"><button class="btn claro chico" type="button" data-copiar="${s}">Copiar</button><button class="btn claro chico" type="button" data-copiar-enlace="${esc(url)}">Copiar enlace</button></div><small>Escanéalo con la cámara de otro teléfono o escribe el código en «Mis pedidos».</small></div></div></details>`;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-copiar-enlace]");
  if (!b) return;
  try {
    await navigator.clipboard.writeText(b.dataset.copiarEnlace);
    clearTimeout(b._t);
    b.innerHTML = `${ico("check")}Enlace copiado`;
    b.classList.add("hecho");
    b._t = setTimeout(() => { b.textContent = "Copiar enlace"; b.classList.remove("hecho"); }, 1400);
  } catch (er) { aviso("No se pudo copiar. Mantén presionado el código.", { tipo: "mal" }); }
});
function abrirPedido(p) {
  const s = CMB.seguimiento(p);
  const nuevo = !mios.includes(s);
  miPedido = { codigo: p.codigo, tel: p.cliente.tel, visto: null };
  recordar(p);
  pintarMiPedido();
  abrirCapa($("#mipedido"), { alCerrar: () => {
    if (!$("#mispedidos").classList.contains("abierto")) return;
    const antes = medirPeds();
    if (nuevo) brillaPed = s;
    pintarMisPedidos();
    vivirPeds(antes);
  } });
}
function abrirMiPedido(codigo, tel) {
  CMB.recargar();
  const p = CMB.porSeguimiento(codigo) || CMB.buscarPedido(codigo, tel);
  if (!p) return false;
  abrirPedido(p);
  return true;
}
function pintarMiPedido() {
  if (!miPedido) return;
  const p = CMB.buscarPedido(miPedido.codigo, miPedido.tel);
  if (!p) return;
  const contra = p.metodo === "contra";
  const orden = contra ? ["recibido", "preparando", "enviado", "entregado"] : ["recibido", "revision", "pagado", "preparando", "enviado", "entregado"];
  const recoge = p.entrega && p.entrega.zona === "tienda";
  const nombreE = e => contra && e === "recibido" ? "Pedido confirmado" : recoge && e === "enviado" ? "Listo para recoger" : recoge && e === "entregado" ? (contra ? "Recogido y pagado" : "Recogido") : contra && e === "entregado" ? "Entregado y pagado" : CMB.estadoN(e);
  const fin = p.estado === "cancelado" || p.estado === "vencido";
  const idx = orden.indexOf(p.estado);
  const cuando = e => { const ev = [...p.eventos].reverse().find(x => x.e === e); return ev ? new Date(ev.t).toLocaleString("es-GT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; };
  const pasos = fin ? [...orden.slice(0, Math.max(1, p.eventos.filter(x => orden.includes(x.e)).length)), p.estado] : orden;
  const rechazo = p.comprobante && p.comprobante.rechazado != null && p.estado === "recibido";
  const avanza = miPedido.visto != null && miPedido.visto !== p.estado;
  const desde = miPedido.visto == null ? 0 : avanza ? Math.max(0, pasos.indexOf(miPedido.visto)) : null;
  miPedido.visto = p.estado;
  const cerrada = fin || p.estado === "entregado";
  $("#mipedido").innerHTML = `
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
      <div><span class="antetitulo" style="color:var(--rosa-osc)">Mi pedido</span><h2 id="mp-titulo" style="margin:6px 0 0">${p.codigo}</h2></div>
      <button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button>
    </div>
    <p style="color:var(--suave);margin:4px 0 var(--s5)">${esc(p.cliente.nombre)} · ${p.items.reduce((a, i) => a + i.cant, 0)} piezas · <b style="color:var(--texto)">${Q(p.total)}</b></p>
    ${rechazo ? `<p class="aviso-kit" style="background:#fdecea;color:var(--rojo)">No pudimos validar el comprobante${p.comprobante.rechazado ? ": " + esc(p.comprobante.rechazado) : ""}. Sube uno nuevo, por favor.</p>` : ""}
    <ol class="linea-tiempo${cerrada ? " cerrada" : ""}">${pasos.map((e, k) => {
      const i = orden.indexOf(e);
      const cl = (e === "cancelado" || e === "vencido") ? "cancelado" : fin ? "hecho" : i < idx ? "hecho" : i === idx ? "actual" : "";
      const ya = desde == null || k < desde;
      return `<li class="${cl}${ya ? " ya" : ""}" style="--i:${ya ? 0 : k - desde}"><i>${cl === "hecho" ? ico("check", 'style="width:14px;height:14px"') : cl === "cancelado" ? ico("x", 'style="width:14px;height:14px"') : ""}</i><span><b>${nombreE(e)}</b><small>${cuando(e) || (i > idx ? "Pendiente" : "")}${e === "enviado" && p.guia ? " · Guía " + esc(p.guia) : ""}</small></span></li>`;
    }).join("")}</ol>
    ${contra && !fin && p.estado !== "entregado" ? `<p class="aviso-kit">${ico("billete")} ${recoge ? `Pagas ${Q(p.total)} al recoger en ${esc((CMB.ajustes.recoger || {}).direccion || "la tienda")}.` : `Pagas ${Q(p.total)} en efectivo al recibir.`}</p>` : ""}
    ${recoge && !fin && p.estado !== "entregado" ? `<p class="recoger-info">${ico("reloj")} ${esc((CMB.ajustes.recoger || {}).horario || "")}</p>` : ""}
    ${p.estado === "recibido" && !contra ? htmlTicket(p) + htmlVence(p) + `<div style="height:var(--s4)"></div>` + htmlSubir(p) : ""}
    ${p.estado === "entregado" ? htmlCambio(p) + htmlCalificar(p) : ""}
    ${htmlOtroCel(p, false)}
    <div class="navegacion-pago" style="margin-top:var(--s5)"><button class="btn claro" type="button" data-resumen="${p.codigo}">${ico("descargar")} Resumen PDF</button><a class="btn claro" href="${CMB.waUrl(mensajeWa(p))}" target="_blank" rel="noopener">${ico("chat")} WhatsApp</a><button class="btn oscuro" data-cerrar>Listo</button></div>`;
  if (p.estado === "recibido" && !contra) activarSubir($("#mipedido"), p, () => { aviso("Comprobante enviado. Lo revisamos y te avisamos."); pintarMiPedido(); });
  const det = $("#mipedido .otro-cel");
  if (det) det.addEventListener("toggle", () => { if (det.open) pintarQRs(det); }, { once: true });
  if (avanza && !reducir) {
    const li = $("#mipedido .linea-tiempo li.actual") || $("#mipedido .linea-tiempo li:last-child");
    const n = li ? Number(li.style.getPropertyValue("--i")) || 0 : 0;
    if (li) setTimeout(() => { if (li.isConnected) chispas($("i", li), p.estado === "entregado" ? 1.6 : 1.1); }, 200 * n + 360);
  }
}
const NOMBRE_DEV = { pendiente: "En revisión", aprobada: "Aprobada: regresa el producto", completada: "Listo", rechazada: "No aprobada" };
function htmlCambio(p) {
  const ent = [...p.eventos].reverse().find(e => e.e === "entregado");
  const dias = ent ? Math.floor((Date.now() - ent.t) / 864e5) : 0;
  const sol = CMB.devolucionesDe(p.codigo);
  const abierta = sol.find(d => d.estado === "pendiente" || d.estado === "aprobada");
  const quedan = 15 - dias;
  return `<section class="cambio-ped">
    <h3>${ico("cambio")} Cambios y devoluciones</h3>
    ${sol.map(d => `<p class="cambio-sol"><span class="chip-e" data-e="${d.estado === "completada" ? "entregado" : d.estado === "rechazada" ? "cancelado" : "revision"}">${esc(NOMBRE_DEV[d.estado] || d.estado)}</span> ${d.tipo === "cambio" ? "Cambio de talla" : "Devolución"} · ${esc(d.items.map(i => i.nombre + (i.tallaNueva ? " a talla " + i.tallaNueva : "")).join(", "))}</p>`).join("")}
    ${abierta ? "" : quedan > 0 ? `<p>Tienes <b>${quedan} ${quedan === 1 ? "día" : "días"}</b> para pedir un cambio de talla o una devolución.</p><button class="btn claro chico" type="button" data-cambio="${p.codigo}">${ico("cambio")} Pedir cambio o devolución</button><form class="cambio-forma" hidden></form>` : `<p>Ya pasaron los 15 días para cambios. Si algo salió mal, escríbenos.</p>`}
  </section>`;
}
function formaCambio(p) {
  const f = $("#mipedido .cambio-forma");
  if (!f) return;
  f.hidden = false;
  $("#mipedido [data-cambio]").hidden = true;
  f.innerHTML = `
    <div class="cambio-tipo" role="radiogroup" aria-label="Qué necesitas">
      <label><input type="radio" name="tipo" value="cambio" checked><span><b>Cambio de talla</b><small>Te mandamos otra talla</small></span></label>
      <label><input type="radio" name="tipo" value="devolucion"><span><b>Devolución</b><small>Te regresamos tu dinero</small></span></label>
    </div>
    <div class="cambio-items">${p.items.map((it, i) => { const pr = CMB.producto(it.id); const otras = pr ? pr.tallas.filter(t => t !== it.talla) : []; return `<label class="cambio-item"><input type="checkbox" name="it" value="${i}" ${i === 0 ? "checked" : ""}><span><b>${esc(it.nombre)}</b><small>${esc(it.color)} · ${esc(it.talla)} · ${it.cant} ${it.cant === 1 ? "pieza" : "piezas"}</small></span>${otras.length ? `<select class="selector" name="t${i}" aria-label="Talla nueva de ${esc(it.nombre)}">${otras.map(t => `<option>${esc(t)}</option>`).join("")}</select>` : ""}</label>`; }).join("")}</div>
    <div class="campo"><label for="cambio-motivo">Cuéntanos qué pasó</label><textarea class="entrada-texto" id="cambio-motivo" maxlength="400" placeholder="Por ejemplo: me quedó pequeña de la cintura." required></textarea><span class="error"></span></div>
    <div class="fila-botones"><button class="btn claro" type="button" data-cambio-no>Cancelar</button><button class="btn oscuro" type="submit">Enviar solicitud</button></div>`;
  const tipo = () => (f.querySelector("input[name=tipo]:checked") || {}).value;
  const verTallas = () => $$("select", f).forEach(s => { s.hidden = tipo() !== "cambio"; });
  f.onchange = verTallas;
  verTallas();
  if (!reducir) f.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: SUAVE });
  $("#cambio-motivo").focus({ preventScroll: true });
  f.querySelector("[data-cambio-no]").onclick = () => pintarMiPedido();
  f.onsubmit = e => {
    e.preventDefault();
    const mot = $("#cambio-motivo").value.trim();
    const c = $("#cambio-motivo").closest(".campo");
    const sel = $$("input[name=it]:checked", f).map(x => Number(x.value));
    if (mot.length < 6) { c.classList.add("mal"); $(".error", c).textContent = "Escribe un poco más, por favor."; sacudir($("#cambio-motivo")); return; }
    if (!sel.length) { aviso("Escoge al menos un producto.", { tipo: "mal" }); return; }
    const t = tipo();
    const r = CMB.pedirDevolucion({ codigo: p.codigo, tel: p.cliente.tel, tipo: t, motivo: mot, items: sel.map(i => ({ id: p.items[i].id, color: p.items[i].color, talla: p.items[i].talla, cant: p.items[i].cant, tallaNueva: t === "cambio" ? ((f.elements["t" + i] || {}).value || "") : "" })) });
    if (r.error) { aviso(r.error, { tipo: "mal" }); return; }
    aviso("Recibimos tu solicitud. Te escribimos por WhatsApp para coordinar.");
    pintarMiPedido();
  };
}
$("#mipedido").addEventListener("click", e => {
  const b = e.target.closest("[data-cambio]");
  if (!b) return;
  const p = CMB.buscarPedido(miPedido.codigo, miPedido.tel);
  if (p) formaCambio(p);
});

let resenaRecien = null;
function htmlCalificar(p) {
  const ids = [...new Set(p.items.map(i => i.id))];
  return `<section class="calificar"><h3>¿Qué tal te fue?</h3><p>Tu reseña ayuda a otros a escoger. La publicamos después de revisarla.</p>
    ${ids.map(id => {
      const it = p.items.find(i => i.id === id);
      const ya = CMB.resenas.find(r => r.codigo === p.codigo && r.pid === id);
      const recien = ya && resenaRecien === id;
      const pr = CMB.producto(id);
      return `<form class="calif-item" data-calificar="${id}">
        <div class="calif-cab"><img src="${pr ? imagenDe(pr, it.color) : placeholder}" alt=""><b>${esc(it.nombre)}</b></div>
        ${ya ? `<p class="cupon-msg ok${recien ? " recien" : ""}">${recien ? `<span class="ok-check verde">${ico("check")}</span>` : ""}${ya.estado === "publicada" ? "Tu reseña ya está publicada." : "Gracias. Tu reseña está en revisión."}</p>` : `
        <div class="poner-estrellas" role="radiogroup" aria-label="Calificación">${[1, 2, 3, 4, 5].map(n => `<label style="--i:${n - 1}"><input type="radio" name="e" value="${n}" class="sr" ${n === 5 ? "checked" : ""}><svg aria-hidden="true"><use href="#i-estrella"/></svg><span class="sr">${n} estrellas</span></label>`).join("")}</div>
        <div class="campo"><label for="rs-${id}">Tu reseña</label><textarea class="entrada-texto" id="rs-${id}" name="t" maxlength="600" placeholder="¿Cómo te quedó? ¿Lo volverías a comprar?"></textarea></div>
        <button class="btn oscuro chico" type="submit">Enviar reseña</button>`}
      </form>`;
    }).join("")}</section>`;
}
$("#mipedido").addEventListener("submit", e => {
  const f = e.target.closest("[data-calificar]");
  if (!f) return;
  e.preventDefault();
  const est = Number((f.querySelector("input[name=e]:checked") || {}).value || 5);
  const txt = f.elements.t.value.trim();
  if (txt.length < 4) { aviso("Escribe al menos unas palabras.", { tipo: "mal" }); return; }
  if (CMB.agregarResena({ codigo: miPedido.codigo, tel: miPedido.tel, id: f.dataset.calificar, estrellas: est, texto: txt })) {
    resenaRecien = f.dataset.calificar;
    aviso("Gracias por tu reseña.");
    pintarMiPedido();
    const ok = $(`#mipedido [data-calificar="${resenaRecien}"] .recien .ok-check`);
    resenaRecien = null;
    if (ok) setTimeout(() => { if (ok.isConnected) chispas(ok, 1.3); }, 420);
  }
});
$("#mipedido").addEventListener("change", e => {
  const r = e.target.closest(".poner-estrellas input");
  if (!r || reducir) return;
  const n = Number(r.value);
  $$("label", r.closest(".poner-estrellas")).slice(0, n).forEach((l, k) => $("svg", l).animate([{ transform: "scale(1)" }, { transform: "scale(1.22) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 380, delay: k * 50, easing: SUAVE }));
});

$("#forma-consulta").addEventListener("submit", e => {
  e.preventDefault();
  const ok = abrirMiPedido($("#c-codigo").value, $("#c-tel").value);
  $("#c-msg").textContent = ok ? "" : "No lo encontramos. Usa el código de seguimiento completo (CMB-1048-K7QM) o tu código con el teléfono.";
});

CMB.on(info => {
  CMB.recargar();
  if (info.tipo === "estado" && miPedido && info.codigo === miPedido.codigo && $("#mipedido").classList.contains("abierto")) {
    const caja = $("#mipedido [data-lectura]");
    if (!caja || !caja.innerHTML) pintarMiPedido();
    aviso(`Tu pedido ${info.codigo}: ${CMB.estadoN(info.estado).toLowerCase()}.`);
  }
  if (info.tipo === "resena") { pintarRejilla(); if ($("#ficha").classList.contains("abierto")) pintarFicha(); }
  if (info.tipo === "ajustes" || info.tipo === "todo") iniciarOferta();
  if (info.tipo === "contenido" || info.tipo === "todo") { textosContenido(); pintarCategorias(); pintarDestacados(); }
  if ((info.tipo === "devoluciones" || info.tipo === "pedido") && miPedido && $("#mipedido").classList.contains("abierto") && !$("#mipedido .cambio-forma:not([hidden])")) pintarMiPedido();
  pintarPuntoPedidos();
  if ($("#mispedidos").classList.contains("abierto")) { const a = medirPeds(); pintarMisPedidos(); vivirPeds(a); }
  if (info.tipo === "producto" || info.tipo === "stock" || info.tipo === "ajustes" || info.tipo === "todo") {
    pintarCategorias();
    pintarTienda();
    pintarCarrito();
    pintarKit();
    pintarMarcador();
  }
});

function pintarMarcador() {
  $("#m-horas").textContent = CMB.ajustes.apartadoHoras + " h";
  $("#flota-kit").textContent = "−" + CMB.ajustes.kitPct + " %";
  $("#m-gratis").textContent = "Q " + CMB.fmt(CMB.ajustes.envioGratis).replace(".00", "");
  $("#horas-apartado").textContent = CMB.ajustes.apartadoHoras + " horas";
  const wa = CMB.waUrl("Hola CUMBRE, quiero información sobre sus productos.");
  $("#wa").href = wa;
  $("#pie-wa").href = wa;
  $("#pie-ig").href = "https://instagram.com/" + encodeURIComponent(CMB.ajustes.instagram || "");
}

function kitItems() {
  return CMB.kitIds.map(k => ({ k, p: CMB.producto(k.id) })).filter(x => x.p && x.p.activo).map(({ k, p }) => {
    const quiere = k.color && k.talla ? k : { color: k.color || p.colores[0].n, talla: k.talla || p.tallas[0] };
    const libre = CMB.disponible(p, quiere.color, quiere.talla) - enCarrito(p.id, quiere.color, quiere.talla) > 0;
    const v = libre ? quiere : primeraVariante(p);
    return v ? { id: p.id, color: v.color, talla: v.talla, cant: 1, p } : null;
  }).filter(Boolean);
}
function pintarTicketKit() {
  const its = kitItems();
  const calc = CMB.calcular(its, null, "");
  $("#kit-titulo").textContent = its.length + " piezas";
  $("#kit-antes").textContent = Q(calc.subtotal);
  $("#kit-total").textContent = Q(calc.neto);
  $("#kit-ahorro").textContent = calc.kit.monto ? `Ahorras ${Q(calc.kit.monto)} con el kit` : "";
  $("#kit-fotos").innerHTML = its.map(x => `<figure><img alt="${esc(x.p.nombre)}" src="${imagenDe(x.p, null, 700)}" loading="lazy" decoding="async"><figcaption>${esc(x.p.nombre)}<b>${Q(CMB.precioDe(x.p, x.talla))}</b></figcaption></figure>`).join("");
}
$("#agregar-kit").addEventListener("click", () => {
  const its = kitItems();
  let n = 0;
  its.forEach(x => { if (agregar(x.id, x.color, x.talla, 1, true)) n++; });
  if (n) aviso(`Agregaste ${n} piezas de tu kit.`, { accion: "Ver canasta", fn: abrirCarrito });
});

function iniciarLenis() {
  if (reducir || !window.Lenis) return;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  const f = t => { lenis.raf(t); requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

function revelarFijos() {
  $$("main .cabeza h2").forEach(palabras);
  revelar($$("main .cabeza .antetitulo, main .cabeza p"), 120, 2);
  revelar($$(".marcador li"), 90, 4);
  revelar($$(".kit-fotos figure"), 70, 3, "cortina");
  revelar($$(".ticket-kit, .paso-kit, .barra-kit"), 90, 4);
  revelar($$(".forma-consulta, .pie-arriba > div"), 110, 3);
  magnetizar($$(".portada .btn, .ticket-kit .btn, .barra-kit .btn, .forma-consulta .btn"));
  inclinar($("#rejilla"));
  registrarCapas();
}

function letrasTitulo() {
  const h1 = $(".portada h1");
  if (!h1 || reducir || h1.dataset.letras) return;
  h1.dataset.letras = "1";
  h1.setAttribute("aria-label", $$(".linea", h1).map(l => l.textContent.trim()).join(" "));
  let n = 0;
  const partir = cont => {
    [...cont.childNodes].forEach(nodo => {
      if (nodo.nodeType === 1 && nodo.classList.contains("rotador")) { const act = nodo.querySelector(".rot-palabra.actual"); if (act) partir(act); return; }
      if (nodo.nodeType === 1) { partir(nodo); return; }
      if (nodo.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      nodo.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(document.createTextNode(" ")); return; }
        const pal = document.createElement("span");
        pal.className = "pal-h";
        [...t].forEach(ch => { const l = document.createElement("span"); l.className = "letra"; l.style.setProperty("--i", n++); l.textContent = ch; pal.append(l); });
        frag.append(pal);
      });
      nodo.replaceWith(frag);
    });
  };
  $$(".linea > span", h1).forEach(sp => { sp.setAttribute("aria-hidden", "true"); partir(sp); });
  $("#portada").style.setProperty("--fin", (450 + n * 28 + 120) + "ms");
}

let compraHecha = false;
(() => {
  try {
    if (sessionStorage.getItem("cumbre.visita")) return;
    sessionStorage.setItem("cumbre.visita", "1");
    const u = new URLSearchParams(location.search).get("utm_source");
    const r = document.referrer;
    const origen = u ? u.toLowerCase() : /instagram/.test(r) ? "instagram" : /google/.test(r) ? "google" : /whatsapp|wa\.me/.test(r) ? "whatsapp" : /facebook|fb\./.test(r) ? "facebook" : "directo";
    CMB.evento("visita", { origen });
  } catch (e) {}
})();
addEventListener("pagehide", () => {
  const secciones = ["portada", "categorias", "tienda", "kit", "consulta"];
  let donde = "portada", mejor = -1;
  secciones.forEach(id => { const el = document.getElementById(id); if (!el) return; const r = el.getBoundingClientRect(); const v = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); if (v > mejor) { mejor = v; donde = id; } });
  CMB.evento("salida", { donde });
  if (carrito.length && !compraHecha) {
    const calc = CMB.calcular(carrito, null, "", "transferencia");
    CMB.evento("abandono", { total: calc.subtotal, piezas: carrito.reduce((a, x) => a + x.cant, 0), ids: [...new Set(carrito.map(x => x.id))] });
  }
});
let PALABRAS = ["cima.", "ruta.", "meta.", "récord."];
const FOTO_U = id => /^https?:/.test(id) ? id.split("?")[0] : "https://images.unsplash.com/photo-" + id;
function repetir(lista, min) { const r = []; while (lista.length && r.length < min) r.push(...lista); return r; }
function textosContenido() {
  const c = CMB.contenido || {};
  const ant = $(".portada-texto .antetitulo");
  if (ant && c.antetitulo) ant.textContent = c.antetitulo;
  const baj = $(".portada-texto .bajada");
  if (baj && c.bajada) baj.textContent = c.bajada;
  const f1 = $('[data-franja="-1"]'), f2 = $('[data-franja="1"]');
  if (f1 && c.franja1 && c.franja1.length) f1.innerHTML = repetir(c.franja1, 5).map((x, i) => `<span${i % 2 ? ' class="hueca"' : ""}>${esc(x)}</span>`).join("");
  if (f2 && c.franja2 && c.franja2.length) f2.innerHTML = repetir(c.franja2, 8).map((x, i) => `<span${i % 2 ? "" : ' class="hueca"'}>${esc(x)}</span>`).join("");
  const ch = $("#categorias .cabeza h2"), cp = $("#categorias .cabeza p");
  if (ch && c.catTitulo && !ch.dataset.palabras) ch.textContent = c.catTitulo;
  if (cp && c.catTexto) cp.textContent = c.catTexto;
  let an = $("#anuncio");
  const ver = c.anuncio && c.anuncio.activo && c.anuncio.texto;
  if (ver && !an) { an = document.createElement("p"); an.id = "anuncio"; an.className = "oferta anuncio"; $(".portada-texto").insertBefore(an, $(".portada-texto .antetitulo")); }
  if (an) { an.hidden = !ver; if (ver) an.innerHTML = `<span class="anuncio-punto" aria-hidden="true"></span> ${esc(c.anuncio.texto)}`; }
}
function portadaContenido() {
  const c = CMB.contenido || {};
  if (c.rotan && c.rotan.length) PALABRAS = c.rotan.slice(0, 6);
  const h1 = $(".portada h1");
  if (h1 && (c.linea1 || c.linea2 || c.linea3)) {
    const l3 = String(c.linea3 || "").trim().split(/\s+/).filter(Boolean);
    const ult = l3.pop() || "";
    h1.innerHTML = `<span class="linea"><span>${esc(c.linea1 || "")}</span></span><span class="linea"><span>${esc(c.linea2 || "")}</span></span><span class="linea"><span><em>${l3.length ? esc(l3.join(" ")) + " " : ""}<span class="tu-rot">${ult ? esc(ult) + " " : ""}<span class="rotador"><span class="rot-palabra actual">${esc(PALABRAS[0] || "")}</span></span></span></em></span></span>`;
  }
  const fotos = (c.fotos || []).filter(f => f && f.id);
  const capa = $(".capa-foto");
  const actuales = $$(".capa-foto img").map(im => (im.dataset.src || im.getAttribute("src") || "").split("?")[0]);
  const nuevas = fotos.map(f => FOTO_U(f.id));
  if (capa && fotos.length && nuevas.join() !== actuales.join()) {
    const set = u => [640, 960, 1400, 2000].map(w => `${u}?auto=format&fit=crop&q=80&w=${w} ${w}w`).join(", ");
    capa.innerHTML = fotos.map((f, i) => { const u = FOTO_U(f.id); return i === 0 ? `<img class="activa" src="${u}?auto=format&fit=crop&q=80&w=1200" srcset="${set(u)}" sizes="(max-width: 760px) 100vw, 58vw" alt="Foto de la portada" fetchpriority="high" decoding="async" style="object-position:${esc(f.pos || "50% 50%")}">` : `<img alt="" data-src="${u}?auto=format&fit=crop&q=80&w=1200" data-srcset="${set(u)}" sizes="(max-width: 760px) 100vw, 58vw" decoding="async" style="object-position:${esc(f.pos || "50% 50%")}">`; }).join("");
  } else if (capa && fotos.length) {
    $$(".capa-foto img").forEach((im, i) => { if (fotos[i] && fotos[i].pos) im.style.objectPosition = fotos[i].pos; });
  }
  textosContenido();
}
function urlNitida(im, caja) {
  const base = (im.dataset.src || im.getAttribute("src") || "").split("?")[0];
  if (!base) return "";
  const pos = (im.style.objectPosition || "50% 50%").split(" ").map(v => Math.min(1, Math.max(0, parseFloat(v) / 100 || 0.5)));
  const k = Math.min(devicePixelRatio || 1, 2.5) * 1.24;
  let w = Math.ceil(caja.width * k / 100) * 100, h = Math.ceil(caja.height * k / 100) * 100;
  const tope = 2600 / Math.max(w, h);
  if (tope < 1) { w = Math.round(w * tope); h = Math.round(h * tope); }
  return `${base}?auto=format&fit=crop&crop=focalpoint&fp-x=${pos[0]}&fp-y=${pos[1]}&q=85&w=${w}&h=${h}`;
}
function nitidas() {
  const capa = $(".capa-foto");
  if (!capa) return;
  const caja = { width: capa.offsetWidth, height: capa.offsetHeight };
  if (!caja.width || !caja.height) return;
  $$(".capa-foto img").forEach(im => {
    const url = urlNitida(im, caja);
    if (!url) return;
    if (im.dataset.src) { im.dataset.src = url; im.removeAttribute("data-srcset"); return; }
    if (im.dataset.nitida === url) return;
    im.dataset.nitida = url;
    const pre = new Image();
    pre.decoding = "async";
    pre.onload = () => { if (im.dataset.nitida !== url) return; im.removeAttribute("srcset"); im.removeAttribute("sizes"); im.src = url; };
    pre.src = url;
  });
}
let relojNitidas = 0;
addEventListener("resize", () => { clearTimeout(relojNitidas); relojNitidas = setTimeout(nitidas, 350); });
function cargarFotosPortada() {
  $(".portada").classList.add("fotos-vivas");
  nitidas();
  $$(".capa-foto img[data-src]").forEach(im => { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.dataset.nitida = im.dataset.src; im.removeAttribute("data-src"); im.removeAttribute("data-srcset"); });
}
let fotoN = 0;
function cambiarFoto() {
  const fotos = $$(".capa-foto img");
  if (fotos.length < 2) return;
  let n = null;
  for (let k = 1; k <= fotos.length; k++) { const c = fotos[(fotoN + k) % fotos.length]; if (c.complete && c.naturalWidth) { n = c; fotoN = (fotoN + k) % fotos.length; break; } }
  if (!n) return;
  fotos.forEach(f => f.classList.toggle("activa", f === n));
}
function rotarPalabra() {
  const rot = $(".rotador");
  if (!rot || reducir) return;
  PALABRAS.slice(1).forEach(t => { const sp = document.createElement("span"); sp.className = "rot-palabra"; sp.textContent = t; rot.append(sp); });
  const palabras = $$(".rot-palabra", rot);
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    const vieja = palabras[i];
    i = (i + 1) % palabras.length;
    const nueva = palabras[i];
    vieja.classList.add("sale");
    vieja.classList.remove("actual");
    nueva.classList.add("actual");
    cambiarFoto();
    setTimeout(() => vieja.classList.remove("sale"), 600);
  }, 2800);
}

function profundidad() {
  if (reducir) return;
  const port = $("#portada");
  let raf = 0, mx = 0, my = 0;
  const poner = () => { raf = 0; port.style.setProperty("--mx", mx.toFixed(3)); port.style.setProperty("--my", my.toFixed(3)); };
  const pedir = () => { if (!raf) raf = requestAnimationFrame(poner); };
  if (finoPuntero) {
    port.addEventListener("pointermove", e => { const r = port.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1; pedir(); }, { passive: true });
    port.addEventListener("pointerleave", () => { mx = 0; my = 0; pedir(); });
  } else {
    addEventListener("deviceorientation", e => {
      if (e.gamma == null || e.beta == null) return;
      mx = Math.max(-1, Math.min(1, e.gamma / 25));
      my = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      pedir();
    });
  }
}

function pintarDestacados() {
  const elegidos = ((CMB.contenido || {}).destacados || []).map(id => CMB.producto(id)).filter(p => p && p.activo);
  const top = elegidos.length ? elegidos.slice(0, 4) : CMB.productos.filter(p => p.activo && CMB.totalDisponible(p)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0)).slice(0, 3);
  $("#destacados").innerHTML = top.map(p => `<button type="button" class="destacado" data-dest="${p.id}"><img alt="" src="${imagenDe(p, null, 160)}" loading="lazy" decoding="async"><span><b>${esc(p.nombre)}</b><i>${Q(p.precio)}</i></span></button>`).join("");
}
$("#destacados").addEventListener("click", e => { const b = e.target.closest("[data-dest]"); if (b) abrirFicha(b.dataset.dest, $("img", b)); });

let relojOferta = 0;
function iniciarOferta() {
  const o = CMB.ajustes.oferta || {};
  const caja = $("#oferta");
  clearInterval(relojOferta);
  const fin = o.hasta ? new Date(o.hasta).getTime() : 0;
  if (!o.activo || !fin || fin <= Date.now()) { caja.hidden = true; return; }
  caja.hidden = false;
  $("#oferta-texto").textContent = o.texto || "Oferta";
  const dos = n => String(n).padStart(2, "0");
  const pintar = () => {
    const ms = fin - Date.now();
    if (ms <= 0) { caja.hidden = true; clearInterval(relojOferta); return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), sg = Math.floor(ms % 6e4 / 1e3);
    $("#oferta-falta").textContent = (d ? d + " d " : "") + dos(h) + " h " + dos(m) + " m " + dos(sg) + " s";
  };
  pintar();
  relojOferta = setInterval(pintar, 1000);
}

function barraViva() {
  const barra = $(".barra");
  let raf = 0;
  const avance = $(".avance", barra);
  let ultimoY = scrollY, abajo = 0, arriba = 0, escondida = false;
  const esconder = si => {
    if (si === escondida) return;
    escondida = si;
    barra.classList.add("anda");
    barra.classList.toggle("oculta", si);
  };
  const revisar = () => {
    raf = 0;
    const y = scrollY;
    barra.classList.toggle("chica", y > 40);
    const alto = document.documentElement.scrollHeight - innerHeight;
    if (avance) avance.style.transform = `scaleX(${alto > 0 ? Math.min(1, Math.max(0, y / alto)).toFixed(4) : 0})`;
    const dy = y - ultimoY;
    ultimoY = y;
    if (dy > 0) { abajo += dy; arriba = 0; } else if (dy < 0) { arriba -= dy; abajo = 0; }
    const quieta = reducir || y < 160 || performance.now() < barraQuieta || document.body.classList.contains("bloqueado") || $("#menu-movil").classList.contains("abierto") || barra.contains(document.activeElement);
    if (quieta) { abajo = arriba = 0; esconder(false); return; }
    if (abajo > 80) esconder(true);
    else if (arriba > 24) esconder(false);
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(revisar); }, { passive: true });
  addEventListener("resize", () => { if (!raf) raf = requestAnimationFrame(revisar); });
  barra.addEventListener("focusin", () => esconder(false));
  revisar();
  const nav = $(".nav");
  const marca = $(".nav-marca");
  const enlaces = $$(".nav a");
  const movil = $$(".menu-movil a");
  if (finoPuntero) {
    const luz = $(".nav-hover");
    const poner = a => {
      const snap = !luz.classList.contains("si");
      const rn = nav.getBoundingClientRect(), ra = a.getBoundingClientRect();
      if (snap) luz.classList.add("salta");
      luz.style.width = ra.width + "px";
      luz.style.translate = (ra.left - rn.left) + "px 0";
      if (snap) { void luz.offsetWidth; luz.classList.remove("salta"); }
      luz.classList.add("si");
    };
    enlaces.forEach(a => a.addEventListener("pointerenter", () => poner(a)));
    nav.addEventListener("pointerleave", () => luz.classList.remove("si"));
  }
  const mover = a => {
    enlaces.forEach(x => { if (x === a) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); });
    movil.forEach(x => { if (a && x.getAttribute("href") === a.getAttribute("href")) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); });
    if (!a) { marca.classList.remove("si"); return; }
    const rn = nav.getBoundingClientRect(), ra = a.getBoundingClientRect();
    marca.style.width = ra.width + "px";
    marca.style.translate = (ra.left - rn.left) + "px 0";
    marca.classList.add("si");
  };
  if (!("IntersectionObserver" in window)) return;
  const vistos = new Map();
  const io = new IntersectionObserver(es => {
    es.forEach(en => vistos.set(en.target.id, en.isIntersecting ? en.intersectionRatio : 0));
    let mejor = null, max = 0;
    vistos.forEach((v, id) => { if (v > max) { max = v; mejor = id; } });
    mover(max > 0 ? enlaces.find(a => a.getAttribute("href") === "#" + mejor) : null);
  }, { threshold: [0, 0.15, 0.35, 0.6], rootMargin: "-20% 0px -40% 0px" });
  ["tienda", "categorias", "kit", "consulta"].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  addEventListener("resize", () => mover(enlaces.find(a => a.hasAttribute("aria-current"))));
}

function contarNumeros() {
  if (reducir || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    const el = en.target;
    const m = el.textContent.match(/^(\D*)(\d[\d,]*)(.*)$/);
    if (!m) return;
    const fin = Number(m[2].replace(/,/g, ""));
    const t0 = performance.now(), dur = 1500;
    const paso = now => {
      const k = Math.min(1, (now - t0) / dur);
      const v = Math.round(fin * (1 - Math.pow(1 - k, 4)));
      el.textContent = m[1] + v.toLocaleString("en-US") + m[3];
      if (k < 1) requestAnimationFrame(paso);
    };
    el.textContent = m[1] + "0" + m[3];
    requestAnimationFrame(paso);
  }), { threshold: 0.6 });
  $$(".marcador strong").forEach(el => io.observe(el));
}

async function entrada() {
  history.scrollRestoration = "manual";
  scrollTo(0, 0);
  portadaContenido();
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 500))]);
  letrasTitulo();
  const activar = () => { $("#portada").classList.add("entro"); document.body.classList.add("listo"); };
  requestAnimationFrame(() => requestAnimationFrame(activar));
  setTimeout(activar, 450);
  contarNumeros();
  profundidad();
  setTimeout(rotarPalabra, reducir ? 0 : 2600);
  requestAnimationFrame(nitidas);
  setTimeout(cargarFotosPortada, reducir ? 0 : 1800);
  pintarDestacados();
  iniciarOferta();
  barraViva();
  iniciarLenis();
  revelarFijos();
}

$("#anio").textContent = new Date().getFullYear();
pintarMarcador();
pintarFavs();
pintarVistos();
pintarCategorias();
pintarTienda();
pintarContador();
pintarKit();
pintarTicketKit();
entrada();
pintarPuntoPedidos();
(() => {
  const u = new URL(location.href);
  const sg = u.searchParams.get("pedido");
  if (!sg) return;
  u.searchParams.delete("pedido");
  history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
  const p = CMB.porSeguimiento(sg);
  if (p) setTimeout(() => abrirPedido(p), 900); else aviso("Ese enlace de pedido no es válido o ya no existe.", { tipo: "mal", ms: 5000 });
})();
