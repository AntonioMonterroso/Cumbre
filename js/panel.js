const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { Q, esc } = CMB;
const ico = (n, extra = "") => `<svg class="icono" ${extra}><use href="#i-${n}"/></svg>`;
const VENDIDO = ["pagado", "preparando", "enviado", "entregado"];
const MENU = [
  { id: "hoy", n: "Hoy", i: "hoy", g: "Ventas" },
  { id: "pedidos", n: "Pedidos", i: "pedidos", g: "Ventas" },
  { id: "envios", n: "Envíos", i: "camion", g: "Ventas" },
  { id: "devoluciones", n: "Cambios", i: "cambio", g: "Ventas" },
  { id: "clientes", n: "Clientes", i: "clientes", g: "Ventas" },
  { id: "mensajes", n: "Mensajes", i: "chat", g: "Ventas" },
  { id: "productos", n: "Productos", i: "productos", g: "Catálogo" },
  { id: "inventario", n: "Inventario", i: "inventario", g: "Catálogo" },
  { id: "compras", n: "Compras", i: "compras", g: "Catálogo" },
  { id: "cupones", n: "Cupones", i: "cupones", g: "Catálogo" },
  { id: "resenas", n: "Reseñas", i: "estrella", g: "Catálogo" },
  { id: "caja", n: "Caja", i: "caja", g: "Dinero" },
  { id: "reportes", n: "Reportes", i: "reportes", g: "Dinero" },
  { id: "analitica", n: "Analítica", i: "analitica", g: "Dinero" },
  { id: "contenido", n: "Contenido", i: "contenido", g: "Tienda" },
  { id: "usuarios", n: "Usuarios", i: "usuarios", g: "Tienda" },
  { id: "ajustes", n: "Ajustes", i: "ajustes", g: "Tienda" }
];
const PERMISOS = {
  dueno: MENU.map(m => m.id),
  ventas: ["hoy", "pedidos", "envios", "devoluciones", "clientes", "mensajes", "inventario", "resenas"],
  bodega: ["hoy", "envios", "devoluciones", "inventario", "compras", "productos"]
};
const NOMBRE_ROL = { dueno: "Dueño", ventas: "Ventas", bodega: "Bodega" };
const DESC_ROL = { dueno: "Todo: ventas, dinero, contenido y usuarios", ventas: "Pedidos, envíos, cambios, clientes y mensajes", bodega: "Envíos, cambios, inventario y compras" };
let rol = sessionStorage.getItem("cumbre.rol");
let usuario = (() => { try { return JSON.parse(sessionStorage.getItem("cumbre.usuario")); } catch (e) { return null; } })();
if (!usuario) rol = null;

const leer = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const guardar = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#e8e5de"/></svg>');
function img(p, color, w = 200) {
  if (!p || !p.foto) return placeholder;
  return /images\.unsplash\.com/.test(p.foto) ? p.foto.replace(/([?&])w=\d+/, "$1w=" + w).replace(/([?&])h=\d+/, "$1h=" + w) : p.foto;
}
const fecha = (t, larga) => new Date(t).toLocaleString("es-GT", larga ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const dia = t => new Date(t).toLocaleDateString("es-GT", { day: "numeric", month: "short" });
const zonaN = id => (CMB.ajustes.zonas.find(z => z.id === id) || { nombre: id }).nombre;
const catN = id => (CMB.categorias.find(c => c.id === id) || { nombre: id }).nombre;
const piezasDe = p => p.items.reduce((a, i) => a + i.cant, 0);
const sinAcentos = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const digitos = s => String(s || "").replace(/\D/g, "");
const chipEstado = e => `<span class="estado ${e}">${CMB.estadoCorto(e)}</span>`;
const porConfirmar = p => p.metodo === "contra" && p.estado === "recibido" && !(p.despacho && p.despacho.confirmado);
const chipPed = p => porConfirmar(p) ? `<span class="estado revision">Por confirmar</span>` : chipEstado(p.estado);
const nombreEstado = (p, e) => p.metodo === "contra" && e === "recibido" ? "Pedido contra entrega" : p.metodo === "contra" && e === "entregado" ? "Entregado y cobrado" : CMB.estadoN(e);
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
function imprimirEtiqueta(p) {
  const contra = p.metodo === "contra";
  const tel = "+" + CMB.ajustes.whatsapp.replace(/^(\d{3})(\d{4})(\d{4})$/, "$1 $2 $3");
  imprimir(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiqueta ${p.codigo}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>
    @page{size:4in 6in;margin:0}*{box-sizing:border-box}html,body{margin:0}body{width:4in;height:6in;padding:.22in;font-family:Archivo,sans-serif;color:#0a0f1f;display:flex;flex-direction:column;gap:.12in}
    .cab{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0a0f1f;padding-bottom:.08in}
    .marca{display:flex;align-items:center;gap:6px;font-weight:900;font-size:18px;letter-spacing:.06em;font-stretch:125%}
    .cod{font-weight:900;font-size:20px;font-stretch:80%;letter-spacing:.04em}
    .et{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#4e5774;font-weight:700;margin-bottom:2px}
    .para{border:2px solid #0a0f1f;border-radius:8px;padding:.12in;flex:1}
    .nom{font-size:20px;font-weight:900;line-height:1.1;font-stretch:110%}.dir{font-size:14px;line-height:1.35;margin-top:4px}.lug{font-size:16px;font-weight:800;margin-top:6px;text-transform:uppercase}
    .fila{display:flex;justify-content:space-between;gap:.1in;font-size:11px}
    .cobrar{border:3px solid #0a0f1f;border-radius:8px;padding:.08in .12in;display:flex;justify-content:space-between;align-items:center}.cobrar b{font-size:22px;font-weight:900}
    .barras{height:.5in;background:repeating-linear-gradient(90deg,#0a0f1f 0 2px,transparent 2px 4px,#0a0f1f 4px 7px,transparent 7px 9px,#0a0f1f 9px 10px,transparent 10px 13px)}
  </style></head><body>
    <div class="cab"><span class="marca"><svg width="22" height="22" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span><span class="cod">${p.codigo}</span></div>
    <div class="para"><div class="et">Para</div><div class="nom">${esc(p.cliente.nombre)}</div><div class="dir">${esc(p.entrega.dir)}${p.entrega.ref ? "<br>" + esc(p.entrega.ref) : ""}</div><div class="lug">${esc(p.entrega.muni)}, ${esc(p.entrega.depto)}</div><div class="dir">Tel. ${esc(p.cliente.tel)}</div></div>
    ${contra ? `<div class="cobrar"><span class="et" style="margin:0;color:#0a0f1f">Cobrar al entregar</span><b>${Q(p.total)}</b></div>` : ""}
    <div class="fila"><span><span class="et">De</span><br>CUMBRE · ${esc(tel)}</span><span style="text-align:right"><span class="et">Contenido</span><br>${piezasDe(p)} piezas · ${esc(zonaN(p.entrega.zona))}</span></div>
    <div class="barras" aria-hidden="true"></div>
  </body></html>`);
}

function aviso(texto, { accion, fn, tipo, ms = 4200 } = {}) {
  const el = document.createElement("div");
  el.className = "aviso" + (tipo ? " " + tipo : "");
  el.innerHTML = `<span>${texto}</span>` + (accion ? `<button class="accion">${esc(accion)}</button>` : "");
  const quitar = () => { el.classList.add("sale"); setTimeout(() => el.remove(), 230); };
  if (accion) el.querySelector(".accion").onclick = () => { fn && fn(); quitar(); };
  $("#avisos").append(el);
  setTimeout(quitar, ms);
}

const pila = [];
function abrir(el, html) {
  if (html != null) el.innerHTML = html;
  if (!pila.includes(el)) pila.push(el);
  el.classList.add("abierto");
  el.setAttribute("aria-hidden", "false");
  $("#fondo").classList.add("abierto");
  document.body.classList.add("bloqueado");
  setTimeout(() => { const f = el.querySelector("[data-enfoque]") || el.querySelector("input, select, textarea, button"); f && f.focus({ preventScroll: true }); }, 60);
}
function cerrar(el) {
  el = el || pila[pila.length - 1];
  if (!el) return;
  const i = pila.indexOf(el);
  if (i >= 0) pila.splice(i, 1);
  el.classList.remove("abierto");
  el.setAttribute("aria-hidden", "true");
  if (el._alCerrar) { const f = el._alCerrar; el._alCerrar = null; f(); }
  if (!pila.length) { $("#fondo").classList.remove("abierto"); document.body.classList.remove("bloqueado"); }
}
$("#fondo").addEventListener("click", () => cerrar());
document.addEventListener("keydown", e => { if (e.key === "Escape" && pila.length) cerrar(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-cerrar]"); if (b) cerrar(b.closest(".cajon, .dialogo")); });

function preguntar({ titulo, texto = "", campos = [], aceptar = "Aceptar", peligro = false }) {
  return new Promise(ok => {
    const d = $("#dialogo");
    const html = `<h2>${esc(titulo)}</h2>${texto ? `<p style="color:var(--suave);margin:0 0 var(--s4)">${texto}</p>` : ""}
      <form id="preg" novalidate style="display:grid;gap:var(--s4)">
        ${campos.map(c => c.tipo === "check"
          ? `<label class="casilla"><input type="checkbox" name="${c.id}" ${c.valor ? "checked" : ""}> ${esc(c.label)}</label>`
          : c.tipo === "select"
          ? `<div class="campo"><label for="pq-${c.id}">${esc(c.label)}</label><select class="selector" id="pq-${c.id}" name="${c.id}">${c.opciones.map(o => `<option ${o === c.valor ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`
          : `<div class="campo"><label for="pq-${c.id}">${esc(c.label)}</label>${c.tipo === "area" ? `<textarea class="entrada-texto" id="pq-${c.id}" name="${c.id}" ${c.requerido ? "required" : ""}>${esc(c.valor || "")}</textarea>` : `<input class="entrada-texto" id="pq-${c.id}" name="${c.id}" value="${esc(c.valor || "")}" placeholder="${esc(c.ph || "")}" ${c.requerido ? "required" : ""}>`}<span class="error"></span></div>`).join("")}
        <div style="display:flex;gap:var(--s3);justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn claro" data-no>Cancelar</button><button type="submit" class="btn ${peligro ? "" : "oscuro"}" ${peligro ? 'style="--fondo:var(--rojo);--tinta:#fff"' : ""}>${esc(aceptar)}</button></div>
      </form>`;
    let resuelto = false;
    d._alCerrar = () => { if (!resuelto) { resuelto = true; ok(null); } };
    abrir(d, html);
    $("[data-no]", d).onclick = () => cerrar(d);
    $("#preg", d).onsubmit = e => {
      e.preventDefault();
      const f = e.target;
      let bien = true;
      for (const c of campos) if (c.requerido) {
        const inp = f.elements[c.id];
        const vacio = !inp.value.trim();
        inp.closest(".campo").classList.toggle("mal", vacio);
        $(".error", inp.closest(".campo")).textContent = vacio ? "Este dato hace falta." : "";
        if (vacio) bien = false;
      }
      if (!bien) return;
      const v = {};
      for (const c of campos) v[c.id] = c.tipo === "check" ? f.elements[c.id].checked : f.elements[c.id].value.trim();
      resuelto = true;
      d._alCerrar = null;
      cerrar(d);
      ok(v);
    };
  });
}

function verImagen(src) {
  abrir($("#visor-img"), `<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div><img src="${src}" alt="Comprobante">`);
}

function entrar() {
  const us = CMB.usuarios.filter(u => u.activo);
  let elegido = us[0] ? us[0].id : null;
  $("#app").innerHTML = `<div class="entrar"><div class="entrar-caja">
    <a class="marca" href="index.html" style="color:var(--carbon)"><svg><use href="#i-marca"/></svg><span>CUMBRE</span></a>
    <div><h1>Panel de la tienda</h1><p style="margin-top:8px">Escoge tu usuario y escribe tu PIN.</p></div>
    <div class="roles" role="group" aria-label="Usuario">
      ${us.map((u, i) => `<button class="rol" data-u="${u.id}" aria-pressed="${i === 0}"><b>${esc(u.nombre)}</b><small>${esc(NOMBRE_ROL[u.rol] || u.rol)} · ${esc(DESC_ROL[u.rol] || "")}</small></button>`).join("")}
    </div>
    <form id="f-entrar" class="entrar-pin" novalidate>
      <div class="campo"><label for="pin">PIN</label><input class="entrada-texto" id="pin" inputmode="numeric" autocomplete="off" maxlength="6" type="password" data-enfoque><span class="error" aria-live="polite"></span></div>
      <button class="btn oscuro ancho-total" type="submit">Entrar ${ico("flecha")}</button>
    </form>
    <p class="demo-pin">Demo: Dueño 1111 · Ventas 2222 · Bodega 3333</p>
  </div></div>`;
  $(".roles").onclick = e => { const b = e.target.closest("[data-u]"); if (!b) return; elegido = b.dataset.u; $$(".rol").forEach(x => x.setAttribute("aria-pressed", String(x === b))); $("#pin").focus(); };
  $("#f-entrar").onsubmit = e => {
    e.preventDefault();
    const u = CMB.verificarPin(elegido, $("#pin").value.trim());
    const c = $("#pin").closest(".campo");
    if (!u) {
      c.classList.add("mal");
      $(".error", c).textContent = "Ese PIN no es. Revisa e intenta otra vez.";
      $("#pin").animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: 360, easing: "linear" });
      $("#pin").select();
      return;
    }
    usuario = { id: u.id, nombre: u.nombre, rol: u.rol };
    rol = u.rol;
    sessionStorage.setItem("cumbre.rol", rol);
    sessionStorage.setItem("cumbre.usuario", JSON.stringify(usuario));
    if (!location.hash) location.hash = "#/hoy";
    armar();
    CMB.registrar("Entró al panel");
  };
  $("#pin").oninput = () => { const c = $("#pin").closest(".campo"); c.classList.remove("mal"); $(".error", c).textContent = ""; };
}

function contar() {
  const revisar = CMB.pedidos.filter(p => p.estado === "revision").length;
  const despachar = CMB.pedidos.filter(p => p.estado === "pagado" || p.estado === "preparando").length;
  let bajos = 0;
  for (const p of CMB.productos) if (p.activo) for (const c of p.colores) for (const t of p.tallas) if (CMB.disponible(p, c.n, t) <= 2) bajos++;
  const confirmar = CMB.pedidos.filter(porConfirmar).length;
  const resenas = CMB.resenas.filter(r => r.estado === "pendiente").length;
  return { revisar: revisar + confirmar, despachar, bajos, resenas };
}

function ruta() {
  const [v, a] = location.hash.replace(/^#\/?/, "").split("/");
  const vista = PERMISOS[rol].includes(v) ? v : "hoy";
  return { vista, arg: a ? decodeURIComponent(a) : "" };
}

function armar() {
  if (!rol || !PERMISOS[rol]) { entrar(); return; }
  const menu = MENU.filter(m => PERMISOS[rol].includes(m.id));
  const movil = menu.slice(0, 4);
  const grupos = [...new Set(menu.map(m => m.g))];
  $("#app").innerHTML = `<div class="armazon">
    <aside class="lateral">
      <a class="marca" href="index.html" target="_blank" rel="noopener"><svg><use href="#i-marca"/></svg><span>CUMBRE</span></a>
      <nav class="menu" aria-label="Panel"><span class="menu-marca" aria-hidden="true"></span>${grupos.map(g => `<span class="menu-grupo">${g}</span>` + menu.filter(m => m.g === g).map(m => `<a href="#/${m.id}" data-m="${m.id}">${ico(m.i)}<span>${m.n}</span><span class="insignia-menu" data-badge="${m.id}" hidden></span></a>`).join("")).join("")}</nav>
      <div class="lateral-pie"><span>Demo sin conexión: los datos viven en este navegador.</span></div>
    </aside>
    <div class="contenido">
      <header class="tope">
        <h1 id="titulo">Hoy</h1>
        <div class="tope-acc">
          <button class="btn-icono" id="avisos-btn" aria-label="Activar avisos de pedidos nuevos" title="Avisos de pedidos nuevos">${ico("campana")}</button>
          <a class="btn claro chico solo-escritorio" href="index.html" target="_blank" rel="noopener">${ico("tienda")} Ver tienda</a>
          <span class="rol-chip">${esc(usuario.nombre)}${usuario.nombre !== NOMBRE_ROL[rol] ? " · " + NOMBRE_ROL[rol] : ""}</span>
          <button class="btn-icono" id="salir" aria-label="Salir" title="Salir">${ico("salir")}</button>
        </div>
      </header>
      <main class="vista" id="vista"></main>
    </div>
    <nav class="barra-movil" aria-label="Panel">${movil.map(m => `<a href="#/${m.id}" data-m="${m.id}">${ico(m.i)}<span>${m.n}</span><span class="insignia-menu" data-badge="${m.id}" hidden></span></a>`).join("")}${menu.length > 4 ? `<button id="mas-menu" data-m="mas">${ico("mas-menu")}<span>Más</span></button>` : ""}</nav>
  </div>`;
  $("#salir").onclick = () => { CMB.registrar("Salió del panel"); sessionStorage.removeItem("cumbre.rol"); sessionStorage.removeItem("cumbre.usuario"); rol = null; usuario = null; location.hash = ""; entrar(); };
  $("#avisos-btn").onclick = activarAvisos;
  const mas = $("#mas-menu");
  if (mas) mas.onclick = () => { abrir($("#dialogo"), `<h2>Más</h2><nav class="menu-mas">${menu.slice(4).map((m, i) => `<a href="#/${m.id}" data-cerrar style="--i:${i}">${ico(m.i)}<span>${m.n}</span><span class="insignia-menu" data-badge="${m.id}" hidden></span></a>`).join("")}</nav>`); pintarInsignias(); };
  pintar();
}

function pintarInsignias() {
  const c = contar();
  $$("[data-badge]").forEach(b => {
    const extra = INSIGNIAS[b.dataset.badge];
  const v = b.dataset.badge === "pedidos" ? c.revisar : b.dataset.badge === "inventario" ? c.bajos : b.dataset.badge === "resenas" ? c.resenas : extra ? extra() : 0;
    b.hidden = !v;
    b.textContent = v;
    b.classList.toggle("gris", b.dataset.badge === "inventario");
  });
}

const VISTAS = {};
const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
let ultimaVista = null;
function moverMarca() {
  const m = $(".menu-marca");
  const a = $(".lateral .menu a[aria-current='page']");
  if (!m) return;
  if (!a) { m.classList.remove("si"); return; }
  const snap = !m.classList.contains("si");
  if (snap) m.classList.add("salta");
  m.style.transform = `translateY(${a.offsetTop}px)`;
  m.style.height = a.offsetHeight + "px";
  if (snap) { void m.offsetWidth; m.classList.remove("salta"); }
  m.classList.add("si");
}
function contarCifra(el) {
  const txt = el.textContent;
  const m = txt.match(/^(\D*?)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return;
  const fin = Number(m[2].replace(/,/g, ""));
  if (!isFinite(fin) || fin === 0) return;
  const dec = (m[2].split(".")[1] || "").length;
  const fmt = v => v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const t0 = performance.now(), dur = 800;
  const paso = ahora => {
    if (!el.isConnected) return;
    const k = Math.min(1, (ahora - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = m[1] + fmt(k < 1 ? fin * e : fin) + m[3];
    if (k < 1) requestAnimationFrame(paso);
  };
  el.textContent = m[1] + fmt(0) + m[3];
  requestAnimationFrame(paso);
}
function entradaVista(el) {
  el.classList.remove("entra");
  [...el.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 8)));
  $$(".tabla-p tbody tr", el).forEach((r, i) => r.style.setProperty("--f", Math.min(i, 14)));
  $$(".kpi", el).forEach((k, i) => k.style.setProperty("--f", i));
  void el.offsetWidth;
  el.classList.add("entra");
  clearTimeout(el._entra);
  el._entra = setTimeout(() => el.classList.remove("entra"), 1400);
  if (!reducir) $$(".kpi strong", el).forEach(contarCifra);
}
addEventListener("resize", () => moverMarca());
const INSIGNIAS = {};
const TAREAS = [];
function pintar() {
  if (!rol || !$("#titulo")) return;
  const { vista, arg } = ruta();
  $$("[data-m]").forEach(a => { if (a.dataset.m === vista) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("#titulo").textContent = (MENU.find(m => m.id === vista) || {}).n || "";
  const el = $("#vista");
  el.onclick = null;
  el.oninput = null;
  el.onchange = null;
  el.onsubmit = null;
  if (VISTAS[vista]) VISTAS[vista](el, arg); else el.innerHTML = `<div class="nada">Esta sección todavía no está lista.</div>`;
  pintarInsignias();
  moverMarca();
  if (vista !== ultimaVista) { ultimaVista = vista; entradaVista(el); }
  document.dispatchEvent(new CustomEvent("panel:pintado", { detail: { vista } }));
}
addEventListener("hashchange", () => {
  const { vista, arg } = ruta();
  const abriendoPedido = vista === "pedidos" && CMB.pedido(arg);
  if (!abriendoPedido) while (pila.length) cerrar();
  pintar();
  scrollTo(0, 0);
});

function repintar() {
  const y = scrollY;
  pintar();
  scrollTo(0, y);
  if ($("#cajon").classList.contains("abierto") && $("#cajon")._repintar) $("#cajon")._repintar();
}

VISTAS.hoy = el => {
  const ahora = new Date();
  const hoy0 = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).getTime();
  const mes0 = new Date(ahora.getFullYear(), ahora.getMonth(), 1).getTime();
  const vend = CMB.pedidos.filter(p => VENDIDO.includes(p.estado));
  const sum = a => a.reduce((s, p) => s + p.total, 0);
  const vHoy = vend.filter(p => p.t >= hoy0);
  const vMes = vend.filter(p => p.t >= mes0);
  const c = contar();
  const toca = [];
  CMB.pedidos.filter(p => p.estado === "revision").sort((a, b) => a.t - b.t).forEach(p => toca.push({ i: "subir", t: `Revisar el pago de ${p.codigo}`, s: `${esc(p.cliente.nombre)} · ${Q(p.total)}`, b: "Revisar", fn: `p:${p.codigo}` }));
  CMB.pedidos.filter(p => p.estado === "pagado").forEach(p => toca.push({ i: "productos", t: `Preparar ${p.codigo}`, s: `${piezasDe(p)} piezas · ${esc(zonaN(p.entrega.zona))}`, b: "Abrir", fn: `p:${p.codigo}` }));
  CMB.pedidos.filter(p => p.estado === "preparando").forEach(p => toca.push({ i: "flecha", t: `Despachar ${p.codigo}`, s: `${esc(p.entrega.muni || zonaN(p.entrega.zona))}`, b: "Abrir", fn: `p:${p.codigo}` }));
  CMB.pedidos.filter(porConfirmar).forEach(p => toca.push({ i: "chat", t: `Confirmar ${p.codigo} (contra entrega)`, s: `${esc(p.cliente.nombre)} · cobrar ${Q(p.total)}`, b: "Confirmar", fn: `p:${p.codigo}` }));
  if (c.resenas && PERMISOS[rol].includes("resenas")) toca.push({ i: "estrella", t: `${c.resenas} reseñas por revisar`, s: "Publícalas o escóndelas", b: "Ver", fn: "v:resenas" });
  CMB.pedidos.filter(p => p.estado === "recibido" && p.metodo !== "contra" && Date.now() - p.t > 12 * 36e5).forEach(p => toca.push({ i: "chat", t: `Recordar el pago de ${p.codigo}`, s: `Apartado desde ${fecha(p.t)}`, b: "Abrir", fn: `p:${p.codigo}` }));
  TAREAS.forEach(f => { try { (f() || []).forEach(x => toca.push(x)); } catch (e) {} });
  if (c.bajos && PERMISOS[rol].includes("inventario")) toca.push({ i: "inventario", t: `${c.bajos} tallas con 2 o menos`, s: "Revisa qué conviene pedir", b: "Ver", fn: "v:inventario" });
  const ult = [...CMB.pedidos].sort((a, b) => b.t - a.t).slice(0, 6);
  const dias = Array.from({ length: 14 }, (_, i) => { const d0 = hoy0 - (13 - i) * 864e5; return { t: d0, v: sum(vend.filter(p => p.t >= d0 && p.t < d0 + 864e5)) }; });
  el.innerHTML = `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Ventas de hoy</span><strong>${Q(sum(vHoy))}</strong><small>${vHoy.length} pedidos</small></div>
      <div class="kpi"><span>Ventas del mes</span><strong>${Q(sum(vMes))}</strong><small>${vMes.length} pedidos</small></div>
      <a class="kpi ${c.revisar ? "rosa" : ""}" href="#/pedidos/revisar"><span>Por revisar</span><strong>${c.revisar}</strong><small>Comprobantes y contra entrega</small></a>
      <a class="kpi" href="#/pedidos/despachar"><span>Por despachar</span><strong>${c.despachar}</strong><small>Pagados o en preparación</small></a>
    </div></div>
    <div class="dos">
      <section class="tarjeta-p"><h2>Lo que toca</h2>${toca.length ? `<ul class="toca">${toca.slice(0, 5).map(x => `<li><span class="ic">${ico(x.i)}</span><span><b>${x.t}</b><small>${x.s}</small></span><button class="btn oscuro chico" data-ir="${x.fn}">${x.b}</button></li>`).join("")}</ul>${toca.length > 5 ? `<p class="peq" style="color:var(--suave);margin:var(--s3) 0 0">Y ${toca.length - 5} más en Pedidos.</p>` : ""}` : `<div class="nada">Todo al día.</div>`}</section>
      <div style="display:grid;gap:var(--s6)">${htmlMeta(vMes)}<section class="tarjeta-p"><h2>Últimos 14 días</h2>${grafica(dias)}</section></div>
    </div>
    <section class="tarjeta-p"><h2 class="con-acc">Últimos pedidos <a class="btn claro chico" href="#/pedidos">Ver todos</a></h2>${tablaPedidos(ult)}</section>`;
  el.onclick = e => {
    const b = e.target.closest("[data-ir]");
    const f = e.target.closest("[data-ped]");
    if (b) { const [k, ...r] = b.dataset.ir.split(":"); const v = r.join(":"); if (k === "p") abrirPedido(v); else location.hash = "#/" + v; }
    else if (f) abrirPedido(f.dataset.ped);
  };
};

function htmlMeta(vMes) {
  const meta = Number(CMB.ajustes.metaMes) || 0;
  if (!meta) return "";
  const h = new Date();
  const hecho = vMes.reduce((a, p) => a + p.total, 0);
  const diasMes = new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate();
  const quedan = Math.max(1, diasMes - h.getDate() + 1);
  const falta = Math.max(0, meta - hecho);
  const pct = Math.min(1, hecho / meta);
  const ritmo = hecho / h.getDate() * diasMes;
  return `<section class="tarjeta-p meta"><h2 class="con-acc">Meta del mes ${rol === "dueno" ? `<a class="lapiz" href="#/ajustes" aria-label="Cambiar la meta">${ico("lapiz")}</a>` : ""}</h2>
    <div class="meta-cifras"><strong>${Q(hecho)}</strong><span>de ${Q(meta)}</span></div>
    <div class="meta-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}" aria-label="Avance de la meta"><i style="--v:${pct.toFixed(3)}"></i><b style="left:${Math.min(100, h.getDate() / diasMes * 100).toFixed(1)}%" title="Hoy"></b></div>
    <p>${falta ? `Faltan <b>${Q(falta)}</b>: unos <b>${Q(falta / quedan)}</b> por día en los ${quedan} días que quedan. ${ritmo >= meta ? "A este ritmo la alcanzas." : "A este ritmo cerrarías en " + Q(ritmo) + "."}` : "<b>Meta cumplida.</b> Todo lo que entre de aquí al cierre es extra."}</p>
  </section>`;
}

function grafica(dias) {
  const W = 640, H = 220, pad = 28;
  const max = Math.max(1, ...dias.map(d => d.v));
  const bw = (W - pad) / dias.length;
  return `<svg class="grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas por día">
    ${[0.5, 1].map(k => `<line x1="${pad}" x2="${W}" y1="${H - 24 - (H - 40) * k}" y2="${H - 24 - (H - 40) * k}" stroke="#e1e4f0"/><text x="0" y="${H - 20 - (H - 40) * k}">${Math.round(max * k / 100) * 100 >= 1000 ? (Math.round(max * k / 100) / 10).toFixed(1) + "k" : Math.round(max * k)}</text>`).join("")}
    ${dias.map((d, i) => { const h = (H - 40) * d.v / max; const x = pad + i * bw + bw * 0.18; return `<rect x="${x.toFixed(1)}" y="${(H - 24 - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(h, d.v ? 2 : 0).toFixed(1)}" rx="4" fill="${i === dias.length - 1 ? "#f490b8" : "#1b2340"}"><title>${dia(d.t)}: ${Q(d.v)}</title></rect>${dias.length <= 16 || i % Math.ceil(dias.length / 12) === 0 ? `<text x="${(x + bw * 0.32).toFixed(1)}" y="${H - 6}" text-anchor="middle">${new Date(d.t).getDate()}</text>` : ""}`; }).join("")}
  </svg>`;
}

function tablaPedidos(lista) {
  if (!lista.length) return `<div class="nada">No hay pedidos con ese filtro.</div>`;
  return `<div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th class="der">Total</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(p => `<tr class="fila-click" data-ped="${p.codigo}"><td><b>${p.codigo}</b></td><td class="peq">${fecha(p.t)}</td><td>${esc(p.cliente.nombre)}<div class="peq">${esc(p.cliente.tel)}</div></td><td class="peq">${esc(p.entrega.zona === "tienda" ? "En tienda" : (p.entrega.muni || "") + (p.entrega.depto ? ", " + p.entrega.depto : ""))}</td><td class="der"><b>${Q(p.total)}</b><div class="peq">${piezasDe(p)} piezas${p.metodo === "contra" ? " · contra entrega" : ""}</div></td><td>${chipPed(p)}</td><td><button class="lapiz" aria-label="Ver ${p.codigo}">${ico("ojo")}</button></td></tr>`).join("")}
  </tbody></table></div>
  <div class="lista-movil">${lista.map(p => `<button class="item-m" data-ped="${p.codigo}"><span><b>${p.codigo}</b> · ${esc(p.cliente.nombre)}<br><small>${fecha(p.t)}</small></span><span class="der">${Q(p.total)}<br>${chipPed(p)}</span></button>`).join("")}</div>`;
}

const PESTANAS = [
  { id: "todos", n: "Todos", f: () => true },
  { id: "revisar", n: "Por revisar", f: p => p.estado === "revision" },
  { id: "confirmar", n: "Por confirmar", f: porConfirmar },
  { id: "pago", n: "Esperando pago", f: p => p.estado === "recibido" && p.metodo !== "contra" },
  { id: "despachar", n: "Por despachar", f: p => p.estado === "pagado" || p.estado === "preparando" },
  { id: "enviados", n: "Enviados", f: p => p.estado === "enviado" },
  { id: "entregados", n: "Entregados", f: p => p.estado === "entregado" },
  { id: "cerrados", n: "Cancelados", f: p => p.estado === "cancelado" || p.estado === "vencido" }
];
const fPed = { q: "" };
VISTAS.pedidos = (el, arg) => {
  const tab = PESTANAS.find(t => t.id === arg) || PESTANAS[0];
  if (arg && !PESTANAS.find(t => t.id === arg)) { setTimeout(() => abrirPedido(arg), 0); }
  const q = sinAcentos(fPed.q), qd = digitos(fPed.q);
  const lista = CMB.pedidos.filter(tab.f).filter(p => !q || sinAcentos(p.codigo + " " + p.cliente.nombre).includes(q) || (qd.length >= 3 && digitos(p.cliente.tel).includes(qd))).sort((a, b) => b.t - a.t);
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-ped">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-ped" type="search" placeholder="Código, nombre o teléfono" value="${esc(fPed.q)}" autocomplete="off"></div></div>
    </div>
    <div class="chips" role="group" aria-label="Estados">${PESTANAS.map(t => { const n = CMB.pedidos.filter(t.f).length; return `<a class="chip" href="#/pedidos/${t.id}" aria-pressed="${t.id === tab.id}">${t.n} <small>${n}</small></a>`; }).join("")}</div>
    <section class="tarjeta-p" id="tabla-ped">${tablaPedidos(lista)}</section>`;
  const b = $("#b-ped");
  b.oninput = () => { fPed.q = b.value; const pos = b.selectionStart; VISTAS.pedidos(el, arg); const nb = $("#b-ped"); nb.focus(); nb.setSelectionRange(pos, pos); };
  el.onclick = e => { const f = e.target.closest("[data-ped]"); if (f) abrirPedido(f.dataset.ped); };
};

const claveMensaje = p => p.metodo === "contra" && p.estado === "recibido" ? "contra" : p.estado;
function mensajeCliente(p) {
  const k = claveMensaje(p);
  const txt = CMB.mensajes && CMB.mensajes[k] ? CMB.textoMensaje(k, p) : "";
  return txt || `Hola ${p.cliente.nombre.split(" ")[0]}, te escribimos de CUMBRE sobre tu pedido ${p.codigo}.`;
}
function marcarAviso(codigo) {
  const p = CMB.pedido(codigo);
  if (!p) return;
  CMB.actualizarPedido(codigo, { avisos: { ...(p.avisos || {}), [claveMensaje(p)]: Date.now() } }, "Avisó por WhatsApp");
}
document.addEventListener("click", e => { const a = e.target.closest("[data-aviso-ped]"); if (a) marcarAviso(a.dataset.avisoPed); });

function abrirPedido(codigo) {
  const cj = $("#cajon");
  const pintarP = () => {
    const p = CMB.pedido(codigo);
    if (!p) return;
    const ocr = p.comprobante && p.comprobante.ocr;
    const coincide = ocr && ocr.monto != null && Math.abs(ocr.monto - p.total) < 0.01;
    const tienda = p.entrega.zona === "tienda";
    const acc = [];
    if (p.estado === "revision") acc.push(`<button class="btn" data-a="aprobar">${ico("check")} Aprobar pago</button>`, `<button class="btn claro" data-a="rechazar">Rechazar comprobante</button>`);
    const contra = p.metodo === "contra";
    if (p.estado === "recibido" && contra && porConfirmar(p)) acc.push(`<button class="btn" data-a="confirmar">${ico("check")} Confirmar pedido</button>`);
    if (p.estado === "recibido" && !contra) acc.push(`<button class="btn oscuro" data-a="pagado">Marcar como pagado</button>`);
    if (p.estado === "pagado") acc.push(`<button class="btn" data-a="preparar">Empezar a preparar</button>`);
    if (p.estado === "preparando") acc.push(tienda ? `<button class="btn" data-a="entregar">Entregado en tienda</button>` : `<button class="btn" data-a="enviar">Marcar como enviado</button>`);
    if (p.estado === "enviado") acc.push(`<button class="btn" data-a="entregar">${contra ? "Entregado y cobrado" : "Marcar como entregado"}</button>`);
    if (!tienda && ["pagado", "preparando", "enviado"].includes(p.estado)) acc.push(`<button class="btn claro" data-a="etiqueta">${ico("imprimir")} Etiqueta de envío</button>`);
    acc.push(`<a class="btn claro" href="https://wa.me/502${digitos(p.cliente.tel).slice(-8)}?text=${encodeURIComponent(mensajeCliente(p))}" target="_blank" rel="noopener" data-aviso-ped="${p.codigo}">${ico("chat")} WhatsApp</a>`);
    const cancelable = !["entregado", "cancelado", "vencido"].includes(p.estado);
    cj.innerHTML = `
      <div class="cajon-cab"><div><h2 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${p.codigo} ${chipPed(p)}</h2><small style="color:var(--suave)">${fecha(p.t, true)}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>
      <div class="cajon-cuerpo">
        <div class="det-acciones">${acc.join("")}</div>
        ${p.comprobante ? `<section class="seccion-d"><h3>Comprobante</h3>
          <div class="comp">${p.comprobante.img ? `<button data-a="ver-comp" aria-label="Ver comprobante grande"><img src="${p.comprobante.img}" alt="Comprobante de ${p.codigo}"></button>` : `<div class="nada" style="padding:var(--s4)">Sin imagen en la demo</div>`}
            <div style="display:grid;gap:var(--s2)">
              ${ocr ? `<dl class="datos"><dt>Banco</dt><dd>${esc(ocr.banco || "No se leyó")}</dd><dt>Monto leído</dt><dd>${ocr.monto != null ? Q(ocr.monto) : "No se leyó"}</dd><dt>Referencia</dt><dd>${esc(ocr.referencia || "—")}</dd><dt>Fecha</dt><dd>${esc(ocr.fecha || "—")}</dd></dl>` : ""}
              <div class="alerta ${coincide ? "bien" : ocr && ocr.monto != null ? "mal" : ""}">${coincide ? "El monto coincide con el pedido." : ocr && ocr.monto != null ? `El monto no coincide: el pedido es de ${Q(p.total)}.` : "No se pudo leer el monto. Revísalo en la imagen."}</div>
              ${p.comprobante.rechazado != null && p.estado === "recibido" ? `<div class="alerta mal">Rechazado${p.comprobante.rechazado ? ": " + esc(p.comprobante.rechazado) : ""}. Esperando uno nuevo.</div>` : ""}
            </div></div></section>` : ""}
        <section class="seccion-d"><h3>Cliente</h3><dl class="datos"><dt>Nombre</dt><dd>${esc(p.cliente.nombre)}</dd><dt>Teléfono</dt><dd>${esc(p.cliente.tel)}</dd>${p.cliente.correo ? `<dt>Correo</dt><dd>${esc(p.cliente.correo)}</dd>` : ""}</dl></section>
        <section class="seccion-d"><h3>Entrega y pago</h3><dl class="datos"><dt>Pago</dt><dd>${contra ? `Contra entrega · cobrar ${Q(p.total)}` : "Transferencia"}</dd><dt>Forma</dt><dd>${esc(zonaN(p.entrega.zona))}</dd>${tienda ? "" : `<dt>Lugar</dt><dd>${esc(p.entrega.muni)}, ${esc(p.entrega.depto)}</dd><dt>Dirección</dt><dd>${esc(p.entrega.dir)}</dd>${p.entrega.ref ? `<dt>Referencias</dt><dd>${esc(p.entrega.ref)}</dd>` : ""}`}${p.guia ? `<dt>Guía</dt><dd>${esc(p.guia)}</dd>` : ""}${p.entrega.notas ? `<dt>Notas</dt><dd>${esc(p.entrega.notas)}</dd>` : ""}</dl></section>
        <section class="seccion-d"><h3>Productos</h3>
          ${p.items.map(i => { const pr = CMB.producto(i.id); return `<div class="mini-item"><img src="${img(pr, i.color)}" alt=""><span>${esc(i.nombre)}<small>${esc(i.color)}${i.talla !== "Única" ? " · " + esc(i.talla) : ""} · ${i.cant} × ${Q(i.precio)}</small></span><b class="num">${Q(i.precio * i.cant)}</b></div>`; }).join("")}
          <div class="resumen" style="margin-top:var(--s2)">
            <div><span>Subtotal</span><span>${Q(p.subtotal)}</span></div>
            ${p.kit ? `<div class="verde"><span>Kit CUMBRE</span><span>−${Q(p.kit)}</span></div>` : ""}
            ${p.descCupon ? `<div class="verde"><span>Cupón ${esc(p.cupon)}</span><span>−${Q(p.descCupon)}</span></div>` : ""}
            <div><span>Envío</span><span>${p.envio ? Q(p.envio) : "Sin costo"}</span></div>
            ${p.recargo ? `<div><span>Contra entrega</span><span>${Q(p.recargo)}</span></div>` : ""}
            <div class="total"><span>Total</span><span>${Q(p.total)}</span></div>
          </div></section>
        <section class="seccion-d"><h3>Historial</h3><ul class="hist">${[...p.eventos].reverse().map(ev => `<li><time>${fecha(ev.t)}</time><span><b>${nombreEstado(p, ev.e)}</b> · ${esc(ev.quien)}${ev.nota ? ` · ${esc(ev.nota)}` : ""}</span></li>`).join("")}</ul></section>
        ${cancelable ? `<section class="seccion-d"><button class="btn claro chico" data-a="cancelar" style="--tinta:var(--rojo)">Cancelar pedido</button></section>` : ""}
      </div>`;
  };
  cj._repintar = pintarP;
  cj._alCerrar = () => { cj._repintar = null; if (location.hash.startsWith("#/pedidos/" + codigo)) history.replaceState(null, "", "#/pedidos"); };
  pintarP();
  abrir(cj);
  cj.onclick = async e => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const p = CMB.pedido(codigo);
    const quien = NOMBRE_ROL[rol];
    const a = b.dataset.a;
    if (a === "ver-comp") return verImagen(p.comprobante.img);
    if (a === "aprobar") { CMB.cambiarEstado(codigo, "pagado", { quien }); aviso(`Pago de ${codigo} aprobado. Las piezas salieron del inventario.`, { accion: "Avisar al cliente", fn: () => { open(`https://wa.me/502${digitos(p.cliente.tel).slice(-8)}?text=${encodeURIComponent(mensajeCliente(CMB.pedido(codigo)))}`, "_blank"); marcarAviso(codigo); } }); }
    if (a === "pagado") { const r = await preguntar({ titulo: "Marcar como pagado", texto: "Úsalo si el cliente pagó sin subir comprobante (depósito o efectivo en tienda).", campos: [{ id: "nota", label: "Cómo pagó", valor: "Depósito en ventanilla" }], aceptar: "Marcar pagado" }); if (!r) return; CMB.cambiarEstado(codigo, "pagado", { quien, nota: r.nota }); aviso(`${codigo} quedó pagado.`); }
    if (a === "rechazar") { const r = await preguntar({ titulo: "Rechazar comprobante", texto: "El pedido vuelve a «Esperando pago» y el cliente verá el motivo.", campos: [{ id: "nota", label: "Motivo", ph: "El monto no coincide", requerido: true }], aceptar: "Rechazar", peligro: true }); if (!r) return; CMB.cambiarEstado(codigo, "recibido", { quien, nota: r.nota }); aviso(`Comprobante de ${codigo} rechazado.`); }
    if (a === "preparar") { CMB.cambiarEstado(codigo, "preparando", { quien }); aviso(`${codigo} en preparación.`); }
    if (a === "enviar") { const r = await preguntar({ titulo: "Marcar como enviado", campos: [{ id: "guia", label: "Número de guía (opcional)", ph: "CGT-123456" }], aceptar: "Marcar enviado" }); if (!r) return; CMB.cambiarEstado(codigo, "enviado", { quien, guia: r.guia }); aviso(`${codigo} va en camino.`); }
    if (a === "confirmar") { const q = CMB.pedido(codigo); CMB.actualizarPedido(codigo, { despacho: { ...((q && q.despacho) || {}), confirmado: Date.now() }, eventos: [...((q && q.eventos) || []), { e: "recibido", t: Date.now(), quien, nota: "Confirmado con el cliente" }] }, "Confirmó contra entrega"); aviso(`${codigo} confirmado. Ya está en Envíos, listo para empacar.`, { accion: "Ir a Envíos", fn: () => { location.hash = "#/envios"; } }); }
    if (a === "etiqueta") imprimirEtiqueta(p);
    if (a === "entregar") { CMB.cambiarEstado(codigo, "entregado", { quien }); aviso(`${codigo} entregado.`); }
    if (a === "cancelar") {
      const pagado = VENDIDO.includes(p.estado);
      const r = await preguntar({ titulo: `Cancelar ${codigo}`, texto: pagado ? "El pago ya estaba aprobado: recuerda hacer la devolución del dinero." : "Las tallas apartadas vuelven a estar disponibles.", campos: [{ id: "nota", label: "Motivo", requerido: true, ph: "El cliente pidió cancelar" }, ...(pagado ? [{ id: "devolver", label: "Regresar las piezas al inventario", tipo: "check", valor: true }] : [])], aceptar: "Cancelar pedido", peligro: true });
      if (!r) return;
      CMB.cambiarEstado(codigo, "cancelado", { quien, nota: r.nota, devolver: !!r.devolver });
      aviso(`${codigo} cancelado.`);
    }
  };
}

const fProd = { q: "", cat: "" };
VISTAS.productos = (el, arg) => {
  if (arg) setTimeout(() => editarProducto(arg === "nuevo" ? null : arg), 0);
  const q = sinAcentos(fProd.q);
  const lista = CMB.productos.filter(p => (!fProd.cat || p.cat === fProd.cat) && (!q || sinAcentos(p.nombre + " " + p.marca).includes(q)));
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-prod">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-prod" type="search" placeholder="Nombre o marca" value="${esc(fProd.q)}" autocomplete="off"></div></div>
      <button class="btn oscuro" id="nuevo-prod">${ico("mas")} Nuevo producto</button>
    </div>
    <div class="chips">${[{ id: "", nombre: "Todos" }, ...CMB.categorias].map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${fProd.cat === c.id}">${esc(c.nombre)} <small>${CMB.productos.filter(p => !c.id || p.cat === c.id).length}</small></button>`).join("")}</div>
    <section class="tarjeta-p">
      <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Producto</th><th>Categoría</th><th class="der">Precio</th><th class="der">Disponibles</th><th class="der">Apartadas</th><th>En tienda</th><th></th></tr></thead><tbody>
      ${lista.map(p => { const ap = Object.values(p.apartado).reduce((a, b) => a + b, 0); return `<tr><td><div class="prod-celda"><img src="${img(p)}" alt=""><span><b>${esc(p.nombre)}</b><div class="peq">${esc(p.marca)} · ${p.colores.length} colores · ${p.tallas.length} tallas</div></span></div></td><td>${esc(catN(p.cat))}</td><td class="der">${p.precioTalla ? "Desde " : ""}${Q(p.precio)}</td><td class="der">${CMB.totalDisponible(p)}</td><td class="der">${ap}</td><td>${p.activo ? '<span class="estado pagado">Visible</span>' : '<span class="estado entregado">Oculto</span>'}</td><td><button class="lapiz" data-ed="${p.id}" aria-label="Editar ${esc(p.nombre)}">${ico("lapiz")}</button></td></tr>`; }).join("") || `<tr><td colspan="7"><div class="nada">Sin resultados.</div></td></tr>`}
      </tbody></table></div>
      <div class="lista-movil">${lista.map(p => `<button class="item-m" data-ed="${p.id}"><span style="display:flex;gap:10px;align-items:center"><img src="${img(p)}" alt="" style="width:44px;height:44px;border-radius:8px;background:var(--foto)"><span><b>${esc(p.nombre)}</b><br><small>${CMB.totalDisponible(p)} disponibles${p.activo ? "" : " · Oculto"}</small></span></span><span class="der">${Q(p.precio)}</span></button>`).join("")}</div>
    </section>`;
  const b = $("#b-prod");
  b.oninput = () => { fProd.q = b.value; const pos = b.selectionStart; VISTAS.productos(el); const nb = $("#b-prod"); nb.focus(); nb.setSelectionRange(pos, pos); };
  el.onclick = e => {
    const c = e.target.closest("[data-cat]");
    const ed = e.target.closest("[data-ed]");
    if (c) { fProd.cat = c.dataset.cat; VISTAS.productos(el); }
    if (ed) editarProducto(ed.dataset.ed);
    if (e.target.closest("#nuevo-prod")) editarProducto(null);
  };
};

async function achicarFoto(archivo, lado = 800) {
  const url = URL.createObjectURL(archivo);
  const im = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
  const k = Math.min(1, lado / Math.max(im.width, im.height));
  const c = document.createElement("canvas");
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/webp", 0.82);
}

function editarProducto(id) {
  const orig = id ? CMB.producto(id) : null;
  const p = orig ? JSON.parse(JSON.stringify(orig)) : { id: CMB.nuevoId(), nombre: "", cat: CMB.categorias[0].id, marca: "CUMBRE", precio: 0, foto: "", colores: [{ n: "Negro", hex: "#1a1b1e" }], tallas: ["Única"], desc: "", activo: true, nuevo: true, stock: {}, apartado: {}, vendidos: 0 };
  const colores = p.colores.map(c => ({ ...c, orig: orig ? c.n : null }));
  let tallas = [...p.tallas];
  const precioTalla = { ...(p.precioTalla || {}) };
  const cj = $("#cajon");
  const vista = () => {
    const prev = { ...p, colores: colores.length ? colores : [{ n: "x", hex: "#888" }] };
    $("#vista-prod").src = img(prev, prev.colores[0].n, 500);
  };
  const pintarE = () => {
    cj.innerHTML = `
      <div class="cajon-cab"><h2>${orig ? "Editar producto" : "Nuevo producto"}</h2><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>
      <form class="cajon-cuerpo" id="f-prod" novalidate>
        <div class="editor">
          <div style="display:grid;gap:var(--s4)">
            <div class="campo"><label for="e-nombre">Nombre</label><input class="entrada-texto" id="e-nombre" value="${esc(p.nombre)}" required data-enfoque><span class="error"></span></div>
            <div class="rejilla-campos">
              <div class="campo"><label for="e-cat">Categoría</label><select class="selector" id="e-cat">${CMB.categorias.map(c => `<option value="${c.id}" ${c.id === p.cat ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div>
              <div class="campo"><label for="e-marca">Marca</label><input class="entrada-texto" id="e-marca" value="${esc(p.marca)}"></div>
              <div class="campo"><label for="e-precio">Precio (Q)</label><input class="entrada-texto" id="e-precio" inputmode="decimal" value="${p.precio || ""}" required><span class="error"></span></div>
              <div class="campo"><label for="e-antes">Precio anterior <span class="ayuda">(para oferta)</span></label><input class="entrada-texto" id="e-antes" inputmode="decimal" value="${p.antes || ""}"></div>
            </div>
            <div class="campo"><label for="e-desc">Descripción</label><textarea class="entrada-texto" id="e-desc">${esc(p.desc)}</textarea></div>
            <div class="campo"><span>Foto del producto <span class="ayuda">(cuadrada se ve mejor)</span></span>
              <div style="display:flex;gap:var(--s2);flex-wrap:wrap"><label class="btn claro chico" style="cursor:pointer">${ico("subir")} ${p.foto ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/*" class="sr" id="e-foto"></label>${p.foto ? `<button type="button" class="btn claro chico" id="quitar-foto">Quitar la foto</button>` : ""}</div><span class="error"></span></div>
            <div class="campo"><label for="e-url">O el enlace de la foto</label><input class="entrada-texto" id="e-url" inputmode="url" placeholder="https://…" value="${p.foto && !p.foto.startsWith("data:") ? esc(p.foto) : ""}"></div>
            <div class="campo"><span>Colores</span><div class="filas-color" id="filas-color">${colores.map((c, i) => `<div class="fila-color"><input type="color" value="${c.hex}" data-hex="${i}" aria-label="Color ${i + 1}"><input class="entrada-texto" value="${esc(c.n)}" data-nom="${i}" aria-label="Nombre del color ${i + 1}" style="min-height:44px"><button type="button" class="btn claro chico" data-qc="${i}" ${colores.length < 2 ? "disabled" : ""}>Quitar</button></div>`).join("")}</div><button type="button" class="enlace" id="mas-color">+ Agregar color</button></div>
            <div class="campo"><span>Tallas o medidas</span><div class="etiquetas-t" id="tallas-e">${tallas.map((t, i) => `<span class="chip">${esc(t)}<button type="button" data-qt="${i}" aria-label="Quitar ${esc(t)}" ${tallas.length < 2 ? "disabled" : ""}>${ico("x", 'style="width:14px;height:14px"')}</button></span>`).join("")}</div>
              <div class="cupon" style="margin-top:6px"><input class="entrada-texto" id="nueva-talla" placeholder="Ej.: XL, 12 kg" style="min-height:42px" aria-label="Nueva talla"><button type="button" class="btn claro chico" id="mas-talla">Agregar</button></div></div>
            ${tallas.length > 1 ? `<div class="campo"><span>Precio por talla <span class="ayuda">(vacío = precio normal)</span></span><div class="rejilla-campos">${tallas.map(t => `<div class="campo"><label for="pt-${esc(t)}">${esc(t)}</label><input class="entrada-texto" id="pt-${esc(t)}" data-pt="${esc(t)}" inputmode="decimal" value="${precioTalla[t] || ""}"></div>`).join("")}</div></div>` : ""}
            <label class="casilla"><input type="checkbox" id="e-activo" ${p.activo ? "checked" : ""}> Visible en la tienda</label>
            <label class="casilla"><input type="checkbox" id="e-nuevo" ${p.nuevo ? "checked" : ""}> Marcar como «Nuevo»</label>
          </div>
          <div class="editor-vista"><img id="vista-prod" alt="Vista previa"><small style="color:var(--suave);text-align:center">Así se ve en la tienda</small></div>
        </div>
      </form>
      <div class="cajon-pie" style="grid-template-columns:1fr auto;align-items:center"><small style="color:var(--suave)">${orig ? "Las existencias se cambian en Inventario." : "Después de guardar, pon las existencias en Inventario."}</small><button class="btn oscuro" id="guardar-prod">Guardar</button></div>`;
    vista();
  };
  const leerForm = () => {
    p.nombre = $("#e-nombre").value.trim();
    p.cat = $("#e-cat").value;
    p.marca = $("#e-marca").value.trim();
    p.precio = Number(String($("#e-precio").value).replace(",", "."));
    const antes = Number(String($("#e-antes").value).replace(",", "."));
    p.antes = antes > p.precio ? antes : undefined;
    p.desc = $("#e-desc").value.trim();
    const u = $("#e-url").value.trim();
    if (u && /^https:\/\//.test(u)) p.foto = u;
    p.activo = $("#e-activo").checked;
    p.nuevo = $("#e-nuevo").checked;
    $$("[data-hex]").forEach(x => { colores[x.dataset.hex].hex = x.value; });
    $$("[data-nom]").forEach(x => { colores[x.dataset.nom].n = x.value.trim(); });
    $$("[data-pt]").forEach(x => { const v = Number(x.value.replace(",", ".")); if (v > 0) precioTalla[x.dataset.pt] = v; else delete precioTalla[x.dataset.pt]; });
  };
  pintarE();
  cj._repintar = null;
  abrir(cj);
  cj.oninput = e => { if (e.target.matches("[data-hex]")) leerForm(); };
  cj.onchange = async e => {
    if (e.target.id === "e-url") { leerForm(); vista(); }
    if (e.target.id === "e-foto" && e.target.files[0]) { leerForm(); p.foto = await achicarFoto(e.target.files[0]); pintarE(); }
  };
  cj.onclick = e => {
    const qc = e.target.closest("[data-qc]");
    const qt = e.target.closest("[data-qt]");
    if (e.target.closest("#mas-color")) { leerForm(); colores.push({ n: "Nuevo color", hex: "#888888", orig: null }); pintarE(); }
    else if (qc) { leerForm(); colores.splice(Number(qc.dataset.qc), 1); pintarE(); }
    else if (qt) { leerForm(); const [t] = tallas.splice(Number(qt.dataset.qt), 1); delete precioTalla[t]; pintarE(); }
    else if (e.target.closest("#mas-talla")) { leerForm(); const t = $("#nueva-talla").value.trim(); if (t && !tallas.includes(t)) { tallas.push(t); if (tallas.includes("Única") && tallas.length > 1) tallas = tallas.filter(x => x !== "Única"); } pintarE(); }
    else if (e.target.closest("#quitar-foto")) { leerForm(); p.foto = ""; pintarE(); }
    else if (e.target.closest("#guardar-prod")) {
      leerForm();
      let ok = true;
      const marcar = (idc, msg) => { const c = $("#" + idc).closest(".campo"); c.classList.toggle("mal", !!msg); $(".error", c).textContent = msg || ""; if (msg) ok = false; };
      marcar("e-nombre", p.nombre.length < 3 ? "Escribe el nombre." : "");
      marcar("e-precio", !(p.precio > 0) ? "Escribe un precio mayor a cero." : "");
      marcar("e-foto", p.foto ? "" : "Sube una foto o pega el enlace.");
      if (colores.some(c => !c.n) || new Set(colores.map(c => c.n)).size !== colores.length) { aviso("Cada color necesita un nombre distinto.", { tipo: "mal" }); ok = false; }
      if (!ok) return;
      const stock = {}, apartado = {};
      for (const c of colores) for (const t of tallas) {
        const viejo = c.orig ? CMB.llave(c.orig, t) : null;
        const k = CMB.llave(c.n, t);
        stock[k] = viejo && p.stock[viejo] != null ? p.stock[viejo] : 0;
        apartado[k] = viejo && p.apartado[viejo] != null ? p.apartado[viejo] : 0;
      }
      const q = { ...p, colores: colores.map(c => ({ n: c.n, hex: c.hex })), tallas: [...tallas], stock, apartado, precioTalla: Object.keys(precioTalla).length ? { ...precioTalla } : undefined };
      CMB.guardarProducto(q);
      cerrar(cj);
      aviso(`${esc(q.nombre)} guardado.`, orig ? {} : { accion: "Poner existencias", fn: () => { fInv.q = q.nombre; location.hash = "#/inventario"; } });
    }
  };
  cj.onkeydown = e => { if (e.target.id === "nueva-talla" && e.key === "Enter") { e.preventDefault(); $("#mas-talla").click(); } };
}

const fInv = { q: "", bajos: false, cat: "" };
const cambiosInv = {};
VISTAS.inventario = el => {
  const puede = rol === "dueno";
  const q = sinAcentos(fInv.q);
  const bajo = p => p.colores.some(c => p.tallas.some(t => CMB.disponible(p, c.n, t) <= 2));
  const lista = CMB.productos.filter(p => (!fInv.cat || p.cat === fInv.cat) && (!q || sinAcentos(p.nombre + " " + p.marca).includes(q)) && (!fInv.bajos || bajo(p)));
  const movs = CMB.movimientos.slice(0, 40);
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-inv">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-inv" type="search" placeholder="Producto" value="${esc(fInv.q)}" autocomplete="off"></div></div>
      <label class="casilla"><input type="checkbox" id="solo-bajos" ${fInv.bajos ? "checked" : ""}> Solo tallas con 2 o menos</label>
    </div>
    <div class="chips">${[{ id: "", nombre: "Todos" }, ...CMB.categorias].map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${fInv.cat === c.id}">${esc(c.nombre)}</button>`).join("")}</div>
    ${puede ? "" : `<div class="alerta">Con permisos de Ventas puedes ver el inventario, pero no cambiarlo.</div>`}
    <div class="rejilla-inv">${lista.map(p => {
      const cambios = cambiosInv[p.id] || {};
      return `<section class="tarjeta-p" data-inv="${p.id}">
        <div class="inv-cab"><img src="${img(p)}" alt=""><span><b>${esc(p.nombre)}</b><small>${CMB.totalDisponible(p)} disponibles · ${Object.values(p.apartado).reduce((a, b) => a + b, 0)} apartadas</small></span>${puede ? `<button class="btn oscuro chico" data-guardar-inv="${p.id}" ${Object.keys(cambios).length ? "" : "disabled"}>Guardar</button>` : ""}</div>
        <div class="desplaza"><table class="matriz"><thead><tr><th></th>${p.tallas.map(t => `<th>${esc(t)}</th>`).join("")}</tr></thead><tbody>
        ${p.colores.map(c => `<tr><th class="col"><span class="punto" style="--c:${c.hex};width:14px;height:14px;display:inline-block;vertical-align:-2px;border-width:1px"></span> ${esc(c.n)}</th>${p.tallas.map(t => {
          const k = CMB.llave(c.n, t);
          const v = cambios[k] ?? p.stock[k] ?? 0;
          const ap = p.apartado[k] || 0;
          const disp = v - ap;
          return `<td><div class="celda">${puede ? `<input type="number" min="0" inputmode="numeric" value="${v}" data-k="${esc(k)}" class="${disp <= 2 ? "bajo" : ""} ${cambios[k] != null ? "cambio" : ""}" aria-label="${esc(c.n)} ${esc(t)}">` : `<span class="solo">${v}</span>`}<small>${ap ? ap + " apart." : " "}</small></div></td>`;
        }).join("")}</tr>`).join("")}
        </tbody></table></div></section>`;
    }).join("") || `<div class="nada">Sin resultados.</div>`}</div>
    <section class="tarjeta-p"><h2>Movimientos recientes</h2>${movs.length ? `<div class="desplaza"><table class="tabla-p"><thead><tr><th>Fecha</th><th>Producto</th><th>Variante</th><th class="der">Antes</th><th class="der">Ahora</th><th>Motivo</th><th>Quién</th></tr></thead><tbody>${movs.map(m => `<tr><td class="peq">${fecha(m.t)}</td><td>${esc(m.nombre)}</td><td class="peq">${esc(m.k.replace("|", " · "))}</td><td class="der">${m.antes}</td><td class="der"><b>${m.despues}</b></td><td>${esc(m.motivo)}</td><td class="peq">${esc(m.quien)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="nada">Aún no hay ajustes. Cuando cambies existencias, quedan aquí con su motivo.</div>`}</section>`;
  const b = $("#b-inv");
  b.oninput = () => { fInv.q = b.value; const pos = b.selectionStart; VISTAS.inventario(el); const nb = $("#b-inv"); nb.focus(); nb.setSelectionRange(pos, pos); };
  $("#solo-bajos").onchange = e => { fInv.bajos = e.target.checked; VISTAS.inventario(el); };
  el.oninput = e => {
    const inp = e.target.closest("[data-k]");
    if (!inp) return;
    const id = inp.closest("[data-inv]").dataset.inv;
    const p = CMB.producto(id);
    const v = Math.max(0, Math.round(Number(inp.value) || 0));
    cambiosInv[id] = cambiosInv[id] || {};
    if (v === (p.stock[inp.dataset.k] || 0)) delete cambiosInv[id][inp.dataset.k]; else cambiosInv[id][inp.dataset.k] = v;
    inp.classList.toggle("cambio", cambiosInv[id][inp.dataset.k] != null);
    const g = $(`[data-guardar-inv="${id}"]`);
    if (g) g.disabled = !Object.keys(cambiosInv[id]).length;
  };
  el.onclick = async e => {
    const c = e.target.closest("[data-cat]");
    const g = e.target.closest("[data-guardar-inv]");
    if (c) { fInv.cat = c.dataset.cat; VISTAS.inventario(el); }
    if (g) {
      const id = g.dataset.guardarInv;
      const cambios = cambiosInv[id] || {};
      const p = CMB.producto(id);
      for (const [k, v] of Object.entries(cambios)) if (v < (p.apartado[k] || 0)) { aviso(`En ${esc(k.replace("|", " · "))} hay ${p.apartado[k]} apartadas: no puede quedar en menos.`, { tipo: "mal" }); return; }
      const r = await preguntar({ titulo: "Guardar existencias", texto: `${Object.keys(cambios).length} cambios en ${esc(p.nombre)}.`, campos: [{ id: "motivo", label: "Motivo", tipo: "select", opciones: ["Llegó mercadería", "Conteo físico", "Producto dañado", "Muestra o regalo", "Otro"], valor: "Llegó mercadería" }], aceptar: "Guardar" });
      if (!r) return;
      for (const [k, v] of Object.entries(cambios)) CMB.ajustarStock(id, k, v, r.motivo, NOMBRE_ROL[rol]);
      delete cambiosInv[id];
      aviso("Existencias guardadas.");
    }
  };
};

VISTAS.cupones = el => {
  const hoy = new Date().toISOString().slice(0, 10);
  el.innerHTML = `
    <div class="herr"><p style="margin:0;color:var(--suave);max-width:60ch">Los cupones se escriben en la canasta o en el pago. Se aplican después del descuento del kit.</p><button class="btn oscuro" id="nuevo-cupon">${ico("mas")} Nuevo cupón</button></div>
    <section class="tarjeta-p"><div class="desplaza"><table class="tabla-p"><thead><tr><th>Código</th><th>Descuento</th><th class="der">Compra mínima</th><th>Vence</th><th class="der">Usos</th><th>Estado</th><th></th></tr></thead><tbody>
      ${CMB.cupones.map(c => { const vencido = c.vence && c.vence < hoy; const agotado = c.usosMax && c.usos >= c.usosMax; const est = !c.activo ? ["entregado", "Apagado"] : vencido ? ["cancelado", "Vencido"] : agotado ? ["cancelado", "Agotado"] : ["pagado", "Activo"]; return `<tr><td><b>${esc(c.codigo)}</b></td><td>${c.tipo === "pct" ? c.valor + " %" : Q(c.valor)}</td><td class="der">${c.minimo ? Q(c.minimo) : "—"}</td><td class="peq">${c.vence ? new Date(c.vence + "T12:00").toLocaleDateString("es-GT", { day: "numeric", month: "short", year: "numeric" }) : "Sin fecha"}</td><td class="der">${c.usos}${c.usosMax ? " / " + c.usosMax : ""}</td><td><span class="estado ${est[0]}">${est[1]}</span></td><td><button class="lapiz" data-cup="${esc(c.codigo)}" aria-label="Editar ${esc(c.codigo)}">${ico("lapiz")}</button></td></tr>`; }).join("") || `<tr><td colspan="7"><div class="nada">No hay cupones.</div></td></tr>`}
    </tbody></table></div></section>`;
  el.onclick = e => {
    const b = e.target.closest("[data-cup]");
    if (b) editarCupon(b.dataset.cup);
    if (e.target.closest("#nuevo-cupon")) editarCupon(null);
  };
};

function editarCupon(codigo) {
  const c = codigo ? { ...CMB.cupones.find(x => x.codigo === codigo) } : { codigo: "", tipo: "pct", valor: 10, minimo: 0, vence: "", usosMax: 0, usos: 0, activo: true };
  const d = $("#dialogo");
  abrir(d, `<h2>${codigo ? "Editar cupón" : "Nuevo cupón"}</h2>
    <form id="f-cup" class="rejilla-campos" novalidate>
      <div class="campo todo"><label for="cu-cod">Código</label><input class="entrada-texto" id="cu-cod" value="${esc(c.codigo)}" style="text-transform:uppercase" required data-enfoque><span class="error"></span></div>
      <div class="campo"><label for="cu-tipo">Tipo</label><select class="selector" id="cu-tipo"><option value="pct" ${c.tipo === "pct" ? "selected" : ""}>Porcentaje</option><option value="monto" ${c.tipo === "monto" ? "selected" : ""}>Monto fijo (Q)</option></select></div>
      <div class="campo"><label for="cu-val">Valor</label><input class="entrada-texto" id="cu-val" inputmode="decimal" value="${c.valor}"><span class="error"></span></div>
      <div class="campo"><label for="cu-min">Compra mínima (Q)</label><input class="entrada-texto" id="cu-min" inputmode="decimal" value="${c.minimo || ""}"></div>
      <div class="campo"><label for="cu-vence">Vence</label><input class="entrada-texto" id="cu-vence" type="date" value="${c.vence || ""}"></div>
      <div class="campo"><label for="cu-max">Usos máximos <span class="ayuda">(0 = sin límite)</span></label><input class="entrada-texto" id="cu-max" inputmode="numeric" value="${c.usosMax || 0}"></div>
      <label class="casilla" style="align-self:end"><input type="checkbox" id="cu-act" ${c.activo ? "checked" : ""}> Activo</label>
      <div class="todo" style="display:flex;gap:var(--s3);justify-content:space-between;flex-wrap:wrap;margin-top:var(--s2)">
        ${codigo ? `<button type="button" class="btn claro" id="quitar-cup" style="--tinta:var(--rojo)">Quitar cupón</button>` : "<span></span>"}
        <span style="display:flex;gap:var(--s3)"><button type="button" class="btn claro" data-cerrar>Cancelar</button><button type="submit" class="btn oscuro">Guardar</button></span>
      </div>
    </form>`);
  $("#f-cup").onsubmit = e => {
    e.preventDefault();
    const cod = $("#cu-cod").value.trim().toUpperCase().replace(/\s+/g, "");
    const val = Number($("#cu-val").value.replace(",", "."));
    const tipo = $("#cu-tipo").value;
    const err = (id, m) => { const k = $("#" + id).closest(".campo"); k.classList.toggle("mal", !!m); $(".error", k).textContent = m || ""; return !m; };
    const ok = [
      err("cu-cod", cod.length < 3 ? "Mínimo 3 letras." : CMB.cupones.some(x => x.codigo === cod && x.codigo !== codigo) ? "Ese código ya existe." : ""),
      err("cu-val", !(val > 0) ? "Escribe un valor." : tipo === "pct" && val > 90 ? "Máximo 90 %." : "")
    ].every(Boolean);
    if (!ok) return;
    CMB.guardarCupon({ ...c, codigo: cod, tipo, valor: val, minimo: Number($("#cu-min").value.replace(",", ".")) || 0, vence: $("#cu-vence").value, usosMax: Math.max(0, parseInt($("#cu-max").value) || 0), activo: $("#cu-act").checked }, codigo);
    cerrar(d);
    aviso(`Cupón ${esc(cod)} guardado.`);
  };
  const q = $("#quitar-cup");
  if (q) q.onclick = async () => {
    cerrar(d);
    const r = await preguntar({ titulo: `Quitar ${codigo}`, texto: "El cupón deja de funcionar. Los pedidos que ya lo usaron no cambian.", aceptar: "Quitar", peligro: true });
    if (r) { CMB.quitarCupon(codigo); aviso(`Cupón ${esc(codigo)} quitado.`); }
  };
}

const PERIODOS = [{ id: "7", n: "7 días" }, { id: "30", n: "30 días" }, { id: "90", n: "90 días" }, { id: "mes", n: "Este mes" }, { id: "pasado", n: "Mes pasado" }];
let periodo = leer("cumbre.periodo", "30");
function rango() {
  const h = new Date();
  const fin0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime() + 864e5;
  if (periodo === "mes") return [new Date(h.getFullYear(), h.getMonth(), 1).getTime(), fin0];
  if (periodo === "pasado") return [new Date(h.getFullYear(), h.getMonth() - 1, 1).getTime(), new Date(h.getFullYear(), h.getMonth(), 1).getTime()];
  return [fin0 - Number(periodo) * 864e5, fin0];
}
VISTAS.reportes = el => {
  const [a, b] = rango();
  const enRango = CMB.pedidos.filter(p => p.t >= a && p.t < b);
  const vend = enRango.filter(p => VENDIDO.includes(p.estado));
  const total = vend.reduce((s, p) => s + p.total, 0);
  const piezas = vend.reduce((s, p) => s + piezasDe(p), 0);
  const desc = vend.reduce((s, p) => s + (p.kit || 0) + (p.descCupon || 0), 0);
  const envio = vend.reduce((s, p) => s + (p.envio || 0), 0);
  const porCobrar = CMB.pedidos.filter(p => p.estado === "recibido" || p.estado === "revision").reduce((s, p) => s + p.total, 0);
  const nd = Math.min(92, Math.round((b - a) / 864e5));
  const dias = Array.from({ length: nd }, (_, i) => { const d0 = b - (nd - i) * 864e5; return { t: d0, v: vend.filter(p => p.t >= d0 && p.t < d0 + 864e5).reduce((s, p) => s + p.total, 0) }; });
  const porCat = {}, porProd = {}, porTalla = {};
  vend.forEach(p => p.items.forEach(i => {
    const pr = CMB.producto(i.id);
    const cat = pr ? pr.cat : "otros";
    porCat[cat] = (porCat[cat] || 0) + i.precio * i.cant;
    porProd[i.id] = porProd[i.id] || { n: i.nombre, cant: 0, monto: 0 };
    porProd[i.id].cant += i.cant;
    porProd[i.id].monto += i.precio * i.cant;
    if (!["Única", "Ajustable"].includes(i.talla) && !/kg|lb/.test(i.talla)) porTalla[i.talla] = (porTalla[i.talla] || 0) + i.cant;
  }));
  const maxCat = Math.max(1, ...Object.values(porCat));
  const top = Object.entries(porProd).sort((x, y) => y[1].monto - x[1].monto).slice(0, 8);
  const tallas = Object.entries(porTalla).sort((x, y) => y[1] - x[1]);
  const maxT = Math.max(1, ...tallas.map(t => t[1]));
  el.innerHTML = `
    <div class="herr">
      <div class="chips" role="group" aria-label="Periodo">${PERIODOS.map(p => `<button class="chip" data-per="${p.id}" aria-pressed="${p.id === periodo}">${p.n}</button>`).join("")}</div>
      <div class="acciones-salida"><button class="btn salida chico" id="csv">${ico("descargar")} Excel</button><button class="btn salida chico" id="imprimir">${ico("imprimir")} Imprimir</button></div>
    </div>
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Ventas</span><strong>${Q(total)}</strong><small>${dia(a)} – ${dia(b - 1)}</small></div>
      <div class="kpi"><span>Pedidos pagados</span><strong>${vend.length}</strong><small>${enRango.length} pedidos en total</small></div>
      <div class="kpi"><span>Ticket promedio</span><strong>${Q(vend.length ? total / vend.length : 0)}</strong><small>${piezas} piezas vendidas</small></div>
      <div class="kpi"><span>Por cobrar</span><strong>${Q(porCobrar)}</strong><small>Apartados y en revisión</small></div>
    </div></div>
    <section class="tarjeta-p"><h2>Ventas por día</h2>${grafica(dias)}</section>
    <div class="dos">
      <section class="tarjeta-p"><h2>Más vendidos</h2>${top.length ? `<div class="desplaza"><table class="tabla-p"><thead><tr><th>Producto</th><th class="der">Piezas</th><th class="der">Monto</th></tr></thead><tbody>${top.map(([id, x]) => `<tr><td><div class="prod-celda" style="min-width:0"><img src="${img(CMB.producto(id))}" alt=""><b>${esc(x.n)}</b></div></td><td class="der">${x.cant}</td><td class="der"><b>${Q(x.monto)}</b></td></tr>`).join("")}</tbody></table></div>` : `<div class="nada">Sin ventas en este periodo.</div>`}</section>
      <div style="display:grid;gap:var(--s6)">
        <section class="tarjeta-p"><h2>Por categoría</h2><div class="barras-h">${CMB.categorias.map(c => `<div class="barra-h"><div><span>${esc(c.nombre)}</span><b class="num">${Q(porCat[c.id] || 0)}</b></div><i><b style="--v:${((porCat[c.id] || 0) / maxCat).toFixed(3)}"></b></i></div>`).join("")}</div></section>
        <section class="tarjeta-p"><h2>Tallas que más salen</h2>${tallas.length ? `<div class="barras-h">${tallas.map(([t, n]) => `<div class="barra-h"><div><span>${esc(t)}</span><b class="num">${n} piezas</b></div><i><b style="--v:${(n / maxT).toFixed(3)}"></b></i></div>`).join("")}</div>` : `<div class="nada">Sin datos.</div>`}</section>
        <section class="tarjeta-p"><h2>Descuentos y envíos</h2><dl class="datos"><dt>Descuentos dados</dt><dd>${Q(desc)}</dd><dt>Envíos cobrados</dt><dd>${Q(envio)}</dd></dl></section>
      </div>
    </div>`;
  el.onclick = e => {
    const p = e.target.closest("[data-per]");
    if (p) { periodo = p.dataset.per; guardar("cumbre.periodo", periodo); VISTAS.reportes(el); }
    if (e.target.closest("#imprimir")) print();
    if (e.target.closest("#csv")) {
      const cab = ["Código", "Fecha", "Cliente", "Teléfono", "Estado", "Entrega", "Departamento", "Municipio", "Piezas", "Subtotal", "Kit", "Cupón", "Descuento cupón", "Envío", "Total"];
      const fil = enRango.sort((x, y) => x.t - y.t).map(p => [p.codigo, new Date(p.t).toLocaleString("es-GT"), p.cliente.nombre, p.cliente.tel, CMB.estadoCorto(p.estado), zonaN(p.entrega.zona), p.entrega.depto, p.entrega.muni, piezasDe(p), p.subtotal.toFixed(2), (p.kit || 0).toFixed(2), p.cupon || "", (p.descCupon || 0).toFixed(2), (Number(p.envio) || 0).toFixed(2), p.total.toFixed(2)]);
      const csv = "﻿" + [cab, ...fil].map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a2 = document.createElement("a");
      a2.href = url;
      a2.download = `cumbre-ventas-${PERIODOS.find(x => x.id === periodo).n.replace(/\s/g, "-")}.csv`;
      a2.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };
};

const fCli = { q: "", orden: "total" };
function listaClientes() {
  const m = new Map();
  for (const p of CMB.pedidos) {
    const k = digitos(p.cliente.tel).slice(-8);
    if (!k) continue;
    const c = m.get(k) || { k, nombre: p.cliente.nombre, tel: p.cliente.tel, correo: p.cliente.correo, pedidos: [], total: 0, ultima: 0, lugar: "" };
    c.pedidos.push(p);
    if (VENDIDO.includes(p.estado)) c.total += p.total;
    if (p.t > c.ultima) { c.ultima = p.t; c.nombre = p.cliente.nombre; c.lugar = p.entrega.zona === "tienda" ? "Recoge en tienda" : [p.entrega.muni, p.entrega.depto].filter(Boolean).join(", "); if (p.cliente.correo) c.correo = p.cliente.correo; }
    m.set(k, c);
  }
  return [...m.values()];
}
VISTAS.clientes = el => {
  const q = sinAcentos(fCli.q), qd = digitos(fCli.q);
  let l = listaClientes().filter(c => !q || sinAcentos(c.nombre).includes(q) || (qd.length >= 3 && digitos(c.tel).includes(qd)));
  l.sort(fCli.orden === "recientes" ? (a, b) => b.ultima - a.ultima : fCli.orden === "pedidos" ? (a, b) => b.pedidos.length - a.pedidos.length : (a, b) => b.total - a.total);
  const todos = listaClientes();
  const frecuentes = todos.filter(c => c.pedidos.length >= 3).length;
  el.innerHTML = `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Clientes</span><strong>${todos.length}</strong><small>Con al menos un pedido</small></div>
      <div class="kpi"><span>Frecuentes</span><strong>${frecuentes}</strong><small>3 pedidos o más</small></div>
      <div class="kpi"><span>Compra promedio</span><strong>${Q(todos.length ? todos.reduce((a, c) => a + c.total, 0) / todos.length : 0)}</strong><small>Por cliente</small></div>
      <div class="kpi"><span>Volvieron a comprar</span><strong>${todos.length ? Math.round(todos.filter(c => c.pedidos.length > 1).length / todos.length * 100) : 0} %</strong><small>Más de un pedido</small></div>
    </div></div>
    <div class="herr">
      <div class="campo"><label for="b-cli">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-cli" type="search" placeholder="Nombre o teléfono" value="${esc(fCli.q)}" autocomplete="off"></div></div>
      <div class="chips" role="group" aria-label="Ordenar">${[["total", "Más compran"], ["pedidos", "Más pedidos"], ["recientes", "Recientes"]].map(([id, n]) => `<button class="chip" data-ord="${id}" aria-pressed="${fCli.orden === id}">${n}</button>`).join("")}</div>
    </div>
    <section class="tarjeta-p">${l.length ? `<div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Cliente</th><th class="der">Pedidos</th><th class="der">Ha comprado</th><th>Última compra</th><th>Lugar</th><th></th></tr></thead><tbody>
      ${l.map(c => `<tr class="fila-click" data-cli="${c.k}"><td><b>${esc(c.nombre)}</b>${c.pedidos.length >= 3 ? ' <span class="estado preparando">Frecuente</span>' : ""}<div class="peq">${esc(c.tel)}</div></td><td class="der">${c.pedidos.length}</td><td class="der"><b>${Q(c.total)}</b></td><td class="peq">${fecha(c.ultima)}</td><td class="peq">${esc(c.lugar)}</td><td><button class="lapiz" aria-label="Ver ${esc(c.nombre)}">${ico("ojo")}</button></td></tr>`).join("")}
    </tbody></table></div>
    <div class="lista-movil">${l.map(c => `<button class="item-m" data-cli="${c.k}"><span><b>${esc(c.nombre)}</b><br><small>${c.pedidos.length} pedidos · ${esc(c.tel)}</small></span><span class="der">${Q(c.total)}</span></button>`).join("")}</div>` : `<div class="nada">Sin resultados.</div>`}</section>`;
  const b = $("#b-cli");
  b.oninput = () => { fCli.q = b.value; const pos = b.selectionStart; VISTAS.clientes(el); const nb = $("#b-cli"); nb.focus(); nb.setSelectionRange(pos, pos); };
  el.onclick = e => {
    const o = e.target.closest("[data-ord]");
    const c = e.target.closest("[data-cli]");
    if (o) { fCli.orden = o.dataset.ord; VISTAS.clientes(el); }
    if (c) abrirCliente(c.dataset.cli);
  };
};
function abrirCliente(k) {
  const cj = $("#cajon");
  const pintarC = () => {
    const c = listaClientes().find(x => x.k === k);
    if (!c) return;
    const ped = [...c.pedidos].sort((a, b) => b.t - a.t);
    const vend = ped.filter(p => VENDIDO.includes(p.estado));
    const cuenta = {};
    vend.forEach(p => p.items.forEach(i => { cuenta[i.nombre] = (cuenta[i.nombre] || 0) + i.cant; }));
    const favorito = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
    cj.innerHTML = `
      <div class="cajon-cab"><div><h2>${esc(c.nombre)}</h2><small style="color:var(--suave)">${esc(c.tel)}${c.correo ? " · " + esc(c.correo) : ""}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>
      <div class="cajon-cuerpo">
        <div class="det-acciones"><a class="btn claro" href="https://wa.me/502${c.k}" target="_blank" rel="noopener">${ico("chat")} WhatsApp</a></div>
        <section class="seccion-d"><h3>Resumen</h3><dl class="datos"><dt>Pedidos</dt><dd>${c.pedidos.length} (${vend.length} pagados)</dd><dt>Ha comprado</dt><dd>${Q(c.total)}</dd><dt>Ticket promedio</dt><dd>${Q(vend.length ? c.total / vend.length : 0)}</dd><dt>Cliente desde</dt><dd>${fecha(Math.min(...c.pedidos.map(p => p.t)), true)}</dd><dt>Lugar</dt><dd>${esc(c.lugar)}</dd>${favorito ? `<dt>Lo que más compra</dt><dd>${esc(favorito[0])} (${favorito[1]})</dd>` : ""}</dl></section>
        <section class="seccion-d"><h3>Pedidos</h3>${ped.map(p => `<button class="item-c" data-ped="${p.codigo}"><span><b>${p.codigo}</b><small>${fecha(p.t)} · ${piezasDe(p)} piezas</small></span><span class="der"><b>${Q(p.total)}</b>${chipPed(p)}</span></button>`).join("")}</section>
      </div>`;
  };
  cj._repintar = pintarC;
  cj._alCerrar = () => { cj._repintar = null; };
  pintarC();
  abrir(cj);
  cj.onclick = e => { const b = e.target.closest("[data-ped]"); if (b) abrirPedido(b.dataset.ped); };
}

const fRes = { tab: "pendiente" };
VISTAS.resenas = el => {
  const tabs = [["pendiente", "Por revisar"], ["publicada", "Publicadas"], ["oculta", "Ocultas"], ["todas", "Todas"]];
  const l = CMB.resenas.filter(r => fRes.tab === "todas" || r.estado === fRes.tab);
  const nombreR = { pendiente: ["revision", "Por revisar"], publicada: ["pagado", "Publicada"], oculta: ["entregado", "Oculta"] };
  el.innerHTML = `
    <p style="margin:0;color:var(--suave);max-width:62ch">Las reseñas las escriben los clientes desde «Mi pedido» cuando su pedido ya fue entregado. Solo se ven en la tienda las que publiques.</p>
    <div class="chips" role="group" aria-label="Estado">${tabs.map(([id, n]) => `<button class="chip" data-rt="${id}" aria-pressed="${fRes.tab === id}">${n} <small>${id === "todas" ? CMB.resenas.length : CMB.resenas.filter(r => r.estado === id).length}</small></button>`).join("")}</div>
    <div class="lista-resenas">${l.length ? l.map(r => { const pr = CMB.producto(r.pid); return `<article class="tarjeta-p resena-p">
      <img src="${img(pr)}" alt="">
      <div><div class="resena-cab"><b>${esc(pr ? pr.nombre : "Producto")}</b><span class="estado ${nombreR[r.estado][0]}">${nombreR[r.estado][1]}</span></div>
        <span class="estrellas-p" aria-label="${r.estrellas} de 5">${"★".repeat(r.estrellas)}<span>${"★".repeat(5 - r.estrellas)}</span></span>
        <p>${esc(r.texto)}</p><small>${esc(r.nombre)} · ${r.codigo} · ${fecha(r.t)}</small></div>
      <button class="lapiz" data-res="${r.id}" aria-label="Opciones de la reseña">${ico("lapiz")}</button>
    </article>`; }).join("") : `<div class="nada">${fRes.tab === "pendiente" ? "No hay reseñas por revisar." : "Nada por aquí."}</div>`}</div>`;
  el.onclick = async e => {
    const t = e.target.closest("[data-rt]");
    const b = e.target.closest("[data-res]");
    if (t) { fRes.tab = t.dataset.rt; VISTAS.resenas(el); }
    if (b) {
      const r = CMB.resenas.find(x => x.id === b.dataset.res);
      const d = $("#dialogo");
      abrir(d, `<h2>Reseña de ${esc(r.nombre)}</h2><p style="color:var(--suave);margin:0 0 var(--s4)">${esc(r.texto)}</p><div style="display:grid;gap:var(--s2)">
        ${r.estado !== "publicada" ? `<button class="btn" data-op="publicada">${ico("check")} Publicar en la tienda</button>` : ""}
        ${r.estado !== "oculta" ? `<button class="btn claro" data-op="oculta">Ocultar</button>` : ""}
        <button class="btn claro" data-op="quitar" style="--tinta:var(--rojo)">Quitar</button>
        <button class="btn claro" data-cerrar>Cancelar</button></div>`);
      d.onclick = async ev => {
        const op = ev.target.closest("[data-op]");
        if (!op) return;
        d.onclick = null;
        cerrar(d);
        if (op.dataset.op === "quitar") {
          const ok = await preguntar({ titulo: "Quitar la reseña", texto: "Se borra para siempre. Si solo no quieres que se vea, mejor ocúltala.", aceptar: "Quitar", peligro: true });
          if (!ok) return;
        }
        CMB.resenaEstado(r.id, op.dataset.op);
        aviso(op.dataset.op === "publicada" ? "Reseña publicada." : op.dataset.op === "oculta" ? "Reseña oculta." : "Reseña quitada.");
      };
    }
  };
};

VISTAS.ajustes = el => {
  const a = JSON.parse(JSON.stringify(CMB.ajustes));
  const pintarA = () => {
    el.innerHTML = `
      <form id="f-aj" style="display:grid;gap:var(--s6)" novalidate>
        <section class="tarjeta-p"><h2>Contacto</h2><div class="rejilla-aj">
          <div class="campo"><label for="a-wa">WhatsApp de la tienda</label><input class="entrada-texto" id="a-wa" value="${esc(a.whatsapp)}" inputmode="tel"><span class="ayuda" style="font-size:var(--t-xs);color:var(--suave)">Con 502 adelante, sin espacios</span></div>
          <div class="campo"><label for="a-ig">Instagram</label><input class="entrada-texto" id="a-ig" value="${esc(a.instagram)}"></div>
        </div></section>
        <section class="tarjeta-p"><h2>Cuenta para transferencias</h2><div class="rejilla-aj">
          <div class="campo"><label for="a-banco">Banco</label><input class="entrada-texto" id="a-banco" value="${esc(a.banco.banco)}"></div>
          <div class="campo"><label for="a-tipo">Tipo de cuenta</label><select class="selector" id="a-tipo">${["Monetaria", "Ahorro"].map(t => `<option ${t === a.banco.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="campo"><label for="a-num">Número de cuenta</label><input class="entrada-texto" id="a-num" value="${esc(a.banco.numero)}"></div>
          <div class="campo"><label for="a-nom">A nombre de</label><input class="entrada-texto" id="a-nom" value="${esc(a.banco.nombre)}"></div>
        </div></section>
        <section class="tarjeta-p"><h2>Reglas de venta</h2><div class="rejilla-aj">
          <div class="campo"><label for="a-gratis">Envío gratis desde (Q)</label><input class="entrada-texto" id="a-gratis" inputmode="decimal" value="${a.envioGratis}"></div>
          <div class="campo"><label for="a-kitpct">Descuento del kit (%)</label><input class="entrada-texto" id="a-kitpct" inputmode="numeric" value="${a.kitPct}"></div>
          <div class="campo"><label for="a-kitmin">Categorías para el kit</label><input class="entrada-texto" id="a-kitmin" inputmode="numeric" value="${a.kitMin}"></div>
          <div class="campo"><label for="a-horas">Horas de apartado</label><input class="entrada-texto" id="a-horas" inputmode="numeric" value="${a.apartadoHoras}"></div>
          <div class="campo"><label for="a-meta">Meta de ventas del mes (Q)</label><input class="entrada-texto" id="a-meta" inputmode="decimal" value="${a.metaMes || 0}"></div>
        </div></section>
        <section class="tarjeta-p"><h2>Oferta en la portada</h2><div class="rejilla-aj">
          <label class="casilla"><input type="checkbox" id="a-of-act" ${a.oferta && a.oferta.activo ? "checked" : ""}> Mostrar la cuenta regresiva</label>
          <div class="campo"><label for="a-of-txt">Texto</label><input class="entrada-texto" id="a-of-txt" maxlength="60" value="${esc((a.oferta && a.oferta.texto) || "")}"></div>
          <div class="campo"><label for="a-of-fin">Termina</label><input class="entrada-texto" id="a-of-fin" type="datetime-local" value="${esc((a.oferta && a.oferta.hasta) || "")}"></div>
        </div></section>
        <section class="tarjeta-p"><h2>Contra entrega</h2><div class="rejilla-aj">
          <label class="casilla"><input type="checkbox" id="a-contra" ${a.contra && a.contra.activo ? "checked" : ""}> Ofrecer pago contra entrega</label>
          <div class="campo"><label for="a-recargo">Recargo (Q)</label><input class="entrada-texto" id="a-recargo" inputmode="decimal" value="${(a.contra && a.contra.recargo) || 0}"></div>
          <div class="campo"><span>Formas de entrega donde aplica</span>${a.zonas.filter(z => z.id !== "tienda").map(z => `<label class="casilla"><input type="checkbox" data-contra-z="${z.id}" ${a.contra && (a.contra.zonas || []).includes(z.id) ? "checked" : ""}> ${esc(z.nombre)}</label>`).join("")}</div>
        </div></section>
        <section class="tarjeta-p"><h2>Recoger en tienda</h2><div class="rejilla-aj">
          <label class="casilla"><input type="checkbox" id="a-rec-pagar" ${a.contra && (a.contra.zonas || []).includes("tienda") ? "checked" : ""}> Dejar que paguen al recoger (sin recargo)</label>
          <label class="casilla"><input type="checkbox" id="a-rec-tarjeta" ${a.recoger && a.recoger.tarjeta ? "checked" : ""}> Aceptamos tarjeta en la tienda</label>
          <div class="campo"><label for="a-rec-dir">Dirección de la tienda</label><input class="entrada-texto" id="a-rec-dir" maxlength="120" value="${esc((a.recoger && a.recoger.direccion) || "")}"></div>
          <div class="campo"><label for="a-rec-hor">Horario para recoger</label><input class="entrada-texto" id="a-rec-hor" maxlength="80" value="${esc((a.recoger && a.recoger.horario) || "")}"></div>
        </div></section>
        <section class="tarjeta-p"><h2 class="con-acc">Formas de entrega <button type="button" class="btn claro chico" id="mas-zona">${ico("mas")} Agregar</button></h2><div class="zonas-ed">${a.zonas.map((z, i) => `<div class="zona-ed">
          <div class="campo"><label for="z-n-${i}">Nombre</label><input class="entrada-texto" id="z-n-${i}" data-z="${i}" data-c="nombre" value="${esc(z.nombre)}"></div>
          <div class="campo"><label for="z-p-${i}">Precio (Q)</label><input class="entrada-texto" id="z-p-${i}" data-z="${i}" data-c="precio" inputmode="decimal" value="${z.precio}"></div>
          <div class="campo"><label for="z-d-${i}">Tiempo</label><input class="entrada-texto" id="z-d-${i}" data-z="${i}" data-c="dias" value="${esc(z.dias)}"></div>
          <button type="button" class="btn claro chico" data-qz="${i}" ${["capital", "depto", "pais", "tienda"].includes(z.id) ? "disabled title=\"Esta forma la usa la tienda para sugerir la entrega\"" : ""}>Quitar</button>
        </div>`).join("")}</div></section>
        <div style="display:flex;justify-content:flex-end"><button class="btn oscuro" type="submit">Guardar ajustes</button></div>
        <section class="tarjeta-p"><h2>Demo</h2><p style="margin:0 0 var(--s4);color:var(--suave)">Vuelve a los productos, pedidos y cupones de muestra. Se pierde todo lo que hayas cambiado en este navegador.</p><button type="button" class="btn claro" id="restablecer" style="--tinta:var(--rojo)">Restablecer la demo</button></section>
      </form>`;
  };
  const leerZ = () => $$("[data-z]").forEach(x => { const z = a.zonas[x.dataset.z]; z[x.dataset.c] = x.dataset.c === "precio" ? Math.max(0, Number(x.value.replace(",", ".")) || 0) : x.value.trim(); });
  pintarA();
  el.onclick = async e => {
    const qz = e.target.closest("[data-qz]");
    if (e.target.closest("#mas-zona")) { leerZ(); a.zonas.push({ id: "z" + Date.now().toString(36), nombre: "Nueva forma", precio: 0, dias: "" }); pintarA(); }
    if (qz) { leerZ(); a.zonas.splice(Number(qz.dataset.qz), 1); pintarA(); }
    if (e.target.closest("#restablecer")) {
      const r = await preguntar({ titulo: "Restablecer la demo", texto: "Se borran los pedidos, productos y ajustes que hayas cambiado y vuelven los de muestra.", aceptar: "Restablecer", peligro: true });
      if (r) { CMB.restablecer(); aviso("Demo restablecida."); }
    }
  };
  el.onsubmit = e => {
    e.preventDefault();
    leerZ();
    const n = id => Number($("#" + id).value.replace(",", "."));
    a.whatsapp = digitos($("#a-wa").value);
    a.instagram = $("#a-ig").value.trim().replace(/^@/, "");
    a.banco = { banco: $("#a-banco").value.trim(), tipo: $("#a-tipo").value, numero: $("#a-num").value.trim(), nombre: $("#a-nom").value.trim() };
    a.envioGratis = Math.max(0, n("a-gratis") || 0);
    a.kitPct = Math.min(50, Math.max(0, Math.round(n("a-kitpct") || 0)));
    a.kitMin = Math.min(4, Math.max(2, Math.round(n("a-kitmin") || 3)));
    a.apartadoHoras = Math.min(168, Math.max(1, Math.round(n("a-horas") || 48)));
    a.oferta = { activo: $("#a-of-act").checked, texto: $("#a-of-txt").value.trim(), hasta: $("#a-of-fin").value };
    a.metaMes = Math.max(0, n("a-meta") || 0);
    a.contra = { activo: $("#a-contra").checked || $("#a-rec-pagar").checked, recargo: Math.max(0, n("a-recargo") || 0), zonas: [...$$("[data-contra-z]").filter(x => x.checked && $("#a-contra").checked).map(x => x.dataset.contraZ), ...($("#a-rec-pagar").checked ? ["tienda"] : [])] };
    a.recoger = { direccion: $("#a-rec-dir").value.trim(), horario: $("#a-rec-hor").value.trim(), tarjeta: $("#a-rec-tarjeta").checked };
    if (a.whatsapp.length < 11) { aviso("El WhatsApp debe llevar 502 y 8 dígitos.", { tipo: "mal" }); return; }
    CMB.guardarAjustes(a);
    aviso("Ajustes guardados. La tienda ya los usa.");
  };
};

let sonido = null;
function campanita() {
  try {
    sonido = sonido || new (window.AudioContext || window.webkitAudioContext)();
    const o = sonido.createOscillator(), g = sonido.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, sonido.currentTime);
    o.frequency.setValueAtTime(1320, sonido.currentTime + 0.12);
    g.gain.setValueAtTime(0.0001, sonido.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, sonido.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, sonido.currentTime + 0.4);
    o.connect(g).connect(sonido.destination);
    o.start();
    o.stop(sonido.currentTime + 0.42);
  } catch (e) {}
}
async function activarAvisos() {
  campanita();
  if (!("Notification" in window)) { aviso("Este navegador no muestra avisos del sistema. Te avisamos aquí mismo con sonido."); return; }
  const r = await Notification.requestPermission();
  aviso(r === "granted" ? "Listo: te avisamos de cada pedido nuevo." : "Sin permiso del navegador. Te avisamos aquí mismo con sonido.");
}

CMB.on(info => {
  CMB.recargar();
  if (!rol) return;
  if (info.tipo === "resena" && info.codigo) { aviso("Llegó una reseña nueva.", { accion: "Ver", fn: () => { location.hash = "#/resenas"; } }); campanita(); }
  if (info.tipo === "pedido-nuevo" || info.tipo === "comprobante") {
    const p = CMB.pedido(info.codigo);
    const txt = info.tipo === "pedido-nuevo" ? `Pedido nuevo ${info.codigo} · ${p ? Q(p.total) : ""}${p && p.metodo === "contra" ? " · contra entrega" : ""}` : `Comprobante subido en ${info.codigo}`;
    aviso(`<b>${esc(txt)}</b>`, { accion: "Abrir", fn: () => abrirPedido(info.codigo), ms: 8000 });
    campanita();
    if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
      try { const n = new Notification("CUMBRE", { body: txt, tag: info.codigo }); n.onclick = () => { focus(); abrirPedido(info.codigo); }; } catch (e) {}
    }
  }
  const editando = document.activeElement && document.activeElement.closest && document.activeElement.closest("#f-aj, #cajon .cajon-cuerpo form, #vista input[data-k]");
  if (!editando) repintar(); else pintarInsignias();
});

window.PANEL = {
  VISTAS, INSIGNIAS, TAREAS, MENU, PERMISOS, NOMBRE_ROL,
  get rol() { return rol; }, get usuario() { return usuario; },
  $, $$, ico, esc, Q, fecha, dia, img, imprimir, aviso, abrir, cerrar, preguntar, verImagen, repintar, pintar, abrirPedido,
  sinAcentos, digitos, chipEstado, chipPed, nombreEstado, zonaN, catN, piezasDe, porConfirmar, leer, guardar, VENDIDO, campanita
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", armar); else setTimeout(armar, 0);
