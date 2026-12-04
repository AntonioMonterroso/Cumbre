const P = window.PANEL;
const { $, ico, esc, Q, fecha, aviso, abrir, cerrar, preguntar, digitos, sinAcentos, repintar } = P;
const H = 36e5, DIA = 864e5;

const ORIGINALES = {
  recibido: "Hola {nombre}, recibimos tu pedido {codigo} por {total}. Te apartamos tus tallas {horas} horas mientras haces la transferencia. Sigue tu pedido aquí: {enlace}",
  recordatorio: "Hola {nombre}, tu pedido {codigo} por {total} sigue apartado hasta {vence}. Cuando transfieras, sube el comprobante aquí: {enlace}",
  revision: "Hola {nombre}, ya tenemos tu comprobante del pedido {codigo}. Lo revisamos y te avisamos en cuanto quede aprobado.",
  pagado: "Hola {nombre}, tu pago del pedido {codigo} quedó aprobado. Ya lo estamos preparando.",
  preparando: "Hola {nombre}, estamos empacando tu pedido {codigo}. Te avisamos cuando salga.",
  enviado: "Hola {nombre}, tu pedido {codigo} ya va en camino. Guía: {guia}. Puedes seguirlo aquí: {enlace}",
  entregado: "Hola {nombre}, ¿cómo te fue con tu pedido {codigo}? Si quieres, déjanos tu reseña aquí: {enlace}",
  cancelado: "Hola {nombre}, tu pedido {codigo} quedó cancelado. Si fue un error, escríbenos y lo arreglamos.",
  contra: "Hola {nombre}, confirmamos tu pedido {codigo} contra entrega. Ten listo {total} en efectivo al recibir."
};
const CLAVES = Object.keys(ORIGINALES);
const NOMBRES = {
  recibido: "Pedido recibido",
  recordatorio: "Recordatorio de pago",
  revision: "Comprobante en revisión",
  pagado: "Pago aprobado",
  preparando: "Preparando el pedido",
  enviado: "En camino",
  entregado: "Entregado y reseña",
  cancelado: "Pedido cancelado",
  contra: "Contra entrega"
};
const USOS = {
  recibido: "Se manda al recibir un pedido por transferencia.",
  recordatorio: "Para el cliente que lleva más de 12 horas con su pedido apartado y sin pagar.",
  revision: "Cuando el cliente sube su comprobante de pago.",
  pagado: "Al aprobar el pago del pedido.",
  preparando: "Cuando empiezan a empacar el pedido.",
  enviado: "Cuando el pedido sale con su guía.",
  entregado: "De 2 a 10 días después de entregar, para pedir la reseña.",
  cancelado: "Si el pedido se cancela.",
  contra: "Para confirmar un pedido contra entrega."
};
const MARCAS = {
  nombre: "Primer nombre del cliente",
  codigo: "Código del pedido",
  total: "Total del pedido con Q",
  guia: "Número de guía del envío",
  enlace: "Enlace para que el cliente siga su pedido",
  horas: "Horas que dura el apartado",
  vence: "Día y hora en que vence el apartado"
};

const entregadoEn = p => { const e = [...(p.eventos || [])].reverse().find(x => x.e === "entregado"); return e ? e.t : p.t; };
const pagadoEn = p => { const e = [...(p.eventos || [])].reverse().find(x => x.e === "pagado"); return e ? e.t : p.t; };
const avisado = (p, k) => !!(p.avisos && p.avisos[k]);
const telDe = p => { const t = digitos(p.cliente && p.cliente.tel).slice(-8); return t.length === 8 ? t : ""; };
const telBonito = t => t ? "+502 " + t.slice(0, 4) + " " + t.slice(4) : "Sin teléfono válido";
const primerNombre = p => String(p.cliente.nombre || "").split(" ")[0];

function venceTexto(p) {
  const falta = CMB.vence(p) - Date.now();
  if (falta <= 0) return `<span class="estado vencido">Ya pasó el plazo del apartado</span>`;
  const h = Math.floor(falta / H), m = Math.max(1, Math.round((falta % H) / 6e4));
  const t = h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : h ? `${h} h ${m} min` : `${m} min`;
  return `<span class="estado recibido">Vence en ${t}</span>`;
}

const GRUPOS = [
  { k: "recordatorio", n: "Recordatorio de pago", i: "reloj", d: "Pedidos por transferencia apartados hace más de 12 horas y todavía sin pago.", f: p => p.estado === "recibido" && p.metodo !== "contra" && Date.now() - p.t > 12 * H, nota: venceTexto },
  { k: "pagado", n: "Pago aprobado", i: "check", d: "Pagos ya aprobados que el cliente todavía no sabe.", f: p => p.estado === "pagado", nota: p => `<span class="estado pagado">Aprobado ${esc(fecha(pagadoEn(p)))}</span>` },
  { k: "enviado", n: "En camino", i: "camion", d: "Pedidos que ya salieron. El mensaje lleva la guía.", f: p => p.estado === "enviado", nota: p => p.guia ? `<span class="estado enviado">Guía ${esc(p.guia)}</span>` : `<span class="estado recibido">Sin guía todavía</span>` },
  { k: "entregado", n: "Pide tu reseña", i: "estrella", d: "Entregados hace 2 a 10 días que todavía no tienen reseña.", f: (p, conRes) => { if (p.estado !== "entregado" || conRes.has(p.codigo)) return false; const d = Date.now() - entregadoEn(p); return d >= 2 * DIA && d <= 10 * DIA; }, nota: p => { const d = Math.floor((Date.now() - entregadoEn(p)) / DIA); return `<span class="estado entregado">Entregado hace ${d} días</span>`; } },
  { k: "contra", n: "Contra entrega por confirmar", i: "chat", d: "Pedidos contra entrega que falta confirmar con el cliente.", f: p => p.estado === "recibido" && p.metodo === "contra", nota: p => `<span class="estado revision">Cobrar ${Q(p.total)}</span>` }
];

function porEnviar() {
  const conRes = new Set(CMB.resenas.map(r => r.codigo));
  return GRUPOS.map(g => ({ ...g, l: CMB.pedidos.filter(p => g.f(p, conRes) && !avisado(p, g.k)).sort((a, b) => a.t - b.t) }));
}
const totalPorEnviar = () => porEnviar().reduce((a, g) => a + g.l.length, 0);

function marcar(codigo, k) {
  const p = CMB.pedido(codigo);
  if (!p) return;
  CMB.actualizarPedido(codigo, { avisos: { ...(p.avisos || {}), [k]: Date.now() } }, `Avisó por WhatsApp: ${NOMBRES[k]}`);
}
function desmarcar(codigo, k) {
  const p = CMB.pedido(codigo);
  if (!p) return;
  CMB.actualizarPedido(codigo, { avisos: { ...(p.avisos || {}), [k]: 0 } }, `Quitó la marca de aviso: ${NOMBRES[k]}`);
}
function abrirWa(p, texto) {
  const url = CMB.waUrl(texto, "502" + telDe(p));
  window.open(url, "_blank", "noopener");
  return url;
}
function avisoEnviado(p, k) {
  aviso(`Mensaje a <b>${esc(primerNombre(p))}</b> marcado como enviado.`, { accion: "Deshacer", fn: () => desmarcar(p.codigo, k) });
}

function llenar(plantilla, p, marcar) {
  const enlace = location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?pedido=" + CMB.seguimiento(p);
  const venc = new Date(CMB.vence(p)).toLocaleString("es-GT", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const datos = { nombre: primerNombre(p), codigo: p.codigo, total: Q(p.total), guia: p.guia || "por confirmar", enlace, horas: CMB.ajustes.apartadoHoras, vence: venc };
  if (!marcar) return plantilla.replace(/\{(\w+)\}/g, (m, k) => datos[k] != null ? String(datos[k]) : m);
  return esc(plantilla).replace(/\{(\w+)\}/g, (m, k) => datos[k] != null ? `<b>${esc(datos[k])}</b>` : `<span class="men-malo">${m}</span>`);
}
const desconocidos = t => [...new Set((t.match(/\{(\w+)\}/g) || []).filter(m => !MARCAS[m.slice(1, -1)]))];

function htmlDialogo({ p, k, texto, paso, total, grupo }) {
  const tel = telDe(p);
  const serie = total != null;
  const ultimo = serie && paso === total - 1;
  return `<h2>${serie ? `${esc(grupo || NOMBRES[k])} · ${paso + 1} de ${total}` : `Mensaje para ${esc(primerNombre(p))}`}</h2>
    ${serie ? `<div class="men-progreso" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${paso + 1}" aria-label="Avance"><i style="--v:${((paso + 1) / total).toFixed(3)}"></i></div>` : ""}
    <div class="men-para"><b>${esc(p.cliente.nombre)}</b><span>${p.codigo} · ${Q(p.total)} · ${telBonito(tel)}</span></div>
    <div class="campo"><label for="men-txt">Mensaje · ${esc(NOMBRES[k])}</label><textarea class="entrada-texto men-txt" id="men-txt" rows="6" data-enfoque>${esc(texto)}</textarea><small class="men-cuenta" id="men-cuenta">${texto.length} caracteres</small></div>
    ${tel ? "" : `<div class="alerta mal">Este pedido no tiene un teléfono de 8 dígitos. Solo se puede marcar como enviado.</div>`}
    <div class="men-dlg-acc">
      ${serie ? `<button type="button" class="btn claro" data-cerrar title="Cierra sin enviar los que faltan">Terminar</button><button type="button" class="btn claro" data-men="saltar" title="Pasa al siguiente cliente sin enviar ni marcar este">Saltar</button>` : `<button type="button" class="btn claro" data-cerrar title="Cierra sin enviar">Cancelar</button>`}
      <button type="button" class="btn claro men-largo" data-men="marcar" title="Lo marca como enviado sin abrir WhatsApp${serie ? " y pasa al siguiente" : ""}">Marcar como enviado sin abrir WhatsApp</button>
      <button type="button" class="btn" data-men="enviar" ${tel ? "" : "disabled"} title="${tel ? `Abre WhatsApp con este mensaje y lo marca como enviado${serie ? (ultimo ? "" : "; luego pasa al siguiente") : ""}` : "Este pedido no tiene un teléfono válido"}">${ico("chat")} ${serie ? (ultimo ? "Enviar y terminar" : "Enviar y siguiente") : "Enviar"}</button>
    </div>`;
}

function dialogoUno(codigo, k) {
  const p = CMB.pedido(codigo);
  if (!p) return;
  const d = $("#dialogo");
  abrir(d, htmlDialogo({ p, k, texto: CMB.textoMensaje(k, p) }));
  d._alCerrar = () => { d.onclick = null; d.oninput = null; };
  d.oninput = e => { if (e.target.id === "men-txt") $("#men-cuenta", d).textContent = e.target.value.length + " caracteres"; };
  d.onclick = e => {
    const b = e.target.closest("[data-men]");
    if (!b || b.disabled) return;
    const texto = $("#men-txt", d).value.trim();
    if (b.dataset.men === "enviar") {
      if (!texto) { aviso("El mensaje está vacío.", { tipo: "mal" }); return; }
      abrirWa(p, texto);
    }
    marcar(codigo, k);
    cerrar(d);
    avisoEnviado(p, k);
  };
}

function dialogoSerie(k) {
  const g = porEnviar().find(x => x.k === k);
  if (!g || !g.l.length) return;
  const cola = g.l.map(p => p.codigo);
  const d = $("#dialogo");
  let i = 0, enviados = 0, marcados = 0;
  const vigente = c => { const p = CMB.pedido(c); const conRes = new Set(CMB.resenas.map(r => r.codigo)); return p && g.f(p, conRes) && !avisado(p, k) ? p : null; };
  const fin = () => {
    cerrar(d);
    if (enviados || marcados) aviso(`Listo: ${enviados} ${enviados === 1 ? "mensaje enviado" : "mensajes enviados"}${marcados ? ` y ${marcados} ${marcados === 1 ? "marcado" : "marcados"} sin abrir WhatsApp` : ""}.`);
  };
  const pintarPaso = () => {
    while (i < cola.length && !vigente(cola[i])) i++;
    if (i >= cola.length) { fin(); return false; }
    const p = vigente(cola[i]);
    const html = htmlDialogo({ p, k, texto: CMB.textoMensaje(k, p), paso: i, total: cola.length, grupo: g.n });
    if (d.classList.contains("abierto")) { d.innerHTML = html; setTimeout(() => { const t = $("#men-txt", d); t && t.focus({ preventScroll: true }); }, 30); }
    else abrir(d, html);
    return true;
  };
  if (!pintarPaso()) return;
  d._alCerrar = () => {
    d.onclick = null;
    d.oninput = null;
    if (i < cola.length && (enviados || marcados)) aviso(`Se enviaron ${enviados + marcados} de ${cola.length}. Los demás siguen en la lista.`);
  };
  d.oninput = e => { if (e.target.id === "men-txt") $("#men-cuenta", d).textContent = e.target.value.length + " caracteres"; };
  d.onclick = e => {
    const b = e.target.closest("[data-men]");
    if (!b || b.disabled) return;
    const p = vigente(cola[i]);
    if (b.dataset.men !== "saltar" && p) {
      const texto = $("#men-txt", d).value.trim();
      if (b.dataset.men === "enviar") {
        if (!texto) { aviso("El mensaje está vacío.", { tipo: "mal" }); return; }
        abrirWa(p, texto);
        enviados++;
      } else marcados++;
      marcar(p.codigo, k);
    }
    i++;
    if (i >= cola.length) { d._alCerrar = () => { d.onclick = null; d.oninput = null; }; fin(); return; }
    pintarPaso();
  };
}

const fM = { q: "", clave: "recibido", borr: {}, ej: {}, sel: null };
let entradaM = "";
document.addEventListener("panel:pintado", e => { if (e.detail.vista !== "mensajes") entradaM = ""; });

function vistaEnviar() {
  const grupos = porEnviar();
  const total = grupos.reduce((a, g) => a + g.l.length, 0);
  const q = sinAcentos(fM.q), qd = digitos(fM.q);
  const pasa = p => !q || sinAcentos(p.codigo + " " + p.cliente.nombre).includes(q) || (qd.length >= 3 && digitos(p.cliente.tel).includes(qd));
  const hoy0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const hechos = [];
  for (const p of CMB.pedidos) for (const [k, t] of Object.entries(p.avisos || {})) if (t && t >= hoy0 && NOMBRES[k]) hechos.push({ p, k, t });
  hechos.sort((a, b) => b.t - a.t);
  const visibles = grupos.map(g => ({ ...g, v: g.l.filter(pasa) })).filter(g => g.v.length);
  const buscador = total > 12 || fM.q;
  let n = 0;
  return `
    <div class="herr men-herr">
      ${buscador ? `<div class="campo"><label for="b-men">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-men" type="search" placeholder="Nombre, código o teléfono" value="${esc(fM.q)}" autocomplete="off"></div></div>` : ""}
      <p class="men-resumen">${total ? `<b>${total}</b> ${total === 1 ? "cliente espera" : "clientes esperan"} mensaje hoy.` : "Nadie espera mensaje por ahora."} Cada envío abre WhatsApp con el texto listo y el cliente sale de la lista.</p>
    </div>
    ${visibles.length ? visibles.map(g => `<section class="tarjeta-p men-grupo">
      <h2 class="con-acc"><span class="men-tit">${ico(g.i)} ${esc(g.n)} <small>${g.v.length}</small></span>${g.v.length > 1 ? `<button class="btn claro chico" data-todos="${g.k}" title="Abre un diálogo para revisar y enviar los mensajes uno por uno">${ico("chat")} Enviar todos</button>` : ""}</h2>
      <p class="men-desc">${esc(g.d)}</p>
      <ul class="men-lista">${g.v.map(p => { const tel = telDe(p); return `<li class="men-item" style="--i:${Math.min(n++, 10)}">
        <button class="men-quien" data-ped="${p.codigo}" title="Ver el pedido ${p.codigo}"><b>${esc(p.cliente.nombre)}</b><small>${p.codigo} · ${Q(p.total)} · <span class="men-tel">${telBonito(tel)}</span></small></button>
        <span class="men-nota">${g.nota(p)}</span>
        <span class="men-acc">
          <button class="btn-icono men-ed" data-ver="${g.k}|${p.codigo}" title="Ver y editar el mensaje antes de enviarlo" aria-label="Ver y editar el mensaje para ${esc(p.cliente.nombre)}">${ico("lapiz")}</button>
          <button class="btn chico" data-env="${g.k}|${p.codigo}" ${tel ? `title="Abre WhatsApp con el mensaje listo y lo marca como enviado"` : `disabled title="Este pedido no tiene un teléfono de 8 dígitos"`}>${ico("chat")} Enviar por WhatsApp</button>
        </span>
      </li>`; }).join("")}</ul>
    </section>`).join("") : `<div class="nada">${total ? "Ningún cliente coincide con la búsqueda." : "Todo al día: no hay clientes esperando mensaje."}</div>`}
    <section class="tarjeta-p men-hechos">
      <h2><span class="men-tit">${ico("check")} Enviados hoy <small>${hechos.length}</small></span></h2>
      ${hechos.length ? `<ul class="men-lista">${hechos.map(h => `<li class="men-item men-hecho">
        <button class="men-quien" data-ped="${h.p.codigo}" title="Ver el pedido ${h.p.codigo}"><b>${esc(h.p.cliente.nombre)}</b><small>${h.p.codigo} · ${esc(NOMBRES[h.k])}</small></button>
        <span class="men-nota"><span class="estado pagado">${new Date(h.t).toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit" })}</span></span>
        <span class="men-acc"><button class="btn claro chico" data-des="${h.k}|${h.p.codigo}" title="Quita la marca: el cliente vuelve a la lista por enviar">Deshacer</button></span>
      </li>`).join("")}</ul>` : `<div class="nada">Todavía no has enviado mensajes hoy.</div>`}
    </section>`;
}

function ejemplos(k) {
  const m = {
    recibido: p => p.estado === "recibido" && p.metodo !== "contra",
    recordatorio: p => p.estado === "recibido" && p.metodo !== "contra",
    contra: p => p.metodo === "contra",
    enviado: p => p.estado === "enviado" && p.guia
  };
  const f = m[k] || (p => p.estado === k);
  const l = CMB.pedidos.filter(f).sort((a, b) => b.t - a.t);
  return l.length ? l : [...CMB.pedidos].sort((a, b) => b.t - a.t);
}
function pedidoEjemplo(k) {
  const l = ejemplos(k);
  if (!l.length) return null;
  return l[(fM.ej[k] || 0) % l.length];
}

function vistaPlantillas() {
  const k = fM.clave;
  const guardado = CMB.mensajes[k] || "";
  const texto = fM.borr[k] ?? guardado;
  const p = pedidoEjemplo(k);
  const nEj = ejemplos(k).length;
  return `
    <div class="chips men-claves" role="group" aria-label="Plantilla">${CLAVES.map(c => { const sg = fM.borr[c] != null && fM.borr[c] !== (CMB.mensajes[c] || ""); return `<button class="chip" data-cl="${c}" aria-pressed="${c === k}" title="Editar la plantilla «${esc(NOMBRES[c])}»">${esc(NOMBRES[c])}${sg ? `<span class="men-punto" title="Tiene cambios sin guardar"></span>` : (CMB.mensajes[c] || "") !== ORIGINALES[c] ? ` <small>editada</small>` : ""}</button>`; }).join("")}</div>
    <div class="men-plant">
      <section class="tarjeta-p men-editor">
        <h2 class="con-acc"><span>${esc(NOMBRES[k])}</span><span id="pl-estado">${estadoPlantilla(k, texto)}</span></h2>
        <p class="men-desc">${esc(USOS[k])}</p>
        <div class="campo"><label for="pl-txt">Texto del mensaje</label><textarea class="entrada-texto men-txt" id="pl-txt" rows="7">${esc(texto)}</textarea></div>
        <div class="men-marcas"><span>Insertar donde está el cursor</span><div class="men-marcas-l">${Object.entries(MARCAS).map(([m, d]) => `<button type="button" class="men-marca" data-mk="{${m}}" title="Inserta {${m}}: ${esc(d)}">{${m}}</button>`).join("")}</div></div>
        <div id="pl-malos">${htmlMalos(texto)}</div>
        <div class="men-pie">
          <small id="pl-cuenta">${texto.length} caracteres en la plantilla</small>
          <div class="men-pie-acc">
            <button type="button" class="btn claro chico" id="pl-orig" ${texto === ORIGINALES[k] && guardado === ORIGINALES[k] ? "disabled" : ""} title="Regresa esta plantilla al texto con el que venía la tienda">Volver a la original</button>
            <button type="button" class="btn oscuro chico" id="pl-guardar" ${texto === guardado ? "disabled" : ""} title="Guarda la plantilla; los próximos mensajes salen con este texto">${ico("check")} Guardar</button>
          </div>
        </div>
      </section>
      <section class="tarjeta-p men-previa">
        <h2 class="con-acc"><span>Vista previa</span>${nEj > 1 ? `<button type="button" class="btn claro chico" id="pl-ej" title="Muestra el mensaje con otro pedido real">Otro ejemplo</button>` : ""}</h2>
        ${p ? `<p class="men-desc">Con el pedido <b>${p.codigo}</b> de ${esc(p.cliente.nombre)}.</p>
        <div class="men-chat"><div class="men-burbuja" id="pl-prev">${llenar(texto, p, true)}</div></div>
        <small class="men-cuenta" id="pl-cuenta2">${llenar(texto, p).length} caracteres con los datos del pedido</small>` : `<div class="nada">No hay pedidos para mostrar un ejemplo.</div>`}
      </section>
    </div>`;
}
function estadoPlantilla(k, texto) {
  const guardado = CMB.mensajes[k] || "";
  if (texto !== guardado) return `<span class="estado revision">Sin guardar</span>`;
  if (guardado !== ORIGINALES[k]) return `<span class="estado preparando">Editada</span>`;
  return `<span class="estado entregado">Original</span>`;
}
function htmlMalos(texto) {
  const m = desconocidos(texto);
  return m.length ? `<div class="alerta mal">${m.length === 1 ? "Este marcador no existe" : "Estos marcadores no existen"}: ${m.map(esc).join(", ")}. El cliente lo vería tal cual.</div>` : "";
}
function refrescarEditor() {
  const k = fM.clave;
  const ta = $("#pl-txt");
  if (!ta) return;
  const texto = ta.value;
  const guardado = CMB.mensajes[k] || "";
  if (texto === guardado) delete fM.borr[k]; else fM.borr[k] = texto;
  const p = pedidoEjemplo(k);
  $("#pl-estado").innerHTML = estadoPlantilla(k, texto);
  $("#pl-cuenta").textContent = texto.length + " caracteres en la plantilla";
  $("#pl-malos").innerHTML = htmlMalos(texto);
  $("#pl-guardar").disabled = texto === guardado;
  $("#pl-orig").disabled = texto === ORIGINALES[k] && guardado === ORIGINALES[k];
  if (p && $("#pl-prev")) { $("#pl-prev").innerHTML = llenar(texto, p, true); $("#pl-cuenta2").textContent = llenar(texto, p).length + " caracteres con los datos del pedido"; }
  const chip = document.querySelector(`[data-cl="${k}"]`);
  if (chip) chip.innerHTML = esc(NOMBRES[k]) + (fM.borr[k] != null ? `<span class="men-punto" title="Tiene cambios sin guardar"></span>` : guardado !== ORIGINALES[k] ? ` <small>editada</small>` : "");
}

P.VISTAS.mensajes = (el, arg) => {
  const tab = arg === "plantillas" ? "plantillas" : "enviar";
  const act = document.activeElement;
  const foco = act && act.id && act.closest && act.closest("#vista") && "selectionStart" in act ? { id: act.id, s: act.selectionStart, e: act.selectionEnd } : null;
  const clave = "mensajes/" + tab;
  const animar = entradaM !== clave;
  entradaM = clave;
  const n = totalPorEnviar();
  el.innerHTML = `
    <div class="chips men-tabs" role="group" aria-label="Secciones de mensajes">
      <a class="chip" href="#/mensajes" aria-pressed="${tab === "enviar"}" title="Clientes a los que conviene escribir hoy">Por enviar <small>${n}</small></a>
      <a class="chip" href="#/mensajes/plantillas" aria-pressed="${tab === "plantillas"}" title="Editar los textos de los mensajes">Plantillas</a>
    </div>
    <div class="men-cuerpo ${animar ? "men-entra" : ""}">${tab === "plantillas" ? vistaPlantillas() : vistaEnviar()}</div>`;
  if (foco) { const f = document.getElementById(foco.id); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(foco.s, foco.e); } catch (e) {} } }
  const ta = $("#pl-txt");
  if (ta) {
    if (fM.sel) ta.dataset.tocado = "1";
    const guarda = () => { ta.dataset.tocado = "1"; fM.sel = [ta.selectionStart, ta.selectionEnd]; };
    ta.onfocus = ta.onblur = ta.onkeyup = ta.onmouseup = ta.onselect = guarda;
  }
  el.oninput = e => {
    if (e.target.id === "b-men") { fM.q = e.target.value; P.VISTAS.mensajes(el, arg); }
    if (e.target.id === "pl-txt") { e.target.dataset.tocado = "1"; fM.sel = [e.target.selectionStart, e.target.selectionEnd]; refrescarEditor(); }
  };
  el.onclick = async e => {
    const t = e.target;
    const cl = t.closest("[data-cl]");
    if (cl) { fM.clave = cl.dataset.cl; fM.sel = null; P.VISTAS.mensajes(el, arg); return; }
    const mk = t.closest("[data-mk]");
    if (mk) {
      const area = $("#pl-txt");
      const [s, f] = area.dataset.tocado ? [area.selectionStart, area.selectionEnd] : [area.value.length, area.value.length];
      area.setRangeText(mk.dataset.mk, s, f, "end");
      area.focus({ preventScroll: true });
      fM.sel = [area.selectionStart, area.selectionEnd];
      refrescarEditor();
      return;
    }
    if (t.closest("#pl-ej")) { fM.ej[fM.clave] = (fM.ej[fM.clave] || 0) + 1; P.VISTAS.mensajes(el, arg); return; }
    if (t.closest("#pl-guardar")) {
      const k = fM.clave, texto = $("#pl-txt").value.trim();
      if (!texto) { aviso("La plantilla no puede quedar vacía.", { tipo: "mal" }); return; }
      const m = desconocidos(texto);
      if (m.length) { aviso(`Corrige el marcador ${esc(m[0])} antes de guardar.`, { tipo: "mal" }); return; }
      delete fM.borr[k];
      CMB.guardarMensajes({ [k]: texto });
      aviso(`Plantilla «${esc(NOMBRES[k])}» guardada.`);
      return;
    }
    if (t.closest("#pl-orig")) {
      const k = fM.clave;
      const r = await preguntar({ titulo: "¿Volver a la original?", texto: `La plantilla «${esc(NOMBRES[k])}» queda así:<br><br>${esc(ORIGINALES[k])}`, aceptar: "Volver a la original" });
      if (!r) return;
      delete fM.borr[k];
      CMB.guardarMensajes({ [k]: ORIGINALES[k] });
      aviso("La plantilla volvió al texto original.");
      return;
    }
    const ped = t.closest("[data-ped]");
    if (ped) { P.abrirPedido(ped.dataset.ped); return; }
    const ver = t.closest("[data-ver]");
    if (ver) { const [k, c] = ver.dataset.ver.split("|"); dialogoUno(c, k); return; }
    const env = t.closest("[data-env]");
    if (env && !env.disabled) {
      const [k, c] = env.dataset.env.split("|");
      const p = CMB.pedido(c);
      if (!p) return;
      abrirWa(p, CMB.textoMensaje(k, p));
      marcar(c, k);
      avisoEnviado(p, k);
      return;
    }
    const todos = t.closest("[data-todos]");
    if (todos) { dialogoSerie(todos.dataset.todos); return; }
    const des = t.closest("[data-des]");
    if (des) { const [k, c] = des.dataset.des.split("|"); desmarcar(c, k); aviso("Listo: el cliente volvió a la lista por enviar."); }
  };
};

P.INSIGNIAS.mensajes = () => totalPorEnviar();
P.TAREAS.push(() => {
  if (!P.rol || !P.PERMISOS[P.rol] || !P.PERMISOS[P.rol].includes("mensajes")) return [];
  const g = porEnviar().filter(x => x.l.length);
  const n = g.reduce((a, x) => a + x.l.length, 0);
  if (!n) return [];
  return [{ i: "chat", t: `${n} ${n === 1 ? "cliente espera" : "clientes esperan"} mensaje`, s: g.map(x => `${x.n}: ${x.l.length}`).join(" · "), b: "Ver", fn: "v:mensajes" }];
});
if (P.rol && document.getElementById("titulo") && location.hash.startsWith("#/mensajes")) repintar();
