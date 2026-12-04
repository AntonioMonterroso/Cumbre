const P = window.PANEL;
const { $, $$, ico, esc, aviso, abrir, cerrar, preguntar, sinAcentos, digitos } = P;

const f = { tab: "usuarios", uq: "", pq: "", q: "", quien: "", dias: "7", lim: 150 };
const verPin = new Set();
const ORDEN_ROL = ["dueno", "ventas", "bodega"];
const ESTADO_ROL = { dueno: "preparando", ventas: "enviado", bodega: "recibido" };
const DIAS = [{ id: "hoy", n: "Hoy" }, { id: "7", n: "7 días" }, { id: "30", n: "30 días" }, { id: "todo", n: "Todo" }];
let ultimoArg = "";

const nombreRol = r => P.NOMBRE_ROL[r] || r;
const yo = () => (P.usuario || {}).id;
const duenosActivos = excepto => CMB.usuarios.filter(u => u.activo && u.rol === "dueno" && u.id !== excepto).length;
const inicial = n => (String(n || "?").trim()[0] || "?").toUpperCase();
const hora = t => new Date(t).toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit" });
const cero = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const fechaISO = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

function ultimoAcceso(u) {
  const b = CMB.bitacora.find(x => x.accion === "Entró al panel" && x.quien === u.nombre);
  return b ? b.t : null;
}
function cuando(t) {
  if (!t) return "Nunca ha entrado";
  const hoy = cero(Date.now());
  const d = cero(t);
  if (d === hoy) return "Hoy a las " + hora(t);
  if (d === hoy - 864e5) return "Ayer a las " + hora(t);
  return P.fecha(t, true);
}
function puedeVer(rol) { return (P.PERMISOS[rol] || []).map(id => (P.MENU.find(m => m.id === id) || { n: id }).n); }

function pestanas() {
  return `<div class="chips us-pest" role="group" aria-label="Sección" data-us-vista="${f.tab}">
    <button class="chip" data-tab="usuarios" aria-pressed="${f.tab === "usuarios"}">${ico("usuarios")} Usuarios <small>${CMB.usuarios.length}</small></button>
    <button class="chip" data-tab="bitacora" aria-pressed="${f.tab === "bitacora"}">${ico("reloj")} Bitácora</button>
  </div>`;
}

function tarjeta(u, i) {
  const ver = verPin.has(u.id);
  const soy = u.id === yo();
  return `<article class="us-tarjeta ${u.activo ? "" : "inactivo"}" style="--i:${i}">
    <div class="us-cab">
      <span class="us-ini us-${esc(u.rol)}" aria-hidden="true">${esc(inicial(u.nombre))}</span>
      <div class="us-nom"><b>${esc(u.nombre)}${soy ? ' <span class="us-yo">Tú</span>' : ""}</b><small>${esc(cuando(ultimoAcceso(u)))}</small></div>
      <button class="lapiz" data-us-ed="${esc(u.id)}" aria-label="Editar ${esc(u.nombre)}" title="Editar nombre, rol, PIN o estado">${ico("lapiz")}</button>
    </div>
    <div class="us-chips"><span class="estado ${ESTADO_ROL[u.rol] || "entregado"}">${esc(nombreRol(u.rol))}</span>${u.activo ? '<span class="estado pagado">Activo</span>' : '<span class="estado entregado">Inactivo</span>'}</div>
    <div class="us-pin">
      <span>PIN</span>
      <code aria-live="polite">${ver ? esc(u.pin) : "•".repeat(String(u.pin || "").length || 4)}</code>
      <button class="btn-icono" data-us-pin="${esc(u.id)}" aria-pressed="${ver}" aria-label="${ver ? "Ocultar" : "Ver"} el PIN de ${esc(u.nombre)}" title="${ver ? "Ocultar el PIN" : "Ver el PIN"}">${ico("ojo")}</button>
    </div>
  </article>`;
}

function htmlPermisos() {
  const roles = ORDEN_ROL.filter(r => P.PERMISOS[r]).concat(Object.keys(P.PERMISOS).filter(r => !ORDEN_ROL.includes(r)));
  const q = sinAcentos(f.pq);
  const filas = P.MENU.filter(m => !q || sinAcentos(m.n + " " + m.g).includes(q));
  const grupos = [...new Set(filas.map(m => m.g))];
  return `<div class="us-perm-herr">
      <div class="campo"><label for="us-pq">Buscar sección</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="us-pq" data-k="us-pq" type="search" placeholder="Ej.: Caja, Pedidos" value="${esc(f.pq)}" autocomplete="off"></div></div>
    </div>
    <div class="desplaza"><table class="tabla-p us-perm">
      <thead><tr><th scope="col">Sección</th>${roles.map(r => `<th scope="col" class="us-col">${esc(nombreRol(r))}<small>${P.PERMISOS[r].length} de ${P.MENU.length}</small></th>`).join("")}</tr></thead>
      <tbody>${filas.length ? grupos.map(g => `<tr class="us-grupo"><th colspan="${roles.length + 1}" scope="colgroup">${esc(g)}</th></tr>` + filas.filter(m => m.g === g).map(m => `<tr><th scope="row"><span class="us-sec">${ico(m.i)}${esc(m.n)}</span></th>${roles.map(r => P.PERMISOS[r].includes(m.id) ? `<td class="us-si"><span class="us-palomita" title="${esc(nombreRol(r))} puede ver ${esc(m.n)}">${ico("check")}</span><span class="sr">Sí</span></td>` : `<td class="us-no"><span aria-hidden="true">—</span><span class="sr">No</span></td>`).join("")}</tr>`).join("")).join("") : `<tr><td colspan="${roles.length + 1}"><div class="nada">Sin resultados.</div></td></tr>`}</tbody>
    </table></div>`;
}

function vistaUsuarios() {
  const q = sinAcentos(f.uq);
  const todos = [...CMB.usuarios].sort((a, b) => (b.activo - a.activo) || (ORDEN_ROL.indexOf(a.rol) - ORDEN_ROL.indexOf(b.rol)) || String(a.nombre).localeCompare(b.nombre, "es"));
  const l = todos.filter(u => !q || sinAcentos(u.nombre + " " + nombreRol(u.rol)).includes(q));
  return `
    <div class="herr">
      ${CMB.usuarios.length > 12 ? `<div class="campo"><label for="us-uq">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="us-uq" data-k="us-uq" type="search" placeholder="Nombre o rol" value="${esc(f.uq)}" autocomplete="off"></div></div>` : `<p class="us-ayuda">Cada persona entra con su usuario y su PIN. Lo que hace queda en la bitácora con su nombre.</p>`}
      <button class="btn oscuro" data-us-nuevo title="Crea un usuario con su rol y su PIN">${ico("mas")} Nuevo usuario</button>
    </div>
    <div class="us-tarjetas">${l.map(tarjeta).join("") || `<div class="nada">Sin resultados.</div>`}</div>
    <section class="tarjeta-p"><h2>Qué puede ver cada rol</h2>${htmlPermisos()}</section>`;
}

function filtrada() {
  const q = sinAcentos(f.q);
  const hoy = cero(Date.now());
  const desde = f.dias === "hoy" ? hoy : f.dias === "7" ? hoy - 6 * 864e5 : f.dias === "30" ? hoy - 29 * 864e5 : 0;
  return CMB.bitacora.filter(b => b.t >= desde && (!f.quien || b.quien === f.quien) && (!q || sinAcentos(`${b.quien} ${b.accion} ${b.detalle}`).includes(q)));
}
function tituloDia(t) {
  const hoy = cero(Date.now());
  const d = cero(t);
  if (d === hoy) return "Hoy";
  if (d === hoy - 864e5) return "Ayer";
  const o = { weekday: "long", day: "numeric", month: "long" };
  if (new Date(t).getFullYear() !== new Date().getFullYear()) o.year = "numeric";
  const s = new Date(t).toLocaleDateString("es-GT", o);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function vistaBitacora() {
  const l = filtrada();
  const quienes = [...new Set(CMB.bitacora.map(b => b.quien).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  if (f.quien && !quienes.includes(f.quien)) quienes.unshift(f.quien);
  const vis = l.slice(0, f.lim);
  const grupos = [];
  for (const b of vis) {
    const k = cero(b.t);
    if (!grupos.length || grupos[grupos.length - 1].k !== k) grupos.push({ k, t: b.t, l: [] });
    grupos[grupos.length - 1].l.push(b);
  }
  return `
    <div class="herr us-bherr">
      <div class="campo"><label for="us-bq">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="us-bq" data-k="us-bq" type="search" placeholder="Acción, detalle o nombre" value="${esc(f.q)}" autocomplete="off"></div></div>
      <div class="campo us-quien"><label for="us-quien">Usuario</label><select class="selector" id="us-quien"><option value="">Todos</option>${quienes.map(n => `<option value="${esc(n)}" ${n === f.quien ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
    </div>
    <div class="us-fila-filtros">
      <div class="chips" role="group" aria-label="Días">${DIAS.map(d => `<button class="chip" data-us-dias="${d.id}" aria-pressed="${f.dias === d.id}">${d.n}</button>`).join("")}</div>
      <div class="acciones-salida"><button class="btn salida chico" data-us-csv ${l.length ? "" : "disabled"} title="Descarga en un archivo CSV lo que ves en la lista, para abrirlo en Excel">${ico("descargar")} Descargar CSV</button></div>
    </div>
    <section class="tarjeta-p">
      <h2 class="con-acc">Movimientos <span class="us-cuenta">${l.length === 1 ? "1 registro" : l.length.toLocaleString("es-GT") + " registros"}</span></h2>
      ${grupos.length ? grupos.map((g, gi) => `<div class="us-dia" style="--i:${Math.min(gi, 6)}">
        <h3>${esc(tituloDia(g.t))}<small>${g.l.length}</small></h3>
        <ol class="us-eventos">${g.l.map(b => `<li class="us-ev">
          <time datetime="${new Date(b.t).toISOString()}">${hora(b.t)}</time>
          <span class="us-quien-chip">${esc(b.quien || "—")}</span>
          <span class="us-que"><b>${esc(b.accion)}</b>${b.detalle ? `<small>${esc(b.detalle)}</small>` : ""}</span>
        </li>`).join("")}</ol>
      </div>`).join("") : `<div class="nada">${CMB.bitacora.length ? "No hay movimientos con esos filtros." : "Todavía no hay movimientos."}</div>`}
      ${l.length > vis.length ? `<div class="us-mas"><button class="btn claro" data-us-mas title="Muestra 150 movimientos más">Mostrar más <small>(${(l.length - vis.length).toLocaleString("es-GT")} más)</small></button></div>` : ""}
    </section>`;
}

function descargarCSV() {
  const l = filtrada();
  const celda = v => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const filas = [["Fecha", "Hora", "Usuario", "Acción", "Detalle"], ...l.map(b => [fechaISO(b.t), new Date(b.t).toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit", hour12: false }), b.quien, b.accion, b.detalle])];
  const csv = "﻿" + filas.map(r => r.map(celda).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `bitacora-cumbre-${fechaISO(Date.now())}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  aviso(`Se descargó la bitácora con ${l.length === 1 ? "1 registro" : l.length.toLocaleString("es-GT") + " registros"}.`);
}

function editarUsuario(id) {
  const orig = id ? CMB.usuarios.find(u => u.id === id) : null;
  const u = orig ? { ...orig } : { nombre: "", rol: "ventas", pin: "", activo: true };
  const soy = !!orig && orig.id === yo();
  const ultimoDueno = !!orig && orig.activo && orig.rol === "dueno" && duenosActivos(orig.id) === 0;
  const roles = ORDEN_ROL.filter(r => P.PERMISOS[r]);
  const d = $("#dialogo");
  const desc = r => { const l = puedeVer(r); return `Puede ver ${l.length} de ${P.MENU.length} secciones: ${l.join(", ")}.`; };
  abrir(d, `<h2>${orig ? "Editar usuario" : "Nuevo usuario"}</h2>
    <form id="f-us" class="rejilla-campos us-form" novalidate>
      <div class="campo todo"><label for="us-nom">Nombre</label><input class="entrada-texto" id="us-nom" value="${esc(u.nombre)}" maxlength="40" autocomplete="off" required data-enfoque placeholder="Ej.: Andrea"><span class="error"></span></div>
      <div class="campo"><label for="us-rol">Rol</label><select class="selector" id="us-rol" ${soy || ultimoDueno ? "disabled" : ""}>${roles.map(r => `<option value="${r}" ${r === u.rol ? "selected" : ""}>${esc(nombreRol(r))}</option>`).join("")}</select>${soy ? '<span class="ayuda">No puedes cambiar tu propio rol.</span>' : ultimoDueno ? '<span class="ayuda">Es el único Dueño activo.</span>' : ""}</div>
      <div class="campo"><label for="us-pin-e">PIN <span class="ayuda">(4 a 6 números)</span></label><div class="us-pin-ed"><input class="entrada-texto" id="us-pin-e" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" value="${esc(u.pin)}"><button type="button" class="btn-icono" id="us-ver-pin" aria-pressed="false" aria-label="Ver el PIN" title="Ver el PIN">${ico("ojo")}</button></div><span class="error"></span></div>
      <p class="todo us-desc" id="us-desc">${esc(desc(u.rol))}</p>
      <label class="casilla todo"><input type="checkbox" id="us-act" ${u.activo ? "checked" : ""} ${soy || ultimoDueno ? "disabled" : ""}> Activo: puede entrar al panel</label>
      ${soy ? '<p class="todo us-nota">No puedes desactivarte ni quitarte a ti mismo.</p>' : ultimoDueno ? '<p class="todo us-nota">Debe quedar al menos un Dueño activo. Crea o activa otro Dueño antes de desactivar este.</p>' : ""}
      <div class="todo us-pie">
        ${orig ? `<button type="button" class="btn claro" id="us-quitar" style="--tinta:var(--rojo)" ${soy || ultimoDueno ? `disabled title="${soy ? "No puedes quitarte a ti mismo" : "Es el único Dueño activo"}"` : 'title="Borra este usuario; lo que hizo se queda en la bitácora"'}>Quitar usuario</button>` : "<span></span>"}
        <span class="us-pie-btns"><button type="button" class="btn claro" data-cerrar title="Cierra sin guardar">Cancelar</button><button type="submit" class="btn oscuro" title="Guarda el usuario">Guardar</button></span>
      </div>
    </form>`);
  $("#us-rol").onchange = e => { $("#us-desc").textContent = desc(e.target.value); };
  $("#us-ver-pin").onclick = e => {
    const b = e.currentTarget;
    const inp = $("#us-pin-e");
    const ver = inp.type === "password";
    inp.type = ver ? "text" : "password";
    b.setAttribute("aria-pressed", String(ver));
    b.setAttribute("aria-label", ver ? "Ocultar el PIN" : "Ver el PIN");
    b.title = ver ? "Ocultar el PIN" : "Ver el PIN";
  };
  $("#us-pin-e").oninput = e => { const v = digitos(e.target.value).slice(0, 6); if (v !== e.target.value) e.target.value = v; };
  $("#f-us").onsubmit = e => {
    e.preventDefault();
    const nombre = $("#us-nom").value.trim().replace(/\s+/g, " ");
    const rol = $("#us-rol").value;
    const pin = $("#us-pin-e").value.trim();
    const activo = $("#us-act").checked;
    const err = (idc, m) => { const k = $("#" + idc).closest(".campo"); k.classList.toggle("mal", !!m); $(".error", k).textContent = m || ""; return !m; };
    const otros = CMB.usuarios.filter(x => !orig || x.id !== orig.id);
    const ok = [
      err("us-nom", nombre.length < 2 ? "Escribe el nombre." : otros.some(x => sinAcentos(x.nombre) === sinAcentos(nombre)) ? "Ya hay un usuario con ese nombre." : ""),
      err("us-pin-e", !/^\d{4,6}$/.test(pin) ? "El PIN lleva de 4 a 6 números." : otros.some(x => x.activo && String(x.pin) === pin) ? "Otro usuario activo ya usa ese PIN." : "")
    ].every(Boolean);
    if (!ok) return;
    if (orig && orig.activo && orig.rol === "dueno" && (rol !== "dueno" || !activo) && duenosActivos(orig.id) === 0) { aviso("Debe quedar al menos un Dueño activo.", { tipo: "mal" }); return; }
    if (soy && (!activo || rol !== orig.rol)) { aviso("No puedes desactivarte ni cambiar tu propio rol.", { tipo: "mal" }); return; }
    const nuevo = { ...(orig || {}), nombre, rol, pin, activo };
    CMB.guardarEn("usuarios", nuevo, orig ? "Guardó usuario" : "Creó usuario");
    if (soy && nombre !== orig.nombre) {
      try { const s = JSON.parse(sessionStorage.getItem("cumbre.usuario")); if (s) { s.nombre = nombre; sessionStorage.setItem("cumbre.usuario", JSON.stringify(s)); } } catch (x) {}
    }
    cerrar(d);
    aviso(orig ? `${esc(nombre)} guardado.` : `${esc(nombre)} ya puede entrar con su PIN.`);
  };
  const q = $("#us-quitar");
  if (q) q.onclick = async () => {
    if (q.disabled) return;
    cerrar(d);
    const r = await preguntar({ titulo: `Quitar a ${orig.nombre}`, texto: "Ya no podrá entrar al panel. Lo que hizo se queda en la bitácora con su nombre. Si solo quieres que deje de entrar por un tiempo, mejor desactívalo.", aceptar: "Quitar usuario", peligro: true });
    if (!r) return;
    CMB.quitarDe("usuarios", orig.id, "Quitó usuario");
    verPin.delete(orig.id);
    aviso(`${esc(orig.nombre)} ya no está en los usuarios.`);
  };
}

function enfocar(el, id, pos) {
  const n = $("#" + id, el);
  if (!n) return;
  n.focus();
  try { n.setSelectionRange(pos, pos); } catch (e) {}
}

P.VISTAS.usuarios = (el, arg) => {
  if (arg !== ultimoArg) { if (arg === "bitacora" || arg === "usuarios") f.tab = arg; ultimoArg = arg; }
  const previo = el.querySelector("[data-us-vista]");
  el.classList.toggle("us-quieto", !!previo && previo.dataset.usVista === f.tab);
  el.innerHTML = pestanas() + (f.tab === "bitacora" ? vistaBitacora() : vistaUsuarios());
  el.oninput = e => {
    const t = e.target;
    const campos = { "us-bq": "q", "us-uq": "uq", "us-pq": "pq" };
    const c = campos[t.id];
    if (!c) return;
    f[c] = t.value;
    if (c === "q") f.lim = 150;
    const pos = t.selectionStart;
    P.VISTAS.usuarios(el, arg);
    enfocar(el, t.id, pos);
  };
  el.onchange = e => {
    if (e.target.id === "us-quien") { f.quien = e.target.value; f.lim = 150; P.VISTAS.usuarios(el, arg); const s = $("#us-quien", el); if (s) s.focus(); }
  };
  el.onclick = e => {
    const tab = e.target.closest("[data-tab]");
    if (tab) { f.tab = tab.dataset.tab; P.VISTAS.usuarios(el, arg); const n = $(`[data-tab="${f.tab}"]`, el); if (n) n.focus(); return; }
    const ed = e.target.closest("[data-us-ed]");
    if (ed) return editarUsuario(ed.dataset.usEd);
    if (e.target.closest("[data-us-nuevo]")) return editarUsuario(null);
    const pin = e.target.closest("[data-us-pin]");
    if (pin) {
      const id = pin.dataset.usPin;
      if (verPin.has(id)) verPin.delete(id); else verPin.add(id);
      P.VISTAS.usuarios(el, arg);
      const n = $(`[data-us-pin="${CSS.escape(id)}"]`, el);
      if (n) n.focus();
      return;
    }
    const di = e.target.closest("[data-us-dias]");
    if (di) { f.dias = di.dataset.usDias; f.lim = 150; P.VISTAS.usuarios(el, arg); const n = $(`[data-us-dias="${f.dias}"]`, el); if (n) n.focus(); return; }
    if (e.target.closest("[data-us-mas]")) { f.lim += 150; P.VISTAS.usuarios(el, arg); return; }
    if (e.target.closest("[data-us-csv]")) descargarCSV();
  };
};
