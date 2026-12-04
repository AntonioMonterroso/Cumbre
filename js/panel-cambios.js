const P = window.PANEL;
const { $, $$, ico, esc, Q, fecha, aviso, abrir, cerrar, preguntar } = P;

const DIA = 864e5;
const PLAZO = 15;
const quien = () => (P.usuario && P.usuario.nombre) || "Panel";
const plural = (n, s, pl) => `${n} ${n === 1 ? s : pl}`;
const telWa = t => "502" + P.digitos(t).slice(-8);
const primerNombre = d => String(d.cliente.nombre || "").split(" ")[0];
const tipoN = d => d.tipo === "cambio" ? "Cambio de talla" : "Devolución";
const tipoCorto = d => d.tipo === "cambio" ? "cambio" : "devolución";
const ESTADOS = {
  pendiente: ["revision", "Pendiente"],
  aprobada: ["preparando", "Aprobada"],
  completada: ["pagado", "Completada"],
  rechazada: ["cancelado", "Rechazada"]
};
const chipDv = e => `<span class="estado ${(ESTADOS[e] || ["", e])[0]}">${esc((ESTADOS[e] || ["", e])[1])}</span>`;
const NOMBRE_EV = { pendiente: "Solicitud recibida", aprobada: "Aprobada", completada: "Completada", rechazada: "Rechazada" };

function entregaDe(codigo) {
  const p = CMB.pedido(codigo);
  if (!p) return null;
  const ev = [...p.eventos].reverse().find(e => e.e === "entregado");
  return ev ? ev.t : null;
}
function plazoDe(d) {
  const ent = entregaDe(d.codigo);
  if (!ent) return { ent: null, alPedir: null, hoy: null, dentro: null };
  const alPedir = Math.max(0, Math.floor((d.t - ent) / DIA));
  return { ent, alPedir, hoy: Math.max(0, Math.floor((Date.now() - ent) / DIA)), dentro: alPedir <= PLAZO };
}
const chipPlazo = d => { const z = plazoDe(d); return z.ent == null ? `<span class="dv-plazo">Sin fecha de entrega</span>` : `<span class="dv-plazo ${z.dentro ? "bien" : "mal"}" title="Días entre la entrega y la solicitud">${z.dentro ? "Dentro de plazo" : "Fuera de plazo"} · ${plural(z.alPedir, "día", "días")}</span>`; };

function faltanteDe(d) {
  if (d.tipo !== "cambio") return [];
  return d.items.filter(i => i.tallaNueva).map(i => { const pr = CMB.producto(i.id); return { i, hay: pr ? CMB.disponible(pr, i.color, i.tallaNueva) : 0 }; }).filter(x => x.hay < x.i.cant);
}
const textoItem = i => `${i.cant} × ${i.nombre} · ${i.color}${i.talla !== "Única" ? " · talla " + i.talla : ""}${i.tallaNueva ? " → talla " + i.tallaNueva : ""}`;

function comoRegresar(d) {
  const r = CMB.ajustes.recoger || {};
  const p = CMB.pedido(d.codigo);
  const tienda = p && p.entrega.zona === "tienda";
  return tienda
    ? `Puedes traerlo a nuestra tienda: ${r.direccion || ""}. Horario: ${r.horario || ""}.`
    : `Puedes traerlo a nuestra tienda (${r.direccion || ""}, ${r.horario || ""}) o responder este mensaje y coordinamos que nuestro mensajero lo recoja en tu dirección.`;
}
function mensajeDv(d, extra = {}) {
  const n = primerNombre(d);
  const items = d.items.map(textoItem).join("\n");
  if (d.estado === "aprobada") return `Hola ${n}, te escribimos de CUMBRE. Aprobamos tu solicitud ${d.id} de ${tipoCorto(d)} del pedido ${d.codigo}:\n${items}\n\n${comoRegresar(d)}\n\nEl producto debe venir sin usar, con sus etiquetas y su empaque. Menciona el código ${d.id} al entregarlo. ${d.tipo === "cambio" ? "En cuanto lo recibamos te entregamos la talla nueva." : `En cuanto lo recibamos te devolvemos ${Q(d.reembolso)}.`}`;
  if (d.estado === "rechazada") return `Hola ${n}, te escribimos de CUMBRE. Revisamos tu solicitud ${d.id} del pedido ${d.codigo} y esta vez no la pudimos aprobar.\nMotivo: ${extra.motivo || ([...d.eventos].reverse().find(e => e.e === "rechazada") || {}).nota || ""}\n\nSi tienes alguna duda, con gusto te ayudamos por aquí.`;
  if (d.estado === "completada") return d.tipo === "cambio" ? `Hola ${n}, ya recibimos tu producto. Tu cambio ${d.id} quedó listo:\n${items}\n\nGracias por comprar en CUMBRE.` : `Hola ${n}, ya recibimos tu producto. Tu devolución ${d.id} quedó registrada y te devolvemos ${Q(d.reembolso)}.\n\nGracias por tu paciencia.`;
  return `Hola ${n}, te escribimos de CUMBRE. Recibimos tu solicitud ${d.id} de ${tipoCorto(d)} del pedido ${d.codigo}. La estamos revisando y te avisamos pronto.`;
}
function ofrecerWa(titulo, d, extra) {
  const texto = mensajeDv(d, extra);
  abrir($("#dialogo"), `<h2>${esc(titulo)}</h2>
    <p class="dv-msj">${esc(texto)}</p>
    <div class="dv-acc fin"><button type="button" class="btn claro" data-cerrar title="Cerrar sin mandar el mensaje">Ahora no</button><a class="btn" href="${esc(CMB.waUrl(texto, telWa(d.cliente.tel)))}" target="_blank" rel="noopener" data-cerrar data-enfoque title="Abre WhatsApp con este mensaje ya escrito">${ico("chat")} Avisar al cliente</a></div>`);
}

function elegir({ titulo, texto, opciones }) {
  return new Promise(ok => {
    const d = $("#dialogo");
    let listo = false;
    d._alCerrar = () => { d.onclick = null; if (!listo) { listo = true; ok(null); } };
    abrir(d, `<h2>${esc(titulo)}</h2><div class="alerta mal">${texto}</div>
      <div class="dv-acc fin">${opciones.map(o => `<button type="button" class="btn ${o.clase || "claro"}" data-op="${o.id}" title="${esc(o.title || o.n)}">${esc(o.n)}</button>`).join("")}</div>`);
    d.onclick = e => {
      const b = e.target.closest("[data-op]");
      if (!b) return;
      listo = true;
      d._alCerrar = null;
      d.onclick = null;
      cerrar(d);
      ok(b.dataset.op === "cancelar" ? null : b.dataset.op);
    };
  });
}

async function aprobar(id) {
  const d = CMB.devoluciones.find(x => x.id === id);
  if (!d || d.estado !== "pendiente") return;
  const falta = faltanteDe(d);
  if (falta.length) {
    const r = await elegir({ titulo: `Sin existencia para ${d.id}`, texto: `No hay suficiente de la talla nueva: ${falta.map(x => `${esc(x.i.nombre)} ${esc(x.i.color)} talla ${esc(x.i.tallaNueva)} (hay ${x.hay})`).join("; ")}. Si apruebas, consigue la talla antes de que el cliente regrese el producto.`, opciones: [{ id: "cancelar", n: "Cancelar" }, { id: "rechazar", n: "Rechazar", title: "Rechazar la solicitud con un motivo" }, { id: "aprobar", n: "Aprobar de todos modos", clase: "oscuro", title: "Aprobar aunque hoy no haya la talla" }] });
    if (!r) return;
    if (r === "rechazar") return rechazar(id);
  }
  const fuera = plazoDe(d).dentro === false;
  CMB.resolverDevolucion(id, "aprobada", { nota: [fuera ? "Aprobada fuera de plazo" : "", falta.length ? "Sin existencia de la talla nueva al aprobar" : ""].filter(Boolean).join(" · ") });
  ofrecerWa(`${id} aprobada`, CMB.devoluciones.find(x => x.id === id));
}

async function rechazar(id) {
  const d = CMB.devoluciones.find(x => x.id === id);
  if (!d) return;
  const r = await preguntar({ titulo: `Rechazar ${id}`, texto: "El motivo queda en el historial y va en el mensaje al cliente.", campos: [{ id: "nota", label: "Motivo", tipo: "area", requerido: true }], aceptar: "Rechazar", peligro: true });
  if (!r) return;
  CMB.resolverDevolucion(id, "rechazada", { nota: r.nota });
  ofrecerWa(`${id} rechazada`, CMB.devoluciones.find(x => x.id === id), { motivo: r.nota });
}

const aNumero = s => { const n = Number(String(s || "").replace(/[^\d.,]/g, "").replace(/,(?=\d{3}\b)/g, "").replace(",", ".")); return isFinite(n) ? Math.round(n * 100) / 100 : NaN; };
const hoyISO = () => { const h = new Date(); return new Date(h.getTime() - h.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

async function recibir(id) {
  const d = CMB.devoluciones.find(x => x.id === id);
  if (!d || d.estado !== "aprobada") return;
  if (d.tipo === "devolucion") {
    const r = await preguntar({ titulo: `Recibir ${id}`, texto: `Las piezas regresan al inventario. El reembolso se anota como gasto «Devoluciones» para que la Caja cuadre.`, campos: [{ id: "monto", label: "Monto a reembolsar (Q)", valor: String(d.reembolso || 0), requerido: true }, { id: "nota", label: "Cómo vino el producto (opcional)", ph: "Sin usar, con etiquetas" }, { id: "gasto", label: "Anotar el reembolso como gasto en Caja", tipo: "check", valor: true }], aceptar: "Recibí el producto" });
    if (!r) return;
    const monto = aNumero(r.monto);
    if (isNaN(monto) || monto < 0) { aviso("El monto a reembolsar no es válido. Intenta otra vez.", { tipo: "mal" }); return; }
    CMB.resolverDevolucion(id, "completada", { nota: r.nota || (monto ? "Reembolso de " + Q(monto) : ""), reembolso: monto });
    if (monto > 0 && r.gasto) CMB.guardarEn("gastos", { id: "gdv" + Date.now().toString(36), fecha: hoyISO(), cat: "Devoluciones", concepto: `Reembolso ${id} · pedido ${d.codigo} · ${d.cliente.nombre}`, monto, quien: quien(), ref: id }, "Registró reembolso");
    aviso(`${id} completada. Las piezas volvieron al inventario${monto > 0 && r.gasto ? ` y el reembolso de ${Q(monto)} quedó en gastos` : ""}.`);
  } else {
    const falta = faltanteDe(d);
    const r = await preguntar({ titulo: `Recibir ${id}`, texto: `La talla que regresa entra al inventario y sale la talla nueva.${falta.length ? ` <b>Ojo:</b> hoy no hay suficiente de ${falta.map(x => "talla " + esc(x.i.tallaNueva)).join(", ")}; el inventario quedará en cero.` : ""}`, campos: [{ id: "nota", label: "Nota (opcional)", ph: "Se entregó la talla nueva en tienda" }], aceptar: "Recibí el producto" });
    if (!r) return;
    CMB.resolverDevolucion(id, "completada", { nota: r.nota });
    aviso(`${id} completada. El inventario ya refleja el cambio.`);
  }
  ofrecerWa(`${id} completada`, CMB.devoluciones.find(x => x.id === id));
}

let abiertoDv = null;
function abrirDv(id) {
  const cj = $("#cajon");
  const pintarD = () => {
    const d = CMB.devoluciones.find(x => x.id === id);
    if (!d) return;
    const p = CMB.pedido(d.codigo);
    const z = plazoDe(d);
    const acc = [];
    if (d.estado === "pendiente") acc.push(`<button class="btn" data-a="aprobar" title="Aprueba la solicitud y ofrece avisar al cliente cómo regresar el producto">${ico("check")} Aprobar</button>`, `<button class="btn claro" data-a="rechazar" title="Rechaza la solicitud con un motivo">Rechazar</button>`);
    if (d.estado === "aprobada") acc.push(`<button class="btn" data-a="recibir" title="Marca que el producto ya regresó: actualiza inventario${d.tipo === "devolucion" ? " y anota el reembolso" : ""}">${ico("check")} Recibí el producto</button>`, `<button class="btn claro" data-a="rechazar" title="Rechaza la solicitud con un motivo">Rechazar</button>`);
    acc.push(`<a class="btn claro" href="${esc(CMB.waUrl(mensajeDv(d), telWa(d.cliente.tel)))}" target="_blank" rel="noopener" title="Escribe al cliente por WhatsApp">${ico("chat")} WhatsApp</a>`);
    if (p) acc.push(`<button class="btn claro" data-a="pedido" title="Abrir el pedido original ${d.codigo}">${ico("pedidos")} Ver pedido ${d.codigo}</button>`);
    cj.innerHTML = `
      <div class="cajon-cab"><div><h2 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${d.id} ${chipDv(d.estado)}</h2><small style="color:var(--suave)">${tipoN(d)} · ${fecha(d.t, true)}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar" title="Cerrar">${ico("x")}</button></div>
      <div class="cajon-cuerpo">
        <div class="det-acciones dv-det">${acc.join("")}</div>
        <section class="seccion-d"><h3>Solicitud</h3><dl class="datos">
          <dt>Cliente</dt><dd>${esc(d.cliente.nombre)}</dd><dt>Teléfono</dt><dd>${esc(d.cliente.tel)}</dd>
          <dt>Pedido</dt><dd><button class="dv-enlace" data-a="pedido" title="Abrir el pedido ${d.codigo}">${d.codigo}</button>${p ? ` · ${fecha(p.t, true)} · ${Q(p.total)}` : " · no se encontró"}</dd>
          <dt>Tipo</dt><dd>${tipoN(d)}</dd>
          <dt>Motivo</dt><dd>${esc(d.motivo || "Sin motivo")}</dd>
          ${d.tipo === "devolucion" ? `<dt>Reembolso</dt><dd>${Q(d.reembolso)}</dd>` : ""}
          ${d.canal === "telefono" ? `<dt>Canal</dt><dd>Por teléfono</dd>` : ""}
        </dl></section>
        <section class="seccion-d"><h3>Plazo de ${PLAZO} días</h3>
          ${z.ent == null ? `<div class="alerta">El pedido no tiene fecha de entrega registrada.</div>` : `<dl class="datos"><dt>Entregado</dt><dd>${fecha(z.ent, true)}</dd><dt>Al pedirlo</dt><dd>${plural(z.alPedir, "día", "días")} después de la entrega</dd><dt>Hoy</dt><dd>${plural(z.hoy, "día", "días")} desde la entrega</dd></dl>
          <div class="alerta ${z.dentro ? "bien" : "mal"}">${z.dentro ? `Está dentro de los ${PLAZO} días de la política.` : `Se pidió fuera de los ${PLAZO} días. Apruébala solo si quieres hacer una excepción.`}</div>`}
        </section>
        <section class="seccion-d"><h3>Artículos</h3>
          ${d.items.map(i => {
            const pr = CMB.producto(i.id);
            const hay = d.tipo === "cambio" && i.tallaNueva && pr ? CMB.disponible(pr, i.color, i.tallaNueva) : null;
            return `<div class="dv-item"><img src="${P.img(pr, i.color, 120)}" alt=""><span><b>${esc(i.nombre)}</b><small>${esc(i.color)}${i.talla !== "Única" ? " · talla " + esc(i.talla) : ""} · ${i.cant} × ${Q(i.precio)}</small>
              ${i.tallaNueva ? `<span class="dv-nueva">Talla nueva: <b>${esc(i.tallaNueva)}</b></span>` : ""}
              ${hay != null ? `<span class="dv-stock ${hay >= i.cant ? "bien" : "mal"}">${hay >= i.cant ? `Hay ${hay} disponibles de la talla ${esc(i.tallaNueva)}` : hay ? `Solo hay ${hay} de la talla ${esc(i.tallaNueva)}` : `No hay de la talla ${esc(i.tallaNueva)}`}</span>` : ""}
            </span><b class="num">${Q(i.precio * i.cant)}</b></div>`;
          }).join("")}
        </section>
        <section class="seccion-d"><h3>Historial</h3><ul class="hist">${[...d.eventos].reverse().map(ev => `<li><time>${fecha(ev.t)}</time><span><b>${NOMBRE_EV[ev.e] || esc(ev.e)}</b> · ${esc(ev.quien || "")}${ev.nota ? ` · ${esc(ev.nota)}` : ""}</span></li>`).join("")}</ul></section>
      </div>`;
  };
  abiertoDv = id;
  cj._repintar = pintarD;
  cj._alCerrar = () => { cj._repintar = null; abiertoDv = null; if (location.hash.startsWith("#/devoluciones/")) history.replaceState(null, "", "#/devoluciones"); };
  pintarD();
  abrir(cj);
  cj.onclick = e => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const d = CMB.devoluciones.find(x => x.id === id);
    if (!d) return;
    if (b.dataset.a === "aprobar") aprobar(id);
    if (b.dataset.a === "rechazar") rechazar(id);
    if (b.dataset.a === "recibir") recibir(id);
    if (b.dataset.a === "pedido") { cj._alCerrar = null; cj._repintar = null; abiertoDv = null; if (location.hash.startsWith("#/devoluciones/")) history.replaceState(null, "", "#/devoluciones"); P.abrirPedido(d.codigo); }
  };
}

function siguienteId() {
  const n = Math.max(10, Number((CMB.estado && CMB.estado.seqDev) || 0), ...CMB.devoluciones.map(d => Number((String(d.id).match(/DV-(\d+)/) || [])[1]) || 0));
  return "DV-" + (n + 1);
}

function nuevaSolicitud() {
  const dlg = $("#dialogo");
  const st = { q: "", codigo: "", tipo: "cambio", marcados: {} };
  const buscar = () => {
    const q = P.sinAcentos(st.q).trim(), qd = P.digitos(st.q);
    if (q.length < 2 && qd.length < 3) return [];
    return CMB.pedidos.filter(p => P.sinAcentos(p.codigo).includes(q) || (qd.length >= 3 && P.digitos(p.cliente.tel).includes(qd)) || (q.length >= 3 && P.sinAcentos(p.cliente.nombre).includes(q))).sort((a, b) => (b.estado === "entregado") - (a.estado === "entregado") || b.t - a.t).slice(0, 8);
  };
  const htmlResultados = () => {
    const l = buscar();
    if (!st.q.trim()) return `<p class="dv-ayuda">Escribe el código del pedido (por ejemplo CMB-1043), el teléfono o el nombre del cliente.</p>`;
    if (!l.length) return `<p class="dv-ayuda">No encontramos pedidos con ese dato.</p>`;
    return `<div class="dv-resultados">${l.map(p => { const ok = p.estado === "entregado"; return `<button type="button" class="item-c${st.codigo === p.codigo ? " elegido" : ""}" data-ped="${p.codigo}" ${ok ? "" : "disabled"} title="${ok ? "Usar este pedido" : "Solo se pueden cambiar o devolver pedidos entregados"}"><span><b>${p.codigo}</b><small>${esc(p.cliente.nombre)} · ${esc(p.cliente.tel)}</small></span><span class="der">${P.chipPed(p)}<small>${Q(p.total)}</small></span></button>`; }).join("")}</div>`;
  };
  const htmlPedido = () => {
    const p = CMB.pedido(st.codigo);
    if (!p) return "";
    const ent = entregaDe(p.codigo);
    const dias = ent ? Math.floor((Date.now() - ent) / DIA) : null;
    const abierta = CMB.devoluciones.find(x => x.codigo === p.codigo && (x.estado === "pendiente" || x.estado === "aprobada"));
    return `
      <div class="alerta ${dias == null ? "" : dias <= PLAZO ? "bien" : "mal"}">${dias == null ? "Este pedido no tiene fecha de entrega." : `Entregado hace ${plural(dias, "día", "días")}. ${dias <= PLAZO ? "Está dentro del plazo." : `Ya pasaron los ${PLAZO} días: solo si haces una excepción.`}`}</div>
      ${abierta ? `<div class="alerta mal">Este pedido ya tiene la solicitud ${abierta.id} abierta.</div>` : ""}
      <div class="campo"><span>Tipo</span><div class="chips" role="group" aria-label="Tipo de solicitud">
        <button type="button" class="chip" data-tipo="cambio" aria-pressed="${st.tipo === "cambio"}" title="El cliente quiere otra talla">Cambio de talla</button>
        <button type="button" class="chip" data-tipo="devolucion" aria-pressed="${st.tipo === "devolucion"}" title="El cliente regresa el producto y se le devuelve el dinero">Devolución</button>
      </div></div>
      <div class="campo"><span>Artículos</span><div class="dv-arts">${p.items.map((i, k) => {
        const pr = CMB.producto(i.id);
        const m = st.marcados[k];
        const tallas = pr ? pr.tallas.filter(t => t !== i.talla) : [];
        return `<div class="dv-art${m ? " marcado" : ""}">
          <label class="casilla"><input type="checkbox" data-art="${k}" ${m ? "checked" : ""}> <span>${esc(i.nombre)}<small>${esc(i.color)}${i.talla !== "Única" ? " · talla " + esc(i.talla) : ""} · ${i.cant} × ${Q(i.precio)}</small></span></label>
          ${m ? `<div class="dv-art-campos">
            ${i.cant > 1 ? `<div class="campo"><label for="dv-c-${k}">Cantidad</label><select class="selector" id="dv-c-${k}" data-cant="${k}">${Array.from({ length: i.cant }, (_, n) => `<option ${n + 1 === m.cant ? "selected" : ""}>${n + 1}</option>`).join("")}</select></div>` : ""}
            ${st.tipo === "cambio" ? (tallas.length ? `<div class="campo"><label for="dv-t-${k}">Talla nueva</label><select class="selector" id="dv-t-${k}" data-talla="${k}"><option value="">Escoge</option>${tallas.map(t => { const hay = CMB.disponible(pr, i.color, t); return `<option value="${esc(t)}" ${m.talla === t ? "selected" : ""}>${esc(t)} · ${hay ? "hay " + hay : "sin existencia"}</option>`; }).join("")}</select><span class="error"></span></div>` : `<p class="dv-ayuda">Este producto tiene una sola talla.</p>`) : ""}
          </div>` : ""}
        </div>`;
      }).join("")}</div><span class="error" id="dv-err-art"></span></div>
      <div class="campo"><label for="dv-motivo">Motivo</label><textarea class="entrada-texto" id="dv-motivo" placeholder="Me quedó pequeña">${esc(st.motivo || "")}</textarea><span class="error"></span></div>`;
  };
  const pintarParte = () => {
    $("#dv-res", dlg).innerHTML = htmlResultados();
    $("#dv-ped", dlg).innerHTML = htmlPedido();
    $("#dv-guardar", dlg).disabled = !st.codigo;
  };
  abrir(dlg, `<h2>Nueva solicitud</h2>
    <form id="f-dv" novalidate class="dv-form">
      <div class="campo"><label for="dv-q">Buscar el pedido</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="dv-q" type="search" autocomplete="off" placeholder="Código, teléfono o nombre" data-enfoque></div></div>
      <div id="dv-res"></div>
      <div id="dv-ped" class="dv-form"></div>
      <div class="dv-acc fin"><button type="button" class="btn claro" data-cerrar title="Cerrar sin guardar">Cancelar</button><button type="submit" class="btn oscuro" id="dv-guardar" disabled title="Registra la solicitud como pendiente">Registrar solicitud</button></div>
    </form>`);
  pintarParte();
  const f = $("#f-dv", dlg);
  $("#dv-q", dlg).oninput = e => { st.q = e.target.value; $("#dv-res", dlg).innerHTML = htmlResultados(); };
  f.oninput = e => { if (e.target.id === "dv-motivo") st.motivo = e.target.value; };
  f.onchange = e => {
    const t = e.target;
    if (t.dataset.art != null) { const k = t.dataset.art; if (t.checked) st.marcados[k] = { cant: 1, talla: "" }; else delete st.marcados[k]; pintarParte(); }
    if (t.dataset.cant != null) st.marcados[t.dataset.cant].cant = Number(t.value);
    if (t.dataset.talla != null) st.marcados[t.dataset.talla].talla = t.value;
  };
  f.onclick = e => {
    const r = e.target.closest("[data-ped]");
    if (r && !r.disabled) { if (st.codigo !== r.dataset.ped) { st.codigo = r.dataset.ped; st.marcados = {}; const p = CMB.pedido(st.codigo); if (p && p.items.length === 1) st.marcados[0] = { cant: 1, talla: "" }; } pintarParte(); return; }
    const tp = e.target.closest("[data-tipo]");
    if (tp) { st.tipo = tp.dataset.tipo; pintarParte(); }
  };
  f.onsubmit = e => {
    e.preventDefault();
    const p = CMB.pedido(st.codigo);
    if (!p) return;
    const abierta = CMB.devoluciones.find(x => x.codigo === p.codigo && (x.estado === "pendiente" || x.estado === "aprobada"));
    if (abierta) { aviso(`El pedido ${p.codigo} ya tiene la solicitud ${abierta.id} abierta.`, { tipo: "mal" }); return; }
    let bien = true;
    const ks = Object.keys(st.marcados);
    $("#dv-err-art", dlg).textContent = ks.length ? "" : "Escoge al menos un artículo.";
    if (!ks.length) bien = false;
    if (st.tipo === "cambio") ks.forEach(k => {
      const pr = CMB.producto(p.items[k].id);
      const s = $(`#dv-t-${k}`, dlg);
      const falta = pr && pr.tallas.filter(t => t !== p.items[k].talla).length && !st.marcados[k].talla;
      if (s) { s.closest(".campo").classList.toggle("mal", !!falta); $(".error", s.closest(".campo")).textContent = falta ? "Escoge la talla nueva." : ""; }
      if (falta) bien = false;
    });
    if (st.tipo === "cambio" && ks.length && ks.every(k => { const pr = CMB.producto(p.items[k].id); return !pr || pr.tallas.length < 2; })) { $("#dv-err-art", dlg).textContent = "Estos artículos no tienen otra talla. Usa «Devolución»."; bien = false; }
    const motivo = ($("#dv-motivo", dlg).value || "").trim();
    const cm = $("#dv-motivo", dlg).closest(".campo");
    cm.classList.toggle("mal", !motivo);
    $(".error", cm).textContent = motivo ? "" : "Este dato hace falta.";
    if (!motivo) bien = false;
    if (!bien) return;
    const items = ks.map(k => { const i = p.items[k]; const m = st.marcados[k]; return { id: i.id, nombre: i.nombre, color: i.color, talla: i.talla, cant: Math.min(i.cant, m.cant || 1), precio: i.precio, tallaNueva: st.tipo === "cambio" ? m.talla || "" : "" }; });
    const t = Date.now();
    const obj = {
      id: siguienteId(), codigo: p.codigo, cliente: { nombre: p.cliente.nombre, tel: p.cliente.tel }, tipo: st.tipo, items,
      motivo: motivo.slice(0, 400), estado: "pendiente", reembolso: st.tipo === "devolucion" ? items.reduce((a, i) => a + i.precio * i.cant, 0) : 0,
      t, canal: "telefono", eventos: [{ e: "pendiente", t, quien: quien(), nota: "Registrada por teléfono" }]
    };
    CMB.guardarEn("devoluciones", obj, "Registró solicitud");
    cerrar(dlg);
    aviso(`Solicitud ${obj.id} registrada.`, { accion: "Abrir", fn: () => abrirDv(obj.id) });
  };
}

const fDv = { estado: "pendiente", tipo: "todos", q: "" };
let ultimaPintada = "";
P.VISTAS.devoluciones = (el, arg) => {
  if (arg && arg !== abiertoDv && CMB.devoluciones.find(x => x.id === arg)) setTimeout(() => abrirDv(arg), 0);
  const todas = CMB.devoluciones;
  const q = P.sinAcentos(fDv.q).trim(), qd = P.digitos(fDv.q);
  const lista = todas
    .filter(d => fDv.estado === "todas" || d.estado === fDv.estado)
    .filter(d => fDv.tipo === "todos" || d.tipo === fDv.tipo)
    .filter(d => !q || P.sinAcentos(d.id + " " + d.codigo + " " + d.cliente.nombre).includes(q) || (qd.length >= 3 && P.digitos(d.cliente.tel).includes(qd)))
    .sort((a, b) => b.t - a.t);
  const h = new Date();
  const mes0 = new Date(h.getFullYear(), h.getMonth(), 1).getTime();
  const finMes = d => { const ev = [...d.eventos].reverse().find(e => e.e === "completada"); return ev ? ev.t : d.t; };
  const compMes = todas.filter(d => d.estado === "completada" && finMes(d) >= mes0);
  const reemb = compMes.filter(d => d.tipo === "devolucion").reduce((a, d) => a + Number(d.reembolso || 0), 0);
  const cuenta = e => todas.filter(d => e === "todas" || d.estado === e).length;
  const clave = fDv.estado + fDv.tipo;
  const animar = clave !== ultimaPintada;
  ultimaPintada = clave;
  el.innerHTML = `<div class="dv-vista${animar ? " dv-entrada" : ""}">
    <div class="kpis"><div class="kpis-int">
      <div class="kpi ${cuenta("pendiente") ? "rosa" : ""}"><span>Por revisar</span><strong>${cuenta("pendiente")}</strong><small>Solicitudes pendientes</small></div>
      <div class="kpi"><span>Aprobadas</span><strong>${cuenta("aprobada")}</strong><small>Esperando el producto</small></div>
      <div class="kpi"><span>Completadas</span><strong>${compMes.length}</strong><small>Este mes</small></div>
      <div class="kpi oscuro"><span>Reembolsado</span><strong>${Q(reemb)}</strong><small>Este mes</small></div>
    </div></div>
    <div class="herr">
      <div class="campo"><label for="b-dv">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-dv" data-k="q" type="search" placeholder="Solicitud, pedido, cliente o teléfono" value="${esc(fDv.q)}" autocomplete="off"></div></div>
      <button class="btn oscuro" data-a="nueva" title="Registra una solicitud que el cliente pidió por teléfono">${ico("mas")} Nueva solicitud</button>
    </div>
    <div class="dv-filtros">
      <div class="chips" role="group" aria-label="Estado">${[["pendiente", "Pendientes"], ["aprobada", "Aprobadas"], ["completada", "Completadas"], ["rechazada", "Rechazadas"], ["todas", "Todas"]].map(([id, n]) => `<button class="chip" data-est="${id}" aria-pressed="${fDv.estado === id}" title="Ver solicitudes: ${n.toLowerCase()}">${n} <small>${cuenta(id)}</small></button>`).join("")}</div>
      <div class="chips" role="group" aria-label="Tipo">${[["todos", "Todos los tipos"], ["cambio", "Cambios de talla"], ["devolucion", "Devoluciones"]].map(([id, n]) => `<button class="chip" data-tip="${id}" aria-pressed="${fDv.tipo === id}" title="Filtrar por: ${n.toLowerCase()}">${n}</button>`).join("")}</div>
    </div>
    <section class="tarjeta-p">${lista.length ? `<div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Solicitud</th><th>Cliente</th><th>Tipo</th><th>Artículos</th><th>Plazo</th><th>Estado</th><th></th></tr></thead><tbody>
      ${lista.map((d, n) => `<tr class="fila-click" data-dv="${d.id}" style="--i:${Math.min(n, 8)}"><td><b>${d.id}</b><div class="peq">${d.codigo} · ${fecha(d.t)}</div></td><td>${esc(d.cliente.nombre)}<div class="peq">${esc(d.cliente.tel)}</div></td><td>${tipoN(d)}${d.tipo === "devolucion" ? `<div class="peq">${Q(d.reembolso)}</div>` : ""}</td><td class="peq dv-arts-celda">${d.items.map(i => esc(`${i.cant} × ${i.nombre} · ${i.color}${i.talla !== "Única" ? " · " + i.talla : ""}${i.tallaNueva ? " → " + i.tallaNueva : ""}`)).join("<br>")}</td><td>${chipPlazo(d)}</td><td>${chipDv(d.estado)}</td><td><button class="lapiz" aria-label="Ver ${d.id}" title="Ver el detalle de ${d.id}">${ico("ojo")}</button></td></tr>`).join("")}
    </tbody></table></div>
    <div class="lista-movil">${lista.map((d, n) => `<button class="item-m dv-item-m" data-dv="${d.id}" style="--i:${Math.min(n, 8)}" title="Ver el detalle de ${d.id}"><span><b>${d.id}</b> · ${esc(d.cliente.nombre)}<br><small>${tipoN(d)} · ${d.codigo} · ${fecha(d.t)}</small><br>${chipPlazo(d)}</span><span class="der">${chipDv(d.estado)}${d.tipo === "devolucion" ? `<br><small>${Q(d.reembolso)}</small>` : ""}</span></button>`).join("")}</div>` : `<div class="nada">${fDv.estado === "pendiente" && !q ? "No hay solicitudes pendientes." : "No hay solicitudes con ese filtro."}</div>`}</section>
  </div>`;
  const b = $("#b-dv");
  b.oninput = () => { fDv.q = b.value; const pos = b.selectionStart; P.VISTAS.devoluciones(el, arg); const nb = $("#b-dv"); nb.focus(); nb.setSelectionRange(pos, pos); };
  el.onclick = e => {
    const s = e.target.closest("[data-est]");
    const t = e.target.closest("[data-tip]");
    const r = e.target.closest("[data-dv]");
    if (s) { fDv.estado = s.dataset.est; P.VISTAS.devoluciones(el, arg); return; }
    if (t) { fDv.tipo = t.dataset.tip; P.VISTAS.devoluciones(el, arg); return; }
    if (e.target.closest("[data-a='nueva']")) { nuevaSolicitud(); return; }
    if (r) abrirDv(r.dataset.dv);
  };
};

P.INSIGNIAS.devoluciones = () => CMB.devoluciones.filter(d => d.estado === "pendiente").length;

P.TAREAS.push(() => CMB.devoluciones.filter(d => d.estado === "pendiente").sort((a, b) => a.t - b.t).map(d => ({ i: "cambio", t: `Revisar ${tipoCorto(d)} ${d.id}`, s: `${esc(d.cliente.nombre)} · ${d.codigo}`, b: "Revisar", fn: `v:devoluciones/${d.id}` })));
