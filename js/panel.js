import { miniatura, TIPOS, NOMBRES_TIPO } from "./modelos.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { Q, esc } = APX;
const ico = (n, extra = "") => `<svg class="icono" ${extra}><use href="#i-${n}"/></svg>`;
const VENDIDO = ["pagado", "preparando", "enviado", "entregado"];
const MENU = [
  { id: "hoy", n: "Hoy", i: "hoy" },
  { id: "pedidos", n: "Pedidos", i: "pedidos" },
  { id: "productos", n: "Productos", i: "productos" },
  { id: "inventario", n: "Inventario", i: "inventario" },
  { id: "cupones", n: "Cupones", i: "cupones" },
  { id: "reportes", n: "Reportes", i: "reportes" },
  { id: "ajustes", n: "Ajustes", i: "ajustes" }
];
const PERMISOS = { dueno: MENU.map(m => m.id), ventas: ["hoy", "pedidos", "inventario"] };
const NOMBRE_ROL = { dueno: "Dueño", ventas: "Ventas" };
let rol = sessionStorage.getItem("apex.rol");

const leer = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const guardar = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#e8e5de"/></svg>');
function img(p, color) {
  if (!p) return placeholder;
  if (p.foto) return p.foto;
  return miniatura(p.modelo, APX.hexDe(p, color || (p.colores[0] || {}).n), p.forma) || placeholder;
}
const fecha = (t, larga) => new Date(t).toLocaleString("es-GT", larga ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const dia = t => new Date(t).toLocaleDateString("es-GT", { day: "numeric", month: "short" });
const zonaN = id => (APX.ajustes.zonas.find(z => z.id === id) || { nombre: id }).nombre;
const catN = id => (APX.categorias.find(c => c.id === id) || { nombre: id }).nombre;
const piezasDe = p => p.items.reduce((a, i) => a + i.cant, 0);
const sinAcentos = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const digitos = s => String(s || "").replace(/\D/g, "");
const chipEstado = e => `<span class="estado ${e}">${APX.estadoCorto(e)}</span>`;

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
  let elegido = "dueno";
  $("#app").innerHTML = `<div class="entrar"><div class="entrar-caja">
    <a class="marca" href="index.html" style="color:var(--carbon)"><svg><use href="#i-marca"/></svg><span>APEX <b>SPORTS</b></span></a>
    <div><h1>Panel de la tienda</h1><p style="margin-top:8px">Escoge con qué permisos entrar a la demo.</p></div>
    <div class="roles" role="group" aria-label="Permisos">
      <button class="rol" data-rol="dueno" aria-pressed="true"><b>Dueño</b><small>Todo: ventas, productos, reportes y ajustes</small></button>
      <button class="rol" data-rol="ventas" aria-pressed="false"><b>Ventas</b><small>Pedidos e inventario, sin reportes ni ajustes</small></button>
    </div>
    <button class="btn oscuro ancho-total" id="entrar" data-enfoque>Entrar ${ico("flecha")}</button>
  </div></div>`;
  $(".roles").onclick = e => { const b = e.target.closest("[data-rol]"); if (!b) return; elegido = b.dataset.rol; $$(".rol").forEach(x => x.setAttribute("aria-pressed", String(x === b))); };
  $("#entrar").onclick = () => { rol = elegido; sessionStorage.setItem("apex.rol", rol); if (!location.hash) location.hash = "#/hoy"; armar(); };
}

function contar() {
  const revisar = APX.pedidos.filter(p => p.estado === "revision").length;
  const despachar = APX.pedidos.filter(p => p.estado === "pagado" || p.estado === "preparando").length;
  let bajos = 0;
  for (const p of APX.productos) if (p.activo) for (const c of p.colores) for (const t of p.tallas) if (APX.disponible(p, c.n, t) <= 2) bajos++;
  return { revisar, despachar, bajos };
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
  $("#app").innerHTML = `<div class="armazon">
    <aside class="lateral">
      <a class="marca" href="index.html" target="_blank" rel="noopener"><svg><use href="#i-marca"/></svg><span>APEX <b>SPORTS</b></span></a>
      <nav class="menu" aria-label="Panel">${menu.map(m => `<a href="#/${m.id}" data-m="${m.id}">${ico(m.i)}<span>${m.n}</span><span class="insignia-menu" data-badge="${m.id}" hidden></span></a>`).join("")}</nav>
      <div class="lateral-pie"><span>Demo sin conexión: los datos viven en este navegador.</span></div>
    </aside>
    <div class="contenido">
      <header class="tope">
        <h1 id="titulo">Hoy</h1>
        <div class="tope-acc">
          <button class="btn-icono" id="avisos-btn" aria-label="Activar avisos de pedidos nuevos" title="Avisos de pedidos nuevos">${ico("campana")}</button>
          <a class="btn claro chico solo-escritorio" href="index.html" target="_blank" rel="noopener">${ico("tienda")} Ver tienda</a>
          <span class="rol-chip">${NOMBRE_ROL[rol]}</span>
          <button class="btn-icono" id="salir" aria-label="Salir" title="Salir">${ico("salir")}</button>
        </div>
      </header>
      <main class="vista" id="vista"></main>
    </div>
    <nav class="barra-movil" aria-label="Panel">${movil.map(m => `<a href="#/${m.id}" data-m="${m.id}">${ico(m.i)}<span>${m.n}</span><span class="insignia-menu" data-badge="${m.id}" hidden></span></a>`).join("")}${menu.length > 4 ? `<button id="mas-menu" data-m="mas">${ico("mas-menu")}<span>Más</span></button>` : ""}</nav>
  </div>`;
  $("#salir").onclick = () => { sessionStorage.removeItem("apex.rol"); rol = null; location.hash = ""; entrar(); };
  $("#avisos-btn").onclick = activarAvisos;
  const mas = $("#mas-menu");
  if (mas) mas.onclick = () => abrir($("#dialogo"), `<h2>Más</h2><nav class="menu" style="gap:6px">${menu.slice(4).map(m => `<a href="#/${m.id}" data-cerrar class="btn claro" style="justify-content:flex-start">${ico(m.i)} ${m.n}</a>`).join("")}</nav>`);
  pintar();
}

function pintarInsignias() {
  const c = contar();
  $$("[data-badge]").forEach(b => {
    const v = b.dataset.badge === "pedidos" ? c.revisar : b.dataset.badge === "inventario" ? c.bajos : 0;
    b.hidden = !v;
    b.textContent = v;
    b.classList.toggle("gris", b.dataset.badge === "inventario");
  });
}

const VISTAS = {};
function pintar() {
  if (!rol) return;
  const { vista, arg } = ruta();
  $$("[data-m]").forEach(a => { if (a.dataset.m === vista) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("#titulo").textContent = (MENU.find(m => m.id === vista) || {}).n || "";
  VISTAS[vista]($("#vista"), arg);
  pintarInsignias();
}
addEventListener("hashchange", () => {
  const { vista, arg } = ruta();
  const abriendoPedido = vista === "pedidos" && APX.pedido(arg);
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
  const vend = APX.pedidos.filter(p => VENDIDO.includes(p.estado));
  const sum = a => a.reduce((s, p) => s + p.total, 0);
  const vHoy = vend.filter(p => p.t >= hoy0);
  const vMes = vend.filter(p => p.t >= mes0);
  const c = contar();
  const toca = [];
  APX.pedidos.filter(p => p.estado === "revision").sort((a, b) => a.t - b.t).forEach(p => toca.push({ i: "subir", t: `Revisar el pago de ${p.codigo}`, s: `${esc(p.cliente.nombre)} · ${Q(p.total)}`, b: "Revisar", fn: `p:${p.codigo}` }));
  APX.pedidos.filter(p => p.estado === "pagado").forEach(p => toca.push({ i: "productos", t: `Preparar ${p.codigo}`, s: `${piezasDe(p)} piezas · ${esc(zonaN(p.entrega.zona))}`, b: "Abrir", fn: `p:${p.codigo}` }));
  APX.pedidos.filter(p => p.estado === "preparando").forEach(p => toca.push({ i: "flecha", t: `Despachar ${p.codigo}`, s: `${esc(p.entrega.muni || zonaN(p.entrega.zona))}`, b: "Abrir", fn: `p:${p.codigo}` }));
  APX.pedidos.filter(p => p.estado === "recibido" && Date.now() - p.t > 12 * 36e5).forEach(p => toca.push({ i: "chat", t: `Recordar el pago de ${p.codigo}`, s: `Apartado desde ${fecha(p.t)}`, b: "Abrir", fn: `p:${p.codigo}` }));
  if (c.bajos && PERMISOS[rol].includes("inventario")) toca.push({ i: "inventario", t: `${c.bajos} tallas con 2 o menos`, s: "Revisa qué conviene pedir", b: "Ver", fn: "v:inventario" });
  const ult = [...APX.pedidos].sort((a, b) => b.t - a.t).slice(0, 6);
  const dias = Array.from({ length: 14 }, (_, i) => { const d0 = hoy0 - (13 - i) * 864e5; return { t: d0, v: sum(vend.filter(p => p.t >= d0 && p.t < d0 + 864e5)) }; });
  el.innerHTML = `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Ventas de hoy</span><strong>${Q(sum(vHoy))}</strong><small>${vHoy.length} pedidos</small></div>
      <div class="kpi"><span>Ventas del mes</span><strong>${Q(sum(vMes))}</strong><small>${vMes.length} pedidos</small></div>
      <a class="kpi ${c.revisar ? "naranja" : ""}" href="#/pedidos/revisar"><span>Pagos por revisar</span><strong>${c.revisar}</strong><small>Comprobantes subidos</small></a>
      <a class="kpi" href="#/pedidos/despachar"><span>Por despachar</span><strong>${c.despachar}</strong><small>Pagados o en preparación</small></a>
    </div></div>
    <div class="dos">
      <section class="tarjeta-p"><h2>Lo que toca</h2>${toca.length ? `<ul class="toca">${toca.slice(0, 5).map(x => `<li><span class="ic">${ico(x.i)}</span><span><b>${x.t}</b><small>${x.s}</small></span><button class="btn oscuro chico" data-ir="${x.fn}">${x.b}</button></li>`).join("")}</ul>${toca.length > 5 ? `<p class="peq" style="color:var(--suave);margin:var(--s3) 0 0">Y ${toca.length - 5} más en Pedidos.</p>` : ""}` : `<div class="nada">Todo al día.</div>`}</section>
      <section class="tarjeta-p"><h2>Últimos 14 días</h2>${grafica(dias)}</section>
    </div>
    <section class="tarjeta-p"><h2 class="con-acc">Últimos pedidos <a class="btn claro chico" href="#/pedidos">Ver todos</a></h2>${tablaPedidos(ult)}</section>`;
  el.onclick = e => {
    const b = e.target.closest("[data-ir]");
    const f = e.target.closest("[data-ped]");
    if (b) { const [k, v] = b.dataset.ir.split(":"); if (k === "p") abrirPedido(v); else location.hash = "#/" + v; }
    else if (f) abrirPedido(f.dataset.ped);
  };
};

function grafica(dias) {
  const W = 640, H = 220, pad = 28;
  const max = Math.max(1, ...dias.map(d => d.v));
  const bw = (W - pad) / dias.length;
  return `<svg class="grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas por día">
    ${[0.5, 1].map(k => `<line x1="${pad}" x2="${W}" y1="${H - 24 - (H - 40) * k}" y2="${H - 24 - (H - 40) * k}" stroke="#ebe8e1"/><text x="0" y="${H - 20 - (H - 40) * k}">${Math.round(max * k / 100) * 100 >= 1000 ? (Math.round(max * k / 100) / 10).toFixed(1) + "k" : Math.round(max * k)}</text>`).join("")}
    ${dias.map((d, i) => { const h = (H - 40) * d.v / max; const x = pad + i * bw + bw * 0.18; return `<rect x="${x.toFixed(1)}" y="${(H - 24 - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(h, d.v ? 2 : 0).toFixed(1)}" rx="4" fill="${i === dias.length - 1 ? "#ff5b1a" : "#1a1b1e"}"><title>${dia(d.t)}: ${Q(d.v)}</title></rect>${dias.length <= 16 || i % Math.ceil(dias.length / 12) === 0 ? `<text x="${(x + bw * 0.32).toFixed(1)}" y="${H - 6}" text-anchor="middle">${new Date(d.t).getDate()}</text>` : ""}`; }).join("")}
  </svg>`;
}

function tablaPedidos(lista) {
  if (!lista.length) return `<div class="nada">No hay pedidos con ese filtro.</div>`;
  return `<div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th class="der">Total</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(p => `<tr class="fila-click" data-ped="${p.codigo}"><td><b>${p.codigo}</b></td><td class="peq">${fecha(p.t)}</td><td>${esc(p.cliente.nombre)}<div class="peq">${esc(p.cliente.tel)}</div></td><td class="peq">${esc(p.entrega.zona === "tienda" ? "En tienda" : (p.entrega.muni || "") + (p.entrega.depto ? ", " + p.entrega.depto : ""))}</td><td class="der"><b>${Q(p.total)}</b><div class="peq">${piezasDe(p)} piezas</div></td><td>${chipEstado(p.estado)}</td><td><button class="lapiz" aria-label="Ver ${p.codigo}">${ico("ojo")}</button></td></tr>`).join("")}
  </tbody></table></div>
  <div class="lista-movil">${lista.map(p => `<button class="item-m" data-ped="${p.codigo}"><span><b>${p.codigo}</b> · ${esc(p.cliente.nombre)}<br><small>${fecha(p.t)}</small></span><span class="der">${Q(p.total)}<br>${chipEstado(p.estado)}</span></button>`).join("")}</div>`;
}

const PESTANAS = [
  { id: "todos", n: "Todos", f: () => true },
  { id: "revisar", n: "Por revisar", f: p => p.estado === "revision" },
  { id: "pago", n: "Esperando pago", f: p => p.estado === "recibido" },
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
  const lista = APX.pedidos.filter(tab.f).filter(p => !q || sinAcentos(p.codigo + " " + p.cliente.nombre).includes(q) || (qd.length >= 3 && digitos(p.cliente.tel).includes(qd))).sort((a, b) => b.t - a.t);
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-ped">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-ped" type="search" placeholder="Código, nombre o teléfono" value="${esc(fPed.q)}" autocomplete="off"></div></div>
    </div>
    <div class="chips" role="group" aria-label="Estados">${PESTANAS.map(t => { const n = APX.pedidos.filter(t.f).length; return `<a class="chip" href="#/pedidos/${t.id}" aria-pressed="${t.id === tab.id}">${t.n} <small>${n}</small></a>`; }).join("")}</div>
    <section class="tarjeta-p" id="tabla-ped">${tablaPedidos(lista)}</section>`;
  const b = $("#b-ped");
  b.oninput = () => { fPed.q = b.value; const pos = b.selectionStart; VISTAS.pedidos(el, arg); const nb = $("#b-ped"); nb.focus(); nb.setSelectionRange(pos, pos); };
  el.onclick = e => { const f = e.target.closest("[data-ped]"); if (f) abrirPedido(f.dataset.ped); };
};

function mensajeCliente(p) {
  const n = p.cliente.nombre.split(" ")[0];
  const m = {
    recibido: `Hola ${n}, te escribimos de APEX SPORTS. Tu pedido ${p.codigo} sigue apartado. El total es ${Q(p.total)} a la cuenta ${APX.ajustes.banco.banco} ${APX.ajustes.banco.numero}. Cuando transfieras, sube el comprobante en «Mi pedido».`,
    revision: `Hola ${n}, recibimos tu comprobante del pedido ${p.codigo}. Lo estamos revisando.`,
    pagado: `Hola ${n}, tu pago del pedido ${p.codigo} quedó aprobado. Ya lo estamos preparando.`,
    preparando: `Hola ${n}, estamos preparando tu pedido ${p.codigo}.`,
    enviado: `Hola ${n}, tu pedido ${p.codigo} va en camino.${p.guia ? " Guía: " + p.guia + "." : ""}`,
    entregado: `Hola ${n}, gracias por tu compra en APEX SPORTS. ¿Todo bien con tu pedido ${p.codigo}?`,
    cancelado: `Hola ${n}, tu pedido ${p.codigo} quedó cancelado.`,
    vencido: `Hola ${n}, el apartado de tu pedido ${p.codigo} venció. Si aún lo quieres, con gusto lo volvemos a apartar.`
  };
  return m[p.estado] || `Hola ${n}, te escribimos de APEX SPORTS sobre tu pedido ${p.codigo}.`;
}

function abrirPedido(codigo) {
  const cj = $("#cajon");
  const pintarP = () => {
    const p = APX.pedido(codigo);
    if (!p) return;
    const ocr = p.comprobante && p.comprobante.ocr;
    const coincide = ocr && ocr.monto != null && Math.abs(ocr.monto - p.total) < 0.01;
    const tienda = p.entrega.zona === "tienda";
    const acc = [];
    if (p.estado === "revision") acc.push(`<button class="btn" data-a="aprobar">${ico("check")} Aprobar pago</button>`, `<button class="btn claro" data-a="rechazar">Rechazar comprobante</button>`);
    if (p.estado === "recibido") acc.push(`<button class="btn oscuro" data-a="pagado">Marcar como pagado</button>`);
    if (p.estado === "pagado") acc.push(`<button class="btn" data-a="preparar">Empezar a preparar</button>`);
    if (p.estado === "preparando") acc.push(tienda ? `<button class="btn" data-a="entregar">Entregado en tienda</button>` : `<button class="btn" data-a="enviar">Marcar como enviado</button>`);
    if (p.estado === "enviado") acc.push(`<button class="btn" data-a="entregar">Marcar como entregado</button>`);
    acc.push(`<a class="btn claro" href="https://wa.me/502${digitos(p.cliente.tel).slice(-8)}?text=${encodeURIComponent(mensajeCliente(p))}" target="_blank" rel="noopener">${ico("chat")} WhatsApp</a>`);
    const cancelable = !["entregado", "cancelado", "vencido"].includes(p.estado);
    cj.innerHTML = `
      <div class="cajon-cab"><div><h2 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${p.codigo} ${chipEstado(p.estado)}</h2><small style="color:var(--suave)">${fecha(p.t, true)}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>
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
        <section class="seccion-d"><h3>Entrega</h3><dl class="datos"><dt>Forma</dt><dd>${esc(zonaN(p.entrega.zona))}</dd>${tienda ? "" : `<dt>Lugar</dt><dd>${esc(p.entrega.muni)}, ${esc(p.entrega.depto)}</dd><dt>Dirección</dt><dd>${esc(p.entrega.dir)}</dd>${p.entrega.ref ? `<dt>Referencias</dt><dd>${esc(p.entrega.ref)}</dd>` : ""}`}${p.guia ? `<dt>Guía</dt><dd>${esc(p.guia)}</dd>` : ""}${p.entrega.notas ? `<dt>Notas</dt><dd>${esc(p.entrega.notas)}</dd>` : ""}</dl></section>
        <section class="seccion-d"><h3>Productos</h3>
          ${p.items.map(i => { const pr = APX.producto(i.id); return `<div class="mini-item"><img src="${img(pr, i.color)}" alt=""><span>${esc(i.nombre)}<small>${esc(i.color)}${i.talla !== "Única" ? " · " + esc(i.talla) : ""} · ${i.cant} × ${Q(i.precio)}</small></span><b class="num">${Q(i.precio * i.cant)}</b></div>`; }).join("")}
          <div class="resumen" style="margin-top:var(--s2)">
            <div><span>Subtotal</span><span>${Q(p.subtotal)}</span></div>
            ${p.kit ? `<div class="verde"><span>Kit APEX</span><span>−${Q(p.kit)}</span></div>` : ""}
            ${p.descCupon ? `<div class="verde"><span>Cupón ${esc(p.cupon)}</span><span>−${Q(p.descCupon)}</span></div>` : ""}
            <div><span>Envío</span><span>${p.envio ? Q(p.envio) : "Sin costo"}</span></div>
            <div class="total"><span>Total</span><span>${Q(p.total)}</span></div>
          </div></section>
        <section class="seccion-d"><h3>Historial</h3><ul class="hist">${[...p.eventos].reverse().map(ev => `<li><time>${fecha(ev.t)}</time><span><b>${APX.estadoN(ev.e)}</b> · ${esc(ev.quien)}${ev.nota ? ` · ${esc(ev.nota)}` : ""}</span></li>`).join("")}</ul></section>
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
    const p = APX.pedido(codigo);
    const quien = NOMBRE_ROL[rol];
    const a = b.dataset.a;
    if (a === "ver-comp") return verImagen(p.comprobante.img);
    if (a === "aprobar") { APX.cambiarEstado(codigo, "pagado", { quien }); aviso(`Pago de ${codigo} aprobado. Las piezas salieron del inventario.`, { accion: "Avisar al cliente", fn: () => open(`https://wa.me/502${digitos(p.cliente.tel).slice(-8)}?text=${encodeURIComponent(mensajeCliente(APX.pedido(codigo)))}`, "_blank") }); }
    if (a === "pagado") { const r = await preguntar({ titulo: "Marcar como pagado", texto: "Úsalo si el cliente pagó sin subir comprobante (depósito o efectivo en tienda).", campos: [{ id: "nota", label: "Cómo pagó", valor: "Depósito en ventanilla" }], aceptar: "Marcar pagado" }); if (!r) return; APX.cambiarEstado(codigo, "pagado", { quien, nota: r.nota }); aviso(`${codigo} quedó pagado.`); }
    if (a === "rechazar") { const r = await preguntar({ titulo: "Rechazar comprobante", texto: "El pedido vuelve a «Esperando pago» y el cliente verá el motivo.", campos: [{ id: "nota", label: "Motivo", ph: "El monto no coincide", requerido: true }], aceptar: "Rechazar", peligro: true }); if (!r) return; APX.cambiarEstado(codigo, "recibido", { quien, nota: r.nota }); aviso(`Comprobante de ${codigo} rechazado.`); }
    if (a === "preparar") { APX.cambiarEstado(codigo, "preparando", { quien }); aviso(`${codigo} en preparación.`); }
    if (a === "enviar") { const r = await preguntar({ titulo: "Marcar como enviado", campos: [{ id: "guia", label: "Número de guía (opcional)", ph: "CGT-123456" }], aceptar: "Marcar enviado" }); if (!r) return; APX.cambiarEstado(codigo, "enviado", { quien, guia: r.guia }); aviso(`${codigo} va en camino.`); }
    if (a === "entregar") { APX.cambiarEstado(codigo, "entregado", { quien }); aviso(`${codigo} entregado.`); }
    if (a === "cancelar") {
      const pagado = VENDIDO.includes(p.estado);
      const r = await preguntar({ titulo: `Cancelar ${codigo}`, texto: pagado ? "El pago ya estaba aprobado: recuerda hacer la devolución del dinero." : "Las tallas apartadas vuelven a estar disponibles.", campos: [{ id: "nota", label: "Motivo", requerido: true, ph: "El cliente pidió cancelar" }, ...(pagado ? [{ id: "devolver", label: "Regresar las piezas al inventario", tipo: "check", valor: true }] : [])], aceptar: "Cancelar pedido", peligro: true });
      if (!r) return;
      APX.cambiarEstado(codigo, "cancelado", { quien, nota: r.nota, devolver: !!r.devolver });
      aviso(`${codigo} cancelado.`);
    }
  };
}

const fProd = { q: "", cat: "" };
VISTAS.productos = (el, arg) => {
  if (arg) setTimeout(() => editarProducto(arg === "nuevo" ? null : arg), 0);
  const q = sinAcentos(fProd.q);
  const lista = APX.productos.filter(p => (!fProd.cat || p.cat === fProd.cat) && (!q || sinAcentos(p.nombre + " " + p.marca).includes(q)));
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-prod">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-prod" type="search" placeholder="Nombre o marca" value="${esc(fProd.q)}" autocomplete="off"></div></div>
      <button class="btn oscuro" id="nuevo-prod">${ico("mas")} Nuevo producto</button>
    </div>
    <div class="chips">${[{ id: "", nombre: "Todos" }, ...APX.categorias].map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${fProd.cat === c.id}">${esc(c.nombre)} <small>${APX.productos.filter(p => !c.id || p.cat === c.id).length}</small></button>`).join("")}</div>
    <section class="tarjeta-p">
      <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Producto</th><th>Categoría</th><th class="der">Precio</th><th class="der">Disponibles</th><th class="der">Apartadas</th><th>En tienda</th><th></th></tr></thead><tbody>
      ${lista.map(p => { const ap = Object.values(p.apartado).reduce((a, b) => a + b, 0); return `<tr><td><div class="prod-celda"><img src="${img(p)}" alt=""><span><b>${esc(p.nombre)}</b><div class="peq">${esc(p.marca)} · ${p.colores.length} colores · ${p.tallas.length} tallas</div></span></div></td><td>${esc(catN(p.cat))}</td><td class="der">${p.precioTalla ? "Desde " : ""}${Q(p.precio)}</td><td class="der">${APX.totalDisponible(p)}</td><td class="der">${ap}</td><td>${p.activo ? '<span class="estado pagado">Visible</span>' : '<span class="estado entregado">Oculto</span>'}</td><td><button class="lapiz" data-ed="${p.id}" aria-label="Editar ${esc(p.nombre)}">${ico("lapiz")}</button></td></tr>`; }).join("") || `<tr><td colspan="7"><div class="nada">Sin resultados.</div></td></tr>`}
      </tbody></table></div>
      <div class="lista-movil">${lista.map(p => `<button class="item-m" data-ed="${p.id}"><span style="display:flex;gap:10px;align-items:center"><img src="${img(p)}" alt="" style="width:44px;height:44px;border-radius:8px;background:var(--foto)"><span><b>${esc(p.nombre)}</b><br><small>${APX.totalDisponible(p)} disponibles${p.activo ? "" : " · Oculto"}</small></span></span><span class="der">${Q(p.precio)}</span></button>`).join("")}</div>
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
  const orig = id ? APX.producto(id) : null;
  const p = orig ? JSON.parse(JSON.stringify(orig)) : { id: APX.nuevoId(), nombre: "", cat: APX.categorias[0].id, marca: "APEX", precio: 0, modelo: "botella", colores: [{ n: "Negro", hex: "#1a1b1e" }], tallas: ["Única"], desc: "", activo: true, nuevo: true, stock: {}, apartado: {}, vendidos: 0 };
  const colores = p.colores.map(c => ({ ...c, orig: orig ? c.n : null }));
  let tallas = [...p.tallas];
  const precioTalla = { ...(p.precioTalla || {}) };
  const cj = $("#cajon");
  const vista = () => {
    const prev = { ...p, colores: colores.length ? colores : [{ n: "x", hex: "#888" }] };
    $("#vista-prod").src = img(prev, prev.colores[0].n);
  };
  const pintarE = () => {
    cj.innerHTML = `
      <div class="cajon-cab"><h2>${orig ? "Editar producto" : "Nuevo producto"}</h2><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>
      <form class="cajon-cuerpo" id="f-prod" novalidate>
        <div class="editor">
          <div style="display:grid;gap:var(--s4)">
            <div class="campo"><label for="e-nombre">Nombre</label><input class="entrada-texto" id="e-nombre" value="${esc(p.nombre)}" required data-enfoque><span class="error"></span></div>
            <div class="rejilla-campos">
              <div class="campo"><label for="e-cat">Categoría</label><select class="selector" id="e-cat">${APX.categorias.map(c => `<option value="${c.id}" ${c.id === p.cat ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div>
              <div class="campo"><label for="e-marca">Marca</label><input class="entrada-texto" id="e-marca" value="${esc(p.marca)}"></div>
              <div class="campo"><label for="e-precio">Precio (Q)</label><input class="entrada-texto" id="e-precio" inputmode="decimal" value="${p.precio || ""}" required><span class="error"></span></div>
              <div class="campo"><label for="e-antes">Precio anterior <span class="ayuda">(para oferta)</span></label><input class="entrada-texto" id="e-antes" inputmode="decimal" value="${p.antes || ""}"></div>
            </div>
            <div class="campo"><label for="e-desc">Descripción</label><textarea class="entrada-texto" id="e-desc">${esc(p.desc)}</textarea></div>
            <div class="rejilla-campos">
              <div class="campo"><label for="e-modelo">Figura 3D</label><select class="selector" id="e-modelo">${TIPOS.map(t => `<option value="${t}" ${t === p.modelo ? "selected" : ""}>${NOMBRES_TIPO[t]}</option>`).join("")}</select></div>
              <div class="campo" ${p.modelo === "calceta" ? "" : "hidden"} id="c-forma"><label for="e-forma">Largo</label><select class="selector" id="e-forma">${["tobillera", "media", "larga"].map(f => `<option ${f === (p.forma || "media") ? "selected" : ""}>${f}</option>`).join("")}</select></div>
            </div>
            <div class="campo"><span>Foto propia <span class="ayuda">(si la subes, reemplaza la figura 3D)</span></span>
              <div style="display:flex;gap:var(--s2);flex-wrap:wrap"><label class="btn claro chico" style="cursor:pointer">${ico("subir")} ${p.foto ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/*" class="sr" id="e-foto"></label>${p.foto ? `<button type="button" class="btn claro chico" id="quitar-foto">Quitar la foto</button>` : ""}</div></div>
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
    p.modelo = $("#e-modelo").value;
    p.forma = p.modelo === "calceta" ? $("#e-forma").value : undefined;
    p.activo = $("#e-activo").checked;
    p.nuevo = $("#e-nuevo").checked;
    $$("[data-hex]").forEach(x => { colores[x.dataset.hex].hex = x.value; });
    $$("[data-nom]").forEach(x => { colores[x.dataset.nom].n = x.value.trim(); });
    $$("[data-pt]").forEach(x => { const v = Number(x.value.replace(",", ".")); if (v > 0) precioTalla[x.dataset.pt] = v; else delete precioTalla[x.dataset.pt]; });
  };
  pintarE();
  cj._repintar = null;
  abrir(cj);
  cj.oninput = e => { if (e.target.matches("[data-hex], #e-modelo, #e-forma")) { leerForm(); vista(); } };
  cj.onchange = async e => {
    if (e.target.id === "e-modelo") { leerForm(); pintarE(); }
    if (e.target.id === "e-foto" && e.target.files[0]) { leerForm(); p.foto = await achicarFoto(e.target.files[0]); pintarE(); }
  };
  cj.onclick = e => {
    const qc = e.target.closest("[data-qc]");
    const qt = e.target.closest("[data-qt]");
    if (e.target.closest("#mas-color")) { leerForm(); colores.push({ n: "Nuevo color", hex: "#888888", orig: null }); pintarE(); }
    else if (qc) { leerForm(); colores.splice(Number(qc.dataset.qc), 1); pintarE(); }
    else if (qt) { leerForm(); const [t] = tallas.splice(Number(qt.dataset.qt), 1); delete precioTalla[t]; pintarE(); }
    else if (e.target.closest("#mas-talla")) { leerForm(); const t = $("#nueva-talla").value.trim(); if (t && !tallas.includes(t)) { tallas.push(t); if (tallas.includes("Única") && tallas.length > 1) tallas = tallas.filter(x => x !== "Única"); } pintarE(); }
    else if (e.target.closest("#quitar-foto")) { leerForm(); delete p.foto; pintarE(); }
    else if (e.target.closest("#guardar-prod")) {
      leerForm();
      let ok = true;
      const marcar = (idc, msg) => { const c = $("#" + idc).closest(".campo"); c.classList.toggle("mal", !!msg); $(".error", c).textContent = msg || ""; if (msg) ok = false; };
      marcar("e-nombre", p.nombre.length < 3 ? "Escribe el nombre." : "");
      marcar("e-precio", !(p.precio > 0) ? "Escribe un precio mayor a cero." : "");
      if (colores.some(c => !c.n) || new Set(colores.map(c => c.n)).size !== colores.length) { aviso("Cada color necesita un nombre distinto.", { tipo: "mal" }); ok = false; }
      if (!ok) return;
      const stock = {}, apartado = {};
      for (const c of colores) for (const t of tallas) {
        const viejo = c.orig ? APX.llave(c.orig, t) : null;
        const k = APX.llave(c.n, t);
        stock[k] = viejo && p.stock[viejo] != null ? p.stock[viejo] : 0;
        apartado[k] = viejo && p.apartado[viejo] != null ? p.apartado[viejo] : 0;
      }
      const q = { ...p, colores: colores.map(c => ({ n: c.n, hex: c.hex })), tallas: [...tallas], stock, apartado, precioTalla: Object.keys(precioTalla).length ? { ...precioTalla } : undefined };
      APX.guardarProducto(q);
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
  const bajo = p => p.colores.some(c => p.tallas.some(t => APX.disponible(p, c.n, t) <= 2));
  const lista = APX.productos.filter(p => (!fInv.cat || p.cat === fInv.cat) && (!q || sinAcentos(p.nombre + " " + p.marca).includes(q)) && (!fInv.bajos || bajo(p)));
  const movs = APX.movimientos.slice(0, 40);
  el.innerHTML = `
    <div class="herr">
      <div class="campo"><label for="b-inv">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-inv" type="search" placeholder="Producto" value="${esc(fInv.q)}" autocomplete="off"></div></div>
      <label class="casilla"><input type="checkbox" id="solo-bajos" ${fInv.bajos ? "checked" : ""}> Solo tallas con 2 o menos</label>
    </div>
    <div class="chips">${[{ id: "", nombre: "Todos" }, ...APX.categorias].map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${fInv.cat === c.id}">${esc(c.nombre)}</button>`).join("")}</div>
    ${puede ? "" : `<div class="alerta">Con permisos de Ventas puedes ver el inventario, pero no cambiarlo.</div>`}
    <div class="rejilla-inv">${lista.map(p => {
      const cambios = cambiosInv[p.id] || {};
      return `<section class="tarjeta-p" data-inv="${p.id}">
        <div class="inv-cab"><img src="${img(p)}" alt=""><span><b>${esc(p.nombre)}</b><small>${APX.totalDisponible(p)} disponibles · ${Object.values(p.apartado).reduce((a, b) => a + b, 0)} apartadas</small></span>${puede ? `<button class="btn oscuro chico" data-guardar-inv="${p.id}" ${Object.keys(cambios).length ? "" : "disabled"}>Guardar</button>` : ""}</div>
        <div class="desplaza"><table class="matriz"><thead><tr><th></th>${p.tallas.map(t => `<th>${esc(t)}</th>`).join("")}</tr></thead><tbody>
        ${p.colores.map(c => `<tr><th class="col"><span class="punto" style="--c:${c.hex};width:14px;height:14px;display:inline-block;vertical-align:-2px;border-width:1px"></span> ${esc(c.n)}</th>${p.tallas.map(t => {
          const k = APX.llave(c.n, t);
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
    const p = APX.producto(id);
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
      const p = APX.producto(id);
      for (const [k, v] of Object.entries(cambios)) if (v < (p.apartado[k] || 0)) { aviso(`En ${esc(k.replace("|", " · "))} hay ${p.apartado[k]} apartadas: no puede quedar en menos.`, { tipo: "mal" }); return; }
      const r = await preguntar({ titulo: "Guardar existencias", texto: `${Object.keys(cambios).length} cambios en ${esc(p.nombre)}.`, campos: [{ id: "motivo", label: "Motivo", tipo: "select", opciones: ["Llegó mercadería", "Conteo físico", "Producto dañado", "Muestra o regalo", "Otro"], valor: "Llegó mercadería" }], aceptar: "Guardar" });
      if (!r) return;
      for (const [k, v] of Object.entries(cambios)) APX.ajustarStock(id, k, v, r.motivo, NOMBRE_ROL[rol]);
      delete cambiosInv[id];
      aviso("Existencias guardadas.");
    }
  };
};

VISTAS.cupones = el => {
  const hoy = new Date().toISOString().slice(0, 10);
  el.innerHTML = `
    <div class="herr"><p style="margin:0;color:var(--suave);max-width:60ch">Los cupones se escriben en el carrito o en el pago. Se aplican después del descuento del kit.</p><button class="btn oscuro" id="nuevo-cupon">${ico("mas")} Nuevo cupón</button></div>
    <section class="tarjeta-p"><div class="desplaza"><table class="tabla-p"><thead><tr><th>Código</th><th>Descuento</th><th class="der">Compra mínima</th><th>Vence</th><th class="der">Usos</th><th>Estado</th><th></th></tr></thead><tbody>
      ${APX.cupones.map(c => { const vencido = c.vence && c.vence < hoy; const agotado = c.usosMax && c.usos >= c.usosMax; const est = !c.activo ? ["entregado", "Apagado"] : vencido ? ["cancelado", "Vencido"] : agotado ? ["cancelado", "Agotado"] : ["pagado", "Activo"]; return `<tr><td><b>${esc(c.codigo)}</b></td><td>${c.tipo === "pct" ? c.valor + " %" : Q(c.valor)}</td><td class="der">${c.minimo ? Q(c.minimo) : "—"}</td><td class="peq">${c.vence ? new Date(c.vence + "T12:00").toLocaleDateString("es-GT", { day: "numeric", month: "short", year: "numeric" }) : "Sin fecha"}</td><td class="der">${c.usos}${c.usosMax ? " / " + c.usosMax : ""}</td><td><span class="estado ${est[0]}">${est[1]}</span></td><td><button class="lapiz" data-cup="${esc(c.codigo)}" aria-label="Editar ${esc(c.codigo)}">${ico("lapiz")}</button></td></tr>`; }).join("") || `<tr><td colspan="7"><div class="nada">No hay cupones.</div></td></tr>`}
    </tbody></table></div></section>`;
  el.onclick = e => {
    const b = e.target.closest("[data-cup]");
    if (b) editarCupon(b.dataset.cup);
    if (e.target.closest("#nuevo-cupon")) editarCupon(null);
  };
};

function editarCupon(codigo) {
  const c = codigo ? { ...APX.cupones.find(x => x.codigo === codigo) } : { codigo: "", tipo: "pct", valor: 10, minimo: 0, vence: "", usosMax: 0, usos: 0, activo: true };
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
      err("cu-cod", cod.length < 3 ? "Mínimo 3 letras." : APX.cupones.some(x => x.codigo === cod && x.codigo !== codigo) ? "Ese código ya existe." : ""),
      err("cu-val", !(val > 0) ? "Escribe un valor." : tipo === "pct" && val > 90 ? "Máximo 90 %." : "")
    ].every(Boolean);
    if (!ok) return;
    APX.guardarCupon({ ...c, codigo: cod, tipo, valor: val, minimo: Number($("#cu-min").value.replace(",", ".")) || 0, vence: $("#cu-vence").value, usosMax: Math.max(0, parseInt($("#cu-max").value) || 0), activo: $("#cu-act").checked }, codigo);
    cerrar(d);
    aviso(`Cupón ${esc(cod)} guardado.`);
  };
  const q = $("#quitar-cup");
  if (q) q.onclick = async () => {
    cerrar(d);
    const r = await preguntar({ titulo: `Quitar ${codigo}`, texto: "El cupón deja de funcionar. Los pedidos que ya lo usaron no cambian.", aceptar: "Quitar", peligro: true });
    if (r) { APX.quitarCupon(codigo); aviso(`Cupón ${esc(codigo)} quitado.`); }
  };
}

const PERIODOS = [{ id: "7", n: "7 días" }, { id: "30", n: "30 días" }, { id: "90", n: "90 días" }, { id: "mes", n: "Este mes" }, { id: "pasado", n: "Mes pasado" }];
let periodo = leer("apex.periodo", "30");
function rango() {
  const h = new Date();
  const fin0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime() + 864e5;
  if (periodo === "mes") return [new Date(h.getFullYear(), h.getMonth(), 1).getTime(), fin0];
  if (periodo === "pasado") return [new Date(h.getFullYear(), h.getMonth() - 1, 1).getTime(), new Date(h.getFullYear(), h.getMonth(), 1).getTime()];
  return [fin0 - Number(periodo) * 864e5, fin0];
}
VISTAS.reportes = el => {
  const [a, b] = rango();
  const enRango = APX.pedidos.filter(p => p.t >= a && p.t < b);
  const vend = enRango.filter(p => VENDIDO.includes(p.estado));
  const total = vend.reduce((s, p) => s + p.total, 0);
  const piezas = vend.reduce((s, p) => s + piezasDe(p), 0);
  const desc = vend.reduce((s, p) => s + (p.kit || 0) + (p.descCupon || 0), 0);
  const envio = vend.reduce((s, p) => s + (p.envio || 0), 0);
  const porCobrar = APX.pedidos.filter(p => p.estado === "recibido" || p.estado === "revision").reduce((s, p) => s + p.total, 0);
  const nd = Math.min(92, Math.round((b - a) / 864e5));
  const dias = Array.from({ length: nd }, (_, i) => { const d0 = b - (nd - i) * 864e5; return { t: d0, v: vend.filter(p => p.t >= d0 && p.t < d0 + 864e5).reduce((s, p) => s + p.total, 0) }; });
  const porCat = {}, porProd = {}, porTalla = {};
  vend.forEach(p => p.items.forEach(i => {
    const pr = APX.producto(i.id);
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
      <section class="tarjeta-p"><h2>Más vendidos</h2>${top.length ? `<div class="desplaza"><table class="tabla-p"><thead><tr><th>Producto</th><th class="der">Piezas</th><th class="der">Monto</th></tr></thead><tbody>${top.map(([id, x]) => `<tr><td><div class="prod-celda" style="min-width:0"><img src="${img(APX.producto(id))}" alt=""><b>${esc(x.n)}</b></div></td><td class="der">${x.cant}</td><td class="der"><b>${Q(x.monto)}</b></td></tr>`).join("")}</tbody></table></div>` : `<div class="nada">Sin ventas en este periodo.</div>`}</section>
      <div style="display:grid;gap:var(--s6)">
        <section class="tarjeta-p"><h2>Por categoría</h2><div class="barras-h">${APX.categorias.map(c => `<div class="barra-h"><div><span>${esc(c.nombre)}</span><b class="num">${Q(porCat[c.id] || 0)}</b></div><i><b style="--v:${((porCat[c.id] || 0) / maxCat).toFixed(3)}"></b></i></div>`).join("")}</div></section>
        <section class="tarjeta-p"><h2>Tallas que más salen</h2>${tallas.length ? `<div class="barras-h">${tallas.map(([t, n]) => `<div class="barra-h"><div><span>${esc(t)}</span><b class="num">${n} piezas</b></div><i><b style="--v:${(n / maxT).toFixed(3)}"></b></i></div>`).join("")}</div>` : `<div class="nada">Sin datos.</div>`}</section>
        <section class="tarjeta-p"><h2>Descuentos y envíos</h2><dl class="datos"><dt>Descuentos dados</dt><dd>${Q(desc)}</dd><dt>Envíos cobrados</dt><dd>${Q(envio)}</dd></dl></section>
      </div>
    </div>`;
  el.onclick = e => {
    const p = e.target.closest("[data-per]");
    if (p) { periodo = p.dataset.per; guardar("apex.periodo", periodo); VISTAS.reportes(el); }
    if (e.target.closest("#imprimir")) print();
    if (e.target.closest("#csv")) {
      const cab = ["Código", "Fecha", "Cliente", "Teléfono", "Estado", "Entrega", "Departamento", "Municipio", "Piezas", "Subtotal", "Kit", "Cupón", "Descuento cupón", "Envío", "Total"];
      const fil = enRango.sort((x, y) => x.t - y.t).map(p => [p.codigo, new Date(p.t).toLocaleString("es-GT"), p.cliente.nombre, p.cliente.tel, APX.estadoCorto(p.estado), zonaN(p.entrega.zona), p.entrega.depto, p.entrega.muni, piezasDe(p), p.subtotal.toFixed(2), (p.kit || 0).toFixed(2), p.cupon || "", (p.descCupon || 0).toFixed(2), p.envio.toFixed(2), p.total.toFixed(2)]);
      const csv = "﻿" + [cab, ...fil].map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a2 = document.createElement("a");
      a2.href = url;
      a2.download = `apex-ventas-${PERIODOS.find(x => x.id === periodo).n.replace(/\s/g, "-")}.csv`;
      a2.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };
};

VISTAS.ajustes = el => {
  const a = JSON.parse(JSON.stringify(APX.ajustes));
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
      if (r) { APX.restablecer(); aviso("Demo restablecida."); }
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
    if (a.whatsapp.length < 11) { aviso("El WhatsApp debe llevar 502 y 8 dígitos.", { tipo: "mal" }); return; }
    APX.guardarAjustes(a);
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

APX.on(info => {
  APX.recargar();
  if (!rol) return;
  if (info.tipo === "pedido-nuevo" || info.tipo === "comprobante") {
    const p = APX.pedido(info.codigo);
    const txt = info.tipo === "pedido-nuevo" ? `Pedido nuevo ${info.codigo} · ${p ? Q(p.total) : ""}` : `Comprobante subido en ${info.codigo}`;
    aviso(`<b>${esc(txt)}</b>`, { accion: "Abrir", fn: () => abrirPedido(info.codigo), ms: 8000 });
    campanita();
    if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
      try { const n = new Notification("APEX SPORTS", { body: txt, tag: info.codigo }); n.onclick = () => { focus(); abrirPedido(info.codigo); }; } catch (e) {}
    }
  }
  const editando = document.activeElement && document.activeElement.closest && document.activeElement.closest("#f-aj, #cajon .cajon-cuerpo form, #vista input[data-k]");
  if (!editando) repintar(); else pintarInsignias();
});

armar();
