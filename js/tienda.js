import { miniatura, hayWebGL, visor as crearVisor } from "./modelos.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { Q, esc } = APX;
const GEO = window.APX_GEO;
const ico = (n, extra = "") => `<svg class="icono" ${extra}><use href="#i-${n}"/></svg>`;
const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
const conexion = navigator.connection || {};
const pocaSenal = conexion.saveData || /2g/.test(conexion.effectiveType || "");

const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const leerLocal = (k, d) => { try { const x = localStorage.getItem(k); return x ? JSON.parse(x) : d; } catch (e) { return d; } };

let carrito = leerLocal("apex.carrito", []);
let cupon = leerLocal("apex.cupon", "");
const filtro = { cat: "", texto: "", tallas: new Set(), colores: new Set(), max: null, orden: "destacados" };
let lenis = null;

const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#e8e5de"/></svg>');
const cola = [];
let trabajando = true;
function imagenDe(p, color) {
  if (p.foto) return p.foto;
  return miniatura(p.modelo, APX.hexDe(p, color || p.colores[0].n), p.forma) || placeholder;
}
function encolar(img, p, color) {
  if (p.foto) { img.src = p.foto; img.onload = () => img.classList.add("listo"); return; }
  cola.push([img, p, color]);
  if (!trabajando) procesar();
}
function procesar() {
  trabajando = true;
  const paso = () => {
    const t = performance.now();
    while (cola.length && performance.now() - t < 12) {
      const [img, p, color] = cola.shift();
      if (!img.isConnected) continue;
      img.src = imagenDe(p, color);
      if (img.complete) img.classList.add("listo"); else img.onload = () => img.classList.add("listo");
    }
    if (cola.length) requestAnimationFrame(paso); else trabajando = false;
  };
  requestAnimationFrame(paso);
}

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
  const y = el.getBoundingClientRect().top + scrollY - 64;
  if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: reducir ? "auto" : "smooth" });
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const h = a.getAttribute("href");
  e.preventDefault();
  cerrarMenu();
  if (h === "#") return irA(document.body);
  irA(h);
});

function cerrarMenu() {
  $("#menu-movil").classList.remove("abierto");
  $("#abrir-menu").setAttribute("aria-expanded", "false");
}
$("#abrir-menu").addEventListener("click", () => {
  const m = $("#menu-movil");
  const ab = !m.classList.contains("abierto");
  m.classList.toggle("abierto", ab);
  $("#abrir-menu").setAttribute("aria-expanded", String(ab));
});
$("#abrir-busqueda").addEventListener("click", () => { irA("#tienda"); setTimeout(() => $("#buscar").focus({ preventScroll: true }), 700); });

function guardarCarrito() {
  guardarLocal("apex.carrito", carrito);
  guardarLocal("apex.cupon", cupon);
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

function agregar(id, color, talla, cant = 1, silencio = false) {
  const p = APX.producto(id);
  const hay = APX.disponible(p, color, talla) - enCarrito(id, color, talla);
  if (hay < cant) {
    aviso(hay > 0 ? `Solo quedan ${hay + enCarrito(id, color, talla)} de esa talla.` : "Esa combinación se agotó.", { tipo: "mal" });
    return false;
  }
  const x = carrito.find(c => c.id === id && c.color === color && c.talla === talla);
  if (x) x.cant += cant; else carrito.push({ id, color, talla, cant });
  guardarCarrito();
  if (!silencio) aviso(`<b>${esc(p.nombre)}</b> en tu carrito`, { img: imagenDe(p, color), accion: "Ver carrito", fn: abrirCarrito });
  return true;
}

function primeraVariante(p) {
  const tallas = p.tallas.slice().sort((a, b) => (b === "M") - (a === "M"));
  for (const c of p.colores) for (const t of tallas) if (APX.disponible(p, c.n, t) - enCarrito(p.id, c.n, t) > 0) return { color: c.n, talla: t };
  return null;
}

function pintarCategorias() {
  const cats = APX.categorias;
  $("#lista-categorias").innerHTML = cats.map(c => {
    const n = APX.productos.filter(p => p.activo && p.cat === c.id).length;
    return `<button class="cat" data-cat="${c.id}"><span class="cuantos">${n} productos</span><img alt="" data-modelo="${c.modelo}"><h3>${esc(c.nombre)}</h3><p>${esc(c.frase)}</p></button>`;
  }).join("");
  $$("#lista-categorias img").forEach((img, i) => {
    const c = cats[i];
    const p = APX.productos.find(x => x.modelo === c.modelo) || APX.productos[0];
    const color = i === 1 ? "Negro" : i === 0 ? "Naranja" : (p.colores.find(x => x.n === "Blanco") || p.colores[0]).n;
    cola.push([img, { ...p, colores: p.colores.concat([{ n: "Naranja", hex: "#ff5b1a" }, { n: "Negro", hex: "#1a1b1e" }]) }, color]);
  });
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
  const base = APX.productos.filter(p => p.activo && (!filtro.cat || p.cat === filtro.cat));
  const tallas = TALLAS_ROPA.filter(t => base.some(p => p.tallas.includes(t)));
  const colores = new Map();
  base.forEach(p => p.colores.forEach(c => { if (!["Ligera", "Media", "Fuerte"].includes(c.n) && !colores.has(c.n)) colores.set(c.n, c.hex); }));
  const tope = Math.ceil(Math.max(...APX.productos.map(p => Math.max(p.precio, ...Object.values(p.precioTalla || {})))) / 10) * 10;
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
  const cats = [{ id: "", nombre: "Todo" }, ...APX.categorias];
  $("#chips-cat").innerHTML = cats.map(c => {
    const n = APX.productos.filter(p => p.activo && (!c.id || p.cat === c.id)).length;
    return `<button class="chip" data-chip="${c.id}" aria-pressed="${filtro.cat === c.id}">${esc(c.nombre)} <small>${n}</small></button>`;
  }).join("");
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
$("#buscar").addEventListener("input", e => { filtro.texto = e.target.value; pintarRejilla(); });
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
  let r = APX.productos.filter(p => {
    if (!p.activo) return false;
    if (filtro.cat && p.cat !== filtro.cat) return false;
    if (txt) {
      const cat = (APX.categorias.find(c => c.id === p.cat) || {}).nombre || "";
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
  const total = APX.totalDisponible(p);
  const ins = [];
  if (!total) ins.push('<span class="insignia">Agotado</span>');
  else if (total <= 3) ins.push(`<span class="insignia pocas">Quedan ${total}</span>`);
  if (p.antes) ins.push(`<span class="insignia oferta">−${Math.round((1 - p.precio / p.antes) * 100)} %</span>`);
  if (p.nuevo) ins.push('<span class="insignia">Nuevo</span>');
  const desde = p.precioTalla ? "Desde " : "";
  return `<article class="tarjeta" data-id="${p.id}">
    <button class="tarjeta-foto" data-ver="${p.id}" aria-label="Ver ${esc(p.nombre)}"><img alt="${esc(p.nombre)}, color ${esc(p.colores[0].n)}" src="${placeholder}"><span class="insignias">${ins.join("")}</span></button>
    ${total ? `<button class="agregar-rapido" data-rapido="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${ico("mas")}</button>` : ""}
    <div class="tarjeta-info">
      <span class="marca-p">${esc(p.marca)}</span>
      <h3><button data-ver="${p.id}">${esc(p.nombre)}</button></h3>
      <span class="precio">${desde}${Q(p.precio)} ${p.antes ? `<s>${Q(p.antes)}</s>` : ""}</span>
      <span class="colores-mini">${p.colores.map(c => `<i style="--c:${c.hex}" title="${esc(c.n)}"></i>`).join("")}</span>
    </div>
  </article>`;
}

function pintarRejilla() {
  const r = lista();
  const rej = $("#rejilla");
  rej.innerHTML = r.length ? r.map(tarjeta).join("") : `<div class="vacio-lista" style="grid-column:1/-1"><p><b>No encontramos nada con esos filtros.</b></p><button class="btn claro chico" id="limpiar-vacio">Quitar filtros</button></div>`;
  $$(".tarjeta", rej).forEach(t => { const p = APX.producto(t.dataset.id); encolar($("img", t), p, p.colores[0].n); });
  const activos = filtro.cat || filtro.texto || filtro.tallas.size || filtro.colores.size || filtro.max != null;
  $("#resultado").textContent = r.length === 1 ? "1 producto" : `${r.length} productos`;
  $("#limpiar").hidden = !activos;
  const lv = $("#limpiar-vacio");
  if (lv) lv.onclick = () => $("#limpiar").click();
}
$("#rejilla").addEventListener("click", e => {
  const v = e.target.closest("[data-ver]");
  const r = e.target.closest("[data-rapido]");
  if (r) {
    const p = APX.producto(r.dataset.rapido);
    if (p.colores.length === 1 && p.tallas.length === 1) { const v1 = primeraVariante(p); if (v1) agregar(p.id, v1.color, v1.talla); }
    else abrirFicha(p.id);
    return;
  }
  if (v) abrirFicha(v.dataset.ver);
});

function pintarTienda() { pintarChips(); pintarFiltros(); pintarRejilla(); }

let visorFicha = null;
const sel = { id: null, color: null, talla: null, cant: 1 };
function abrirFicha(id) {
  const p = APX.producto(id);
  if (!p) return;
  const v = primeraVariante(p) || { color: p.colores[0].n, talla: p.tallas[0] };
  Object.assign(sel, { id, color: v.color, talla: v.talla, cant: 1 });
  pintarFicha();
  const vis = $("#ficha-visor");
  $("img", vis)?.remove();
  if (p.foto || !hayWebGL()) {
    $("#ficha-lienzo").style.display = "none";
    $(".giro", vis).style.display = "none";
    vis.insertAdjacentHTML("afterbegin", `<img src="${imagenDe(p, sel.color)}" alt="${esc(p.nombre)}">`);
  } else {
    $("#ficha-lienzo").style.display = "";
    $(".giro", vis).style.display = "";
    if (!visorFicha) visorFicha = crearVisor($("#ficha-lienzo"));
    else visorFicha.seguir();
    visorFicha.poner(p.modelo, APX.hexDe(p, sel.color), p.forma);
  }
  abrirCapa($("#ficha"), { alCerrar: () => visorFicha && visorFicha.detener() });
}

function pintarFicha() {
  const p = APX.producto(sel.id);
  const cat = APX.categorias.find(c => c.id === p.cat);
  const precio = APX.precioDe(p, sel.talla);
  const hay = APX.disponible(p, sel.color, sel.talla) - enCarrito(p.id, sel.color, sel.talla);
  const unica = p.tallas.length === 1;
  const guia = ["calcetas"].includes(p.cat) || ["guante", "cinturon"].includes(p.modelo);
  const juntos = APX.productos.filter(x => x.activo && x.cat !== p.cat && APX.totalDisponible(x)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0)).slice(0, 3);
  $("#ficha-info").innerHTML = `
    <button class="btn-icono ficha-cerrar" data-cerrar aria-label="Cerrar">${ico("x")}</button>
    <div>
      <span class="antetitulo" style="color:var(--naranja-osc)">${esc(p.marca)} · ${esc(cat ? cat.nombre : "")}</span>
      <h2 id="ficha-nombre">${esc(p.nombre)}</h2>
    </div>
    <span class="precio">${Q(precio)} ${p.antes ? `<s>${Q(p.antes)}</s>` : ""}</span>
    <p>${esc(p.desc)}</p>
    <div class="grupo-op">
      <span class="titulo-op">Color <b>${esc(sel.color)}</b></span>
      <div class="colores-op">${p.colores.map(c => `<button class="punto" style="--c:${c.hex}" data-color="${esc(c.n)}" aria-pressed="${c.n === sel.color}" aria-label="${esc(c.n)}" title="${esc(c.n)}"></button>`).join("")}</div>
    </div>
    ${unica ? "" : `<div class="grupo-op">
      <span class="titulo-op">${p.precioTalla ? "Peso" : "Talla"} ${guia ? `<button class="enlace" data-guia style="padding:0">${ico("regla", 'style="width:14px;height:14px;vertical-align:-2px"')} Guía de tallas</button>` : ""}</span>
      <div class="tallas-op">${p.tallas.map(t => { const d = APX.disponible(p, sel.color, t); return `<button class="talla" data-talla="${esc(t)}" aria-pressed="${t === sel.talla}" ${d ? "" : "disabled"} aria-label="${esc(t)}${d ? "" : ", agotada"}">${esc(t)}</button>`; }).join("")}</div>
    </div>`}
    <span class="existencia ${hay <= 0 ? "pocas" : hay <= 3 ? "pocas" : "hay"}">${hay <= 0 ? (APX.disponible(p, sel.color, sel.talla) ? "Ya tienes todas las disponibles en tu carrito" : "Agotado en esta combinación") : hay <= 3 ? `Quedan ${hay}. Apártala hoy.` : "Disponible para envío inmediato"}</span>
    <div class="comprar">
      <div class="cantidad" aria-label="Cantidad"><button data-cant="-1" aria-label="Menos">−</button><span class="num">${sel.cant}</span><button data-cant="1" aria-label="Más">+</button></div>
      <button class="btn oscuro" id="ficha-agregar" ${hay <= 0 ? "disabled" : ""} data-enfoque>${ico("bolsa")} Agregar · ${Q(precio * sel.cant)}</button>
    </div>
    <div class="datos-ficha">
      <div>${ico("camion")} Envío a toda Guatemala. Gratis desde ${Q(APX.ajustes.envioGratis)}.</div>
      <div>${ico("cambio")} 15 días para cambiar de talla.</div>
      <div>${ico("escudo")} Te apartamos la talla ${APX.ajustes.apartadoHoras} horas mientras pagas.</div>
    </div>
    ${juntos.length ? `<div class="sugeridos"><h3 style="margin-top:0">Se lleva con</h3><div class="sugeridos-lista">${juntos.map(x => `<button class="sugerido" data-otro="${x.id}"><img alt="" data-src-p="${x.id}"><span>${esc(x.nombre)}</span><b>${Q(x.precio)}</b></button>`).join("")}</div></div>` : ""}`;
  $$("[data-src-p]", $("#ficha-info")).forEach(img => { const x = APX.producto(img.dataset.srcP); img.src = imagenDe(x, x.colores[0].n); });
}

$("#ficha-info").addEventListener("click", e => {
  const p = APX.producto(sel.id);
  const c = e.target.closest("[data-color]");
  const t = e.target.closest("[data-talla]");
  const k = e.target.closest("[data-cant]");
  const o = e.target.closest("[data-otro]");
  if (c) {
    sel.color = c.dataset.color;
    if (!APX.disponible(p, sel.color, sel.talla)) { const t2 = p.tallas.find(x => APX.disponible(p, sel.color, x)); if (t2) sel.talla = t2; }
    sel.cant = 1;
    if (visorFicha && !p.foto) visorFicha.poner(p.modelo, APX.hexDe(p, sel.color), p.forma);
    const img = $("#ficha-visor img");
    if (img) img.src = imagenDe(p, sel.color);
    pintarFicha();
  } else if (t) { sel.talla = t.dataset.talla; sel.cant = 1; pintarFicha(); }
  else if (k) {
    const hay = APX.disponible(p, sel.color, sel.talla) - enCarrito(p.id, sel.color, sel.talla);
    sel.cant = Math.max(1, Math.min(Math.max(1, hay), sel.cant + Number(k.dataset.cant)));
    pintarFicha();
  } else if (e.target.closest("#ficha-agregar")) {
    if (agregar(p.id, sel.color, sel.talla, sel.cant)) { cerrarCapa($("#ficha")); }
  } else if (e.target.closest("[data-guia]")) abrirGuia();
  else if (o) abrirFicha(o.dataset.otro);
});

function abrirGuia() {
  $("#guia-tabla").innerHTML = `<thead><tr><th>Producto</th><th>Talla</th><th>Medida</th></tr></thead><tbody>${APX.guia.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td><td>${esc(c)}</td></tr>`).join("")}</tbody>`;
  abrirCapa($("#guia"));
}
$("#pie-guia").addEventListener("click", abrirGuia);

function abrirCarrito() { pintarCarrito(); abrirCapa($("#carrito")); }
$("#abrir-carrito").addEventListener("click", abrirCarrito);

function htmlKitAviso(calc) {
  const k = calc.kit;
  const min = APX.ajustes.kitMin;
  const medidor = `<span class="medidor">${Array.from({ length: min }, (_, i) => `<i class="${i < k.cats.length ? "on" : ""}"></i>`).join("")}</span>`;
  if (k.aplica) return `<div class="aviso-kit listo">${medidor}<span>Kit completo: ${k.pct} % menos en todo.</span></div>`;
  return `<div class="aviso-kit">${medidor}<span>Agrega ${k.faltan === 1 ? "1 categoría más" : k.faltan + " categorías más"} y te descontamos ${k.pct} % de todo.</span></div>`;
}

function pintarCarrito() {
  const cuerpo = $("#carrito-cuerpo");
  const pie = $("#carrito-pie");
  carrito = carrito.filter(x => APX.producto(x.id));
  if (!carrito.length) {
    cuerpo.innerHTML = `<div class="carrito-vacio">${ico("bolsa", 'style="width:40px;height:40px"')}<strong>Tu carrito está vacío</strong><span>Empieza por lo que más usas.</span><button class="btn oscuro" data-cerrar data-ir="#tienda">Ver la tienda</button></div>`;
    pie.innerHTML = "";
    pie.style.display = "none";
    return;
  }
  pie.style.display = "";
  const calc = APX.calcular(carrito, null, cupon);
  cuerpo.innerHTML = htmlKitAviso(calc) + calc.lineas.map((l, i) => {
    const p = APX.producto(l.id);
    return `<div class="fila-c">
      <img src="${imagenDe(p, l.color)}" alt="">
      <div><h3>${esc(l.nombre)}</h3><span class="detalle">${esc(l.color)}${l.talla !== "Única" ? " · " + esc(l.talla) : ""} · ${Q(l.precio)} c/u</span>
        <div class="cantidad"><button data-mas="${i}" data-d="-1" aria-label="Quitar uno">−</button><span class="num">${l.cant}</span><button data-mas="${i}" data-d="1" aria-label="Agregar uno">+</button></div></div>
      <div class="derecha"><b>${Q(l.total)}</b><button class="quitar" data-quitar="${i}" aria-label="Quitar ${esc(l.nombre)}">${ico("basura")}</button></div>
    </div>`;
  }).join("") + htmlSugeridos();
  pie.innerHTML = `
    <div class="campo"><label for="cupon-carrito">Cupón</label><div class="cupon"><input class="entrada-texto" id="cupon-carrito" value="${esc(cupon)}" autocomplete="off" style="text-transform:uppercase;min-height:42px"><button class="btn claro chico" id="aplicar-cupon">Aplicar</button></div><span class="cupon-msg ${calc.cupon.ok ? "ok" : cupon ? "mal" : ""}">${esc(calc.cupon.msg)}</span></div>
    <div class="resumen">
      <div><span>Subtotal</span><span>${Q(calc.subtotal)}</span></div>
      ${calc.kit.monto ? `<div class="verde"><span>Kit APEX (−${calc.kit.pct} %)</span><span>−${Q(calc.kit.monto)}</span></div>` : ""}
      ${calc.cupon.monto ? `<div class="verde"><span>Cupón ${esc(cupon.toUpperCase())}</span><span>−${Q(calc.cupon.monto)}</span></div>` : ""}
      <div><span>Envío</span><span>${calc.faltaGratis > 0 ? "Se calcula en el pago" : "Gratis"}</span></div>
      <div class="total"><span>Total estimado</span><span>${Q(calc.neto)}</span></div>
    </div>
    ${calc.faltaGratis > 0 ? `<small style="color:var(--suave)">Te faltan ${Q(calc.faltaGratis)} para el envío gratis.</small>` : ""}
    <button class="btn ancho-total" id="continuar">Continuar ${ico("flecha")}</button>`;
  $$("img[data-src-p]", cuerpo).forEach(img => { const x = APX.producto(img.dataset.srcP); img.src = imagenDe(x, x.colores[0].n); });
}
function htmlSugeridos() {
  const cats = new Set(carrito.map(x => APX.producto(x.id).cat));
  const ids = new Set(carrito.map(x => x.id));
  const s = APX.productos.filter(p => p.activo && !ids.has(p.id) && !cats.has(p.cat) && APX.totalDisponible(p)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0));
  const lista = (s.length >= 3 ? s : s.concat(APX.productos.filter(p => p.activo && !ids.has(p.id) && !s.includes(p)))).slice(0, 3);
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
      const p = APX.producto(it.id);
      if (APX.disponible(p, it.color, it.talla) <= it.cant) { aviso("No hay más de esa talla.", { tipo: "mal" }); return; }
    }
    it.cant += d;
    if (it.cant <= 0) carrito.splice(Number(m.dataset.mas), 1);
    guardarCarrito();
  } else if (q) {
    const [x] = carrito.splice(Number(q.dataset.quitar), 1);
    guardarCarrito();
    aviso("Quitaste un producto.", { accion: "Deshacer", fn: () => { carrito.push(x); guardarCarrito(); } });
  } else if (o) { abrirFicha(o.dataset.otroC); }
  else if (ir) { setTimeout(() => irA(ir.dataset.ir), 50); }
  else if (e.target.closest("#aplicar-cupon")) { cupon = $("#cupon-carrito").value.trim().toUpperCase(); guardarCarrito(); }
  else if (e.target.closest("#continuar")) { cerrarCapa($("#carrito")); abrirPago(); }
});
$("#carrito").addEventListener("keydown", e => { if (e.target.id === "cupon-carrito" && e.key === "Enter") { e.preventDefault(); $("#aplicar-cupon").click(); } });

function pintarKit() {
  const cats = new Set(carrito.map(x => (APX.producto(x.id) || {}).cat));
  $("#pasos-kit").innerHTML = APX.categorias.map((c, i) => `<div class="paso-kit ${cats.has(c.id) ? "hecho" : ""}"><span class="check">${ico("check", 'style="width:16px;height:16px"')}</span><span class="num" style="color:var(--naranja);font-weight:800">0${i + 1}</span><b>${esc(c.nombre)}</b><span>${cats.has(c.id) ? "Ya está en tu carrito" : esc(c.frase)}</span></div>`).join("");
  const calc = APX.calcular(carrito, null, "");
  const k = calc.kit;
  $("#kit-pct-t").textContent = APX.ajustes.kitPct + " %";
  $("#kit-mensaje").innerHTML = !carrito.length ? "Tu carrito está vacío. Empieza por cualquier categoría."
    : k.aplica ? `Kit completo: te ahorras <em>${Q(k.monto)}</em>.`
    : `Llevas ${k.cats.length} de ${APX.ajustes.kitMin}. Agrega ${k.faltan === 1 ? "una categoría más" : k.faltan + " categorías más"} y ahorras <em>${k.pct} %</em>.`;
}

const pago = { paso: 1, datos: leerLocal("apex.datos", {}), zona: null, pedido: null };
function itemsPago() { return carrito.map(x => ({ ...x })); }
function abrirPago() {
  if (!carrito.length) return;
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
$("#f-depto").addEventListener("change", () => { llenarMunis(); if (pago.zona !== "tienda") { pago.zona = sugerirZona(); pintarZonas(); } });
$("#f-muni").addEventListener("change", () => { if (pago.zona !== "tienda") { pago.zona = sugerirZona(); pintarZonas(); } });

function pintarZonas() {
  const calc = APX.calcular(itemsPago(), null, cupon);
  $("#zonas").innerHTML = APX.ajustes.zonas.map(z => {
    const gratis = z.id !== "tienda" && APX.ajustes.envioGratis && calc.neto >= APX.ajustes.envioGratis;
    return `<label class="zona"><input type="radio" name="zona" value="${z.id}" ${pago.zona === z.id ? "checked" : ""}><span><b>${esc(z.nombre)}</b><small>${esc(z.dias)}</small></span><span class="monto">${z.precio === 0 ? "Sin costo" : gratis ? `<s style="color:var(--suave);font-weight:500">${Q(z.precio)}</s> Gratis` : Q(z.precio)}</span></label>`;
  }).join("");
  $("#direccion").style.display = pago.zona === "tienda" ? "none" : "";
  pintarResumenPago();
}
$("#zonas").addEventListener("change", e => { pago.zona = e.target.value; pintarZonas(); });

function pintarResumenPago() {
  const calc = APX.calcular(itemsPago(), pago.paso >= 2 ? pago.zona : null, cupon);
  const items = pago.pedido ? pago.pedido.items : calc.lineas;
  $("#mini-items").innerHTML = items.map(l => { const p = APX.producto(l.id); return `<div class="mini-item"><img src="${p ? imagenDe(p, l.color) : placeholder}" alt=""><span>${esc(l.nombre)}<small>${esc(l.color)}${l.talla !== "Única" ? " · " + esc(l.talla) : ""} · ${l.cant} u.</small></span><b class="num">${Q(l.precio * l.cant)}</b></div>`; }).join("");
  const r = pago.pedido || { subtotal: calc.subtotal, kit: calc.kit.monto, descCupon: calc.cupon.monto, envio: calc.envio, total: calc.total, cupon: calc.cupon.ok ? cupon : "" };
  $("#resumen-pago").innerHTML = `
    <div><span>Subtotal</span><span>${Q(r.subtotal)}</span></div>
    ${r.kit ? `<div class="verde"><span>Kit APEX</span><span>−${Q(r.kit)}</span></div>` : ""}
    ${r.descCupon ? `<div class="verde"><span>Cupón ${esc(r.cupon)}</span><span>−${Q(r.descCupon)}</span></div>` : ""}
    <div><span>Envío</span><span>${pago.paso < 2 && !pago.pedido ? "Siguiente paso" : r.envio ? Q(r.envio) : "Sin costo"}</span></div>
    <div class="total"><span>Total</span><span>${Q(pago.pedido ? r.total : pago.paso < 2 ? calc.neto : calc.total)}</span></div>`;
}

function irPaso(n) {
  pago.paso = n;
  $$("#pago-pasos .pago-paso").forEach(el => el.classList.toggle("activo", Number(el.dataset.paso) === n));
  $$("#pasos li").forEach(li => { const p = Number(li.dataset.p); li.classList.toggle("actual", p === Math.min(n, 3)); li.classList.toggle("hecho", p < n); });
  $("#pago-volver").style.visibility = n === 1 || n === 4 ? "hidden" : "visible";
  pintarResumenPago();
  $("#pago").scrollTo({ top: 0 });
}
$$("[data-atras]").forEach(b => b.addEventListener("click", () => irPaso(pago.paso - 1)));
$("#pago-volver").addEventListener("click", () => irPaso(pago.paso - 1));
$("#pago-cerrar").addEventListener("click", () => cerrarCapa($("#pago")));

function marcar(id, msg) {
  const c = $("#" + id).closest(".campo");
  c.classList.toggle("mal", !!msg);
  const e = $(".error", c);
  if (e) e.textContent = msg || "";
  return !msg;
}
const digitos = s => s.replace(/\D/g, "");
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
  guardarLocal("apex.datos", pago.datos);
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
  guardarLocal("apex.datos", pago.datos);
  irPaso(3);
});
function aplicarCuponPago() {
  cupon = $("#f-cupon").value.trim().toUpperCase();
  guardarLocal("apex.cupon", cupon);
  const calc = APX.calcular(itemsPago(), pago.zona, cupon);
  const m = $("#cupon-msg-pago");
  m.textContent = calc.cupon.msg;
  m.className = "cupon-msg " + (calc.cupon.ok ? "ok" : cupon ? "mal" : "");
  pintarResumenPago();
  pintarCarrito();
}
$("#aplicar-cupon-pago").addEventListener("click", aplicarCuponPago);
$("#f-cupon").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicarCuponPago(); } });

$("#confirmar").addEventListener("click", () => {
  const b = $("#confirmar");
  b.disabled = true;
  const r = APX.pedir({
    cliente: { nombre: pago.datos.nombre, tel: pago.datos.tel, correo: pago.datos.correo },
    entrega: { zona: pago.zona, depto: pago.zona === "tienda" ? "" : pago.datos.depto, muni: pago.zona === "tienda" ? "" : pago.datos.muni, dir: pago.zona === "tienda" ? "" : pago.datos.dir, ref: pago.datos.ref || "", notas: $("#f-notas").value.trim() },
    items: itemsPago(),
    cupon
  });
  b.disabled = false;
  if (r.error) { aviso(esc(r.error), { tipo: "mal", ms: 5000 }); return; }
  pago.pedido = r.pedido;
  guardarLocal("apex.ultimo", { codigo: r.pedido.codigo, tel: pago.datos.tel });
  carrito = [];
  cupon = "";
  guardarCarrito();
  pintarTransferir();
  irPaso(4);
});

function filaCopiar(etq, valor, copiable = true) {
  return `<div class="fila-t"><span>${etq}</span><b>${esc(valor)}${copiable ? `<button class="copiar" data-copiar="${esc(valor)}">Copiar</button>` : ""}</b></div>`;
}
function htmlTicket(ped) {
  const b = APX.ajustes.banco;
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
      <span class="antetitulo" style="color:var(--naranja-osc)">Pedido apartado</span>
      <h2>Tu código es <span class="codigo">${ped.codigo}</span></h2>
      <p style="margin:0;color:var(--suave)">Tus tallas quedan apartadas ${APX.ajustes.apartadoHoras} horas. Haz la transferencia con el código en la descripción y sube el comprobante.</p>
      ${htmlTicket(ped)}
    </div>
    ${htmlSubir(ped)}
    <div class="navegacion-pago"><button class="btn claro" type="button" id="luego">Lo subo después</button></div>`;
  activarSubir($("#paso-transferir"), ped, () => pintarListo(ped, true));
  $("#luego").onclick = () => pintarListo(ped, false);
}

document.addEventListener("click", async e => {
  const c = e.target.closest("[data-copiar]");
  if (!c) return;
  try { await navigator.clipboard.writeText(c.dataset.copiar); c.textContent = "Copiado"; setTimeout(() => { c.textContent = "Copiar"; }, 1400); }
  catch (err) { aviso("No se pudo copiar. Mantén presionado el texto.", { tipo: "mal" }); }
});

async function achicar(archivo) {
  let blob = archivo;
  if (archivo.type === "application/pdf" || /\.pdf$/i.test(archivo.name)) blob = await APX_OCR.pdfAImagen(archivo);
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
    lectura.innerHTML = `<div class="lectura"><span>Leyendo el comprobante…</span><div class="progreso"><i style="--p:0.05"></i></div></div>`;
    let img;
    try { img = await achicar(archivo); } catch (err) { lectura.innerHTML = `<p class="cupon-msg mal">No pudimos abrir ese archivo. Prueba con una foto.</p>`; return; }
    let r = null;
    try {
      r = await APX_OCR.leer(img.blob, ped.total, p => { const i = $(".progreso i", lectura); if (i) i.style.setProperty("--p", Math.max(0.05, p)); });
    } catch (err) { r = null; }
    const coincide = r && r.monto != null && Math.abs(r.monto - ped.total) < 0.01;
    lectura.innerHTML = `<div class="vista-comp">
      <img src="${img.dataUrl}" alt="Tu comprobante">
      <div class="lectura">
        ${r ? `<div><span>Banco</span><b>${esc(r.banco || "No se leyó")}</b></div>
        <div><span>Monto</span><b class="${coincide ? "ok" : "mal"}">${r.monto != null ? Q(r.monto) : "No se leyó"} ${coincide ? "✓" : ""}</b></div>
        <div><span>Referencia</span><b>${esc(r.referencia || "No se leyó")}</b></div>
        <div><span>Fecha</span><b>${esc(r.fecha || "No se leyó")}</b></div>` : `<div><span>No pudimos leerlo solo, pero lo revisamos a mano.</span></div>`}
        ${r && !coincide && r.monto != null ? `<p class="cupon-msg mal" style="margin:6px 0 0">El monto no coincide con ${Q(ped.total)}. Revísalo antes de enviar.</p>` : ""}
      </div>
    </div>
    <div class="navegacion-pago" style="margin-top:var(--s4)"><button class="btn claro chico" type="button" data-otra>Escoger otra</button><button class="btn" type="button" data-enviar>Enviar comprobante</button></div>`;
    $("[data-otra]", lectura).onclick = () => input.click();
    $("[data-enviar]", lectura).onclick = () => {
      APX.adjuntarComprobante(ped.codigo, img.dataUrl, r ? { banco: r.banco, monto: r.monto, referencia: r.referencia, fecha: r.fecha } : null);
      alEnviar();
    };
  }
}

function mensajeWa(ped) {
  const lineas = ped.items.map(i => `• ${i.cant} × ${i.nombre} (${i.color}${i.talla !== "Única" ? ", " + i.talla : ""}) — ${Q(i.precio * i.cant)}`);
  return [`Hola APEX SPORTS, hice el pedido ${ped.codigo}.`, "", ...lineas, "", `Total: ${Q(ped.total)}`, `A nombre de: ${ped.cliente.nombre}`].join("\n");
}

function pintarListo(ped, subido) {
  $("#paso-transferir").innerHTML = `<div class="tarjeta-blanca listo-pedido">
    <span class="sello">${ico(subido ? "check" : "reloj", 'style="width:34px;height:34px"')}</span>
    <h2>${subido ? "Recibimos tu comprobante" : "Tu pedido está apartado"}</h2>
    <span class="codigo">${ped.codigo}</span>
    <p style="margin:0;color:var(--suave);max-width:44ch">${subido ? "Lo revisamos y te avisamos por WhatsApp cuando el pago esté aprobado. Puedes ver el avance en «Mi pedido»." : `Tienes ${APX.ajustes.apartadoHoras} horas para transferir. Cuando tengas el comprobante, súbelo en «Mi pedido» con tu código y teléfono.`}</p>
    <div class="navegacion-pago" style="justify-content:center">
      <a class="btn claro" href="${APX.waUrl(mensajeWa(ped))}" target="_blank" rel="noopener">${ico("chat")} Avisar por WhatsApp</a>
      <button class="btn oscuro" type="button" id="ver-mio">Ver mi pedido</button>
    </div>
  </div>`;
  $("#pasos").querySelectorAll("li").forEach(li => { li.classList.remove("actual"); li.classList.add("hecho"); });
  $("#ver-mio").onclick = () => { cerrarCapa($("#pago")); abrirMiPedido(ped.codigo, ped.cliente.tel); };
}

let miPedido = null;
function abrirMiPedido(codigo, tel) {
  APX.recargar();
  const p = APX.buscarPedido(codigo, tel);
  if (!p) return false;
  miPedido = { codigo: p.codigo, tel };
  pintarMiPedido();
  abrirCapa($("#mipedido"));
  return true;
}
function pintarMiPedido() {
  if (!miPedido) return;
  const p = APX.buscarPedido(miPedido.codigo, miPedido.tel);
  if (!p) return;
  const orden = ["recibido", "revision", "pagado", "preparando", "enviado", "entregado"];
  const fin = p.estado === "cancelado" || p.estado === "vencido";
  const idx = orden.indexOf(p.estado);
  const cuando = e => { const ev = [...p.eventos].reverse().find(x => x.e === e); return ev ? new Date(ev.t).toLocaleString("es-GT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; };
  const pasos = fin ? [...orden.slice(0, Math.max(1, p.eventos.filter(x => orden.includes(x.e)).length)), p.estado] : orden;
  const rechazo = p.comprobante && p.comprobante.rechazado != null && p.estado === "recibido";
  $("#mipedido").innerHTML = `
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
      <div><span class="antetitulo" style="color:var(--naranja-osc)">Mi pedido</span><h2 id="mp-titulo" style="margin:6px 0 0">${p.codigo}</h2></div>
      <button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button>
    </div>
    <p style="color:var(--suave);margin:4px 0 var(--s5)">${esc(p.cliente.nombre)} · ${p.items.reduce((a, i) => a + i.cant, 0)} piezas · <b style="color:var(--texto)">${Q(p.total)}</b></p>
    ${rechazo ? `<p class="aviso-kit" style="background:#fdecea;color:var(--rojo)">No pudimos validar el comprobante${p.comprobante.rechazado ? ": " + esc(p.comprobante.rechazado) : ""}. Sube uno nuevo, por favor.</p>` : ""}
    <ol class="linea-tiempo">${pasos.map(e => {
      const i = orden.indexOf(e);
      const cl = (e === "cancelado" || e === "vencido") ? "cancelado" : fin ? "hecho" : i < idx ? "hecho" : i === idx ? "actual" : "";
      return `<li class="${cl}"><i>${cl === "hecho" ? ico("check", 'style="width:14px;height:14px"') : cl === "cancelado" ? ico("x", 'style="width:14px;height:14px"') : ""}</i><span><b>${APX.estadoN(e)}</b><small>${cuando(e) || (i > idx ? "Pendiente" : "")}${e === "enviado" && p.guia ? " · Guía " + esc(p.guia) : ""}</small></span></li>`;
    }).join("")}</ol>
    ${p.estado === "recibido" ? htmlTicket(p) + `<div style="height:var(--s4)"></div>` + htmlSubir(p) : ""}
    <div class="navegacion-pago" style="margin-top:var(--s5)"><a class="btn claro" href="${APX.waUrl(mensajeWa(p))}" target="_blank" rel="noopener">${ico("chat")} Escribir por WhatsApp</a><button class="btn oscuro" data-cerrar>Listo</button></div>`;
  if (p.estado === "recibido") activarSubir($("#mipedido"), p, () => { aviso("Comprobante enviado. Lo revisamos y te avisamos."); pintarMiPedido(); });
}
$("#forma-consulta").addEventListener("submit", e => {
  e.preventDefault();
  const ok = abrirMiPedido($("#c-codigo").value, $("#c-tel").value);
  $("#c-msg").textContent = ok ? "" : "No encontramos un pedido con ese código y teléfono.";
});

APX.on(info => {
  APX.recargar();
  if (info.tipo === "estado" && miPedido && info.codigo === miPedido.codigo && $("#mipedido").classList.contains("abierto")) {
    const caja = $("#mipedido [data-lectura]");
    if (!caja || !caja.innerHTML) pintarMiPedido();
    aviso(`Tu pedido ${info.codigo}: ${APX.estadoN(info.estado).toLowerCase()}.`);
  }
  if (info.tipo === "producto" || info.tipo === "stock" || info.tipo === "ajustes" || info.tipo === "todo") {
    pintarCategorias();
    pintarTienda();
    pintarCarrito();
    pintarKit();
    pintarMarcador();
  }
});

function pintarMarcador() {
  $("#m-horas").textContent = APX.ajustes.apartadoHoras + " h";
  $("#m-gratis").textContent = "Q " + APX.fmt(APX.ajustes.envioGratis).replace(".00", "");
  $("#horas-apartado").textContent = APX.ajustes.apartadoHoras + " horas";
  const wa = APX.waUrl("Hola APEX SPORTS, quiero información sobre sus productos.");
  $("#wa").href = wa;
  $("#pie-wa").href = wa;
  $("#pie-ig").href = "https://instagram.com/" + encodeURIComponent(APX.ajustes.instagram || "");
}

function kitItems() {
  return APX.kitIds.map(k => ({ k, p: APX.producto(k.id) })).filter(x => x.p && x.p.activo).map(({ k, p }) => {
    const quiere = k.color && k.talla ? k : { color: k.color || p.colores[0].n, talla: k.talla || p.tallas[0] };
    const libre = APX.disponible(p, quiere.color, quiere.talla) - enCarrito(p.id, quiere.color, quiere.talla) > 0;
    const v = libre ? quiere : primeraVariante(p);
    return v ? { id: p.id, color: v.color, talla: v.talla, cant: 1, p } : null;
  }).filter(Boolean);
}
function pintarTicketKit() {
  const its = kitItems();
  const calc = APX.calcular(its, null, "");
  $("#kit-titulo").textContent = its.length + " piezas";
  $("#kit-antes").textContent = Q(calc.subtotal);
  $("#kit-total").textContent = Q(calc.neto);
  $("#kit-ahorro").textContent = calc.kit.monto ? `Ahorras ${Q(calc.kit.monto)} con el kit` : "";
}
$("#agregar-kit").addEventListener("click", () => {
  const its = kitItems();
  let n = 0;
  its.forEach(x => { if (agregar(x.id, x.color, x.talla, 1, true)) n++; });
  if (n) aviso(`Agregaste ${n} piezas de tu kit.`, { accion: "Ver carrito", fn: abrirCarrito });
});

function iniciarLenis() {
  if (reducir || !window.Lenis) return;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, smoothWheel: true });
  const f = t => { lenis.raf(t); requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

async function iniciarPortada() {
  const portada = $("#portada");
  if (!hayWebGL() || pocaSenal) { portada.classList.add("sin3d"); return; }
  const its = kitItems();
  $("#etiquetas").innerHTML = its.map(x => `<div class="etiqueta"><span>${esc(x.p.nombre)}</span><b>${Q(APX.precioDe(x.p, x.talla))}</b></div>`).join("");
  try {
    const { iniciar } = await import("./portada.js");
    const etapas = $$(".etapa", portada);
    let actual = 0;
    iniciar({
      canvas: $("#lienzo"),
      seccion: portada,
      etiquetas: $("#etiquetas"),
      productos: its.map(x => ({ id: x.id, tipo: x.p.modelo, color: APX.hexDe(x.p, x.color), forma: x.p.forma })),
      alProgreso: q => {
        const e = q < 0.3 ? 0 : q < 0.66 ? 1 : 2;
        if (e === actual) return;
        actual = e;
        portada.dataset.etapa = e;
        etapas.forEach((el, i) => { el.classList.toggle("activa", i === e); el.setAttribute("aria-hidden", String(i !== e)); });
      }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => $("#lienzo").classList.add("listo")));
    $("#lienzo").addEventListener("apx-3d-perdido", () => portada.classList.add("sin3d"));
  } catch (err) {
    portada.classList.add("sin3d");
  }
}

async function entrada() {
  history.scrollRestoration = "manual";
  scrollTo(0, 0);
  const el = $("#entrada");
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
  await new Promise(r => setTimeout(r, reducir ? 0 : 260));
  el.classList.add("llenando");
  await new Promise(r => setTimeout(r, reducir ? 100 : 1150 + 260));
  el.classList.add("fuera");
  document.body.classList.remove("bloqueado");
  setTimeout(() => $("#portada").classList.add("entro"), 240);
  setTimeout(() => el.remove(), 700);
  iniciarLenis();
  setTimeout(() => { procesar(); iniciarPortada(); }, reducir ? 0 : 500);
}

$("#anio").textContent = new Date().getFullYear();
pintarMarcador();
pintarCategorias();
pintarTienda();
pintarContador();
pintarKit();
pintarTicketKit();
entrada();
