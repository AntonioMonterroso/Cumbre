const P = window.PANEL;
const { $, $$, ico, esc, Q, fecha, dia, aviso, abrir, cerrar, preguntar } = P;

const DIA = 864e5;
const TARDE = 3 * DIA;
const CAMPO = "despacho";
const env = p => ({ ...(p.envio && typeof p.envio === "object" ? p.envio : {}), ...(p[CAMPO] || {}) });
const anotarEnvio = (codigo, cambios, accion) => CMB.actualizarPedido(codigo, { [CAMPO]: cambios }, accion);
const enTiendaZona = p => p.entrega.zona === "tienda";
const esContra = p => p.metodo === "contra";
const quien = () => (P.usuario && P.usuario.nombre) || "Panel";
const plural = (n, s, pl) => `${n} ${n === 1 ? s : pl}`;
const telWa = t => "502" + P.digitos(t).slice(-8);
const primerNombre = p => p.cliente.nombre.split(" ")[0];

const porEmpacar = () => CMB.pedidos.filter(p => p.estado === "pagado" || (p.estado === "recibido" && esContra(p) && env(p).confirmado));
const porDespachar = () => CMB.pedidos.filter(p => p.estado === "preparando" && !enTiendaZona(p));
const paraRecoger = () => CMB.pedidos.filter(p => enTiendaZona(p) && !["entregado", "cancelado", "vencido"].includes(p.estado));
const listosTienda = () => paraRecoger().filter(p => p.estado === "enviado");
const enCamino = () => CMB.pedidos.filter(p => p.estado === "enviado" && !enTiendaZona(p));
const porLiquidar = () => CMB.pedidos.filter(p => { const c = env(p).cobro; return c && c.forma === "efectivo" && !c.liquidado; });

const ultimoEvento = (p, e) => { const ev = [...p.eventos].reverse().find(x => x.e === e); return ev ? ev.t : null; };
const listoDesde = p => env(p).listo || ultimoEvento(p, "enviado") || p.t;
const salioDesde = p => env(p).salio || ultimoEvento(p, "enviado") || p.t;
const tarde = p => p.estado === "enviado" && Date.now() - listoDesde(p) > TARDE;
function duracion(ms) {
  const h = Math.floor(ms / 36e5);
  if (h < 1) return "menos de 1 hora";
  if (h < 24) return plural(h, "hora", "horas");
  const d = Math.floor(h / 24), r = h % 24;
  return plural(d, "día", "días") + (r && d < 4 ? " y " + plural(r, "hora", "horas") : "");
}
const lugarDe = p => enTiendaZona(p) ? "Recoge en tienda" : [p.entrega.muni, p.entrega.depto].filter(Boolean).join(", ");

const mensajerosGuardados = () => CMB.lista ? CMB.lista("mensajeros") : [];
function mensajeros() {
  const s = new Set();
  CMB.pedidos.forEach(p => { const m = (env(p).mensajero || "").trim(); if (m) s.add(m); });
  mensajerosGuardados().forEach(m => m.nombre && s.add(m.nombre));
  return [...s].sort((a, b) => a.localeCompare(b, "es"));
}

const ordenDe = p => env(p).orden != null ? env(p).orden : 1e13 + p.t;
const porOrden = (a, b) => ordenDe(a) - ordenDe(b);

const borrador = {};
const valorDe = (p, k) => borrador[p.codigo] && borrador[p.codigo][k] != null ? borrador[p.codigo][k] : (k === "guia" ? env(p).guia || p.guia || "" : env(p)[k] || "");
const pendientes = {};
function guardarBorrador(codigo) {
  clearTimeout(pendientes[codigo]);
  delete pendientes[codigo];
  const b = borrador[codigo];
  if (!b) return;
  delete borrador[codigo];
  const p = CMB.pedido(codigo);
  if (!p) return;
  const cambios = {};
  if (b.mensajero != null && b.mensajero.trim() !== (env(p).mensajero || "")) cambios.mensajero = b.mensajero.trim();
  if (b.guia != null && b.guia.trim() !== (env(p).guia || "")) cambios.guia = b.guia.trim();
  if (Object.keys(cambios).length) anotarEnvio(codigo, cambios, cambios.mensajero != null ? "Asignó mensajero" : "");
}
function guardarLuego(codigo) {
  clearTimeout(pendientes[codigo]);
  pendientes[codigo] = setTimeout(() => guardarBorrador(codigo), 350);
}

function ofrecerWa({ titulo, texto, numero, aceptar = "Mandar WhatsApp" }) {
  const url = numero ? CMB.waUrl(texto, numero) : "https://wa.me/?text=" + encodeURIComponent(texto);
  abrir($("#dialogo"), `<h2>${esc(titulo)}</h2>
    <p class="env-msj">${esc(texto)}</p>
    <div class="env-acc fin"><button type="button" class="btn claro" data-cerrar title="Cerrar sin mandar el mensaje">Ahora no</button><a class="btn" href="${esc(url)}" target="_blank" rel="noopener" data-cerrar data-enfoque title="Abre WhatsApp con este mensaje ya escrito">${ico("chat")} ${esc(aceptar)}</a></div>`);
}

function mensajeListo(p) {
  const r = CMB.ajustes.recoger || {};
  const pago = esContra(p) ? `\nPagas al recoger: ${Q(p.total)}, en efectivo${r.tarjeta ? " o con tarjeta" : ""}.` : "\nTu pedido ya está pagado.";
  return `Hola ${primerNombre(p)}, te escribimos de CUMBRE. Tu pedido ${p.codigo} ya está listo para recoger.\n\nDirección: ${r.direccion || ""}\nHorario: ${r.horario || ""}${pago}\n\nAl llegar, menciona tu código de pedido. Te esperamos.`;
}

function etiquetaCuerpo(p) {
  const contra = esContra(p);
  const tel = "+" + String(CMB.ajustes.whatsapp).replace(/^(\d{3})(\d{4})(\d{4})$/, "$1 $2 $3");
  const r = CMB.ajustes.recoger || {};
  const tienda = enTiendaZona(p);
  const para = tienda
    ? `<div class="para"><div class="et">Para</div><div class="nom">${esc(p.cliente.nombre)}</div><div class="lug">Recoge en tienda</div><div class="dir">${esc(r.direccion || "")}</div><div class="dir">Tel. ${esc(p.cliente.tel)}</div></div>`
    : `<div class="para"><div class="et">Para</div><div class="nom">${esc(p.cliente.nombre)}</div><div class="dir">${esc(p.entrega.dir)}${p.entrega.ref ? "<br>" + esc(p.entrega.ref) : ""}</div><div class="lug">${esc(p.entrega.muni)}, ${esc(p.entrega.depto)}</div><div class="dir">Tel. ${esc(p.cliente.tel)}</div></div>`;
  return `<section class="pag">
    <div class="cab"><span class="marca"><svg width="22" height="22" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span><span class="cod">${p.codigo}</span></div>
    ${para}
    ${contra ? `<div class="cobrar"><span class="et" style="margin:0;color:#0a0f1f">${tienda ? "Cobrar al recoger" : "Cobrar al entregar"}</span><b>${Q(p.total)}</b></div>` : ""}
    <div class="fila"><span><span class="et">De</span><br>CUMBRE · ${esc(tel)}</span><span style="text-align:right"><span class="et">Contenido</span><br>${P.piezasDe(p)} piezas · ${esc(P.zonaN(p.entrega.zona))}</span></div>
    <div class="barras" aria-hidden="true"></div>
  </section>`;
}
function imprimirEtiquetas(lista) {
  if (!lista.length) return;
  P.imprimir(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas ${lista.length === 1 ? lista[0].codigo : "CUMBRE"}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>
    @page{size:4in 6in;margin:0}*{box-sizing:border-box}html,body{margin:0}body{font-family:Archivo,sans-serif;color:#0a0f1f}
    .pag{width:4in;height:6in;padding:.22in;display:flex;flex-direction:column;gap:.12in;break-after:page;page-break-after:always;overflow:hidden}
    .pag:last-child{break-after:auto;page-break-after:auto}
    .cab{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0a0f1f;padding-bottom:.08in}
    .marca{display:flex;align-items:center;gap:6px;font-weight:900;font-size:18px;letter-spacing:.06em;font-stretch:125%}
    .cod{font-weight:900;font-size:20px;font-stretch:80%;letter-spacing:.04em}
    .et{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#4e5774;font-weight:700;margin-bottom:2px}
    .para{border:2px solid #0a0f1f;border-radius:8px;padding:.12in;flex:1}
    .nom{font-size:20px;font-weight:900;line-height:1.1;font-stretch:110%}.dir{font-size:14px;line-height:1.35;margin-top:4px}.lug{font-size:16px;font-weight:800;margin-top:6px;text-transform:uppercase}
    .fila{display:flex;justify-content:space-between;gap:.1in;font-size:11px}
    .cobrar{border:3px solid #0a0f1f;border-radius:8px;padding:.08in .12in;display:flex;justify-content:space-between;align-items:center}.cobrar b{font-size:22px;font-weight:900}
    .barras{height:.5in;background:repeating-linear-gradient(90deg,#0a0f1f 0 2px,transparent 2px 4px,#0a0f1f 4px 7px,transparent 7px 9px,#0a0f1f 9px 10px,transparent 10px 13px)}
  </style></head><body>${lista.map(etiquetaCuerpo).join("")}</body></html>`);
}

const estiloHoja = `@page{size:letter;margin:.5in}*{box-sizing:border-box}body{margin:0;font-family:Archivo,sans-serif;color:#0a0f1f;font-size:12px}
  .cab{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:3px solid #0a0f1f;padding-bottom:8px;margin-bottom:14px}
  .cab h1{margin:0;font-size:22px;font-weight:900;text-transform:uppercase;font-stretch:115%}.cab small{color:#4e5774}
  .marca{display:flex;align-items:center;gap:6px;font-weight:900;letter-spacing:.06em;font-stretch:125%}
  table{width:100%;border-collapse:collapse}th{text-align:left;font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#4e5774;border-bottom:1.5px solid #0a0f1f;padding:6px}
  td{padding:8px 6px;border-bottom:1px solid #d6dbeb;vertical-align:top}.der{text-align:right;white-space:nowrap}.caja{width:16px;height:16px;border:1.5px solid #0a0f1f;border-radius:3px;display:inline-block}
  .peq{color:#4e5774;font-size:10.5px}.tot{margin-top:14px;display:flex;justify-content:flex-end;gap:16px;font-size:15px;font-weight:900}
  h2{font-size:12px;letter-spacing:.12em;text-transform:uppercase;margin:20px 0 6px}.firma{height:28px;border-bottom:1px solid #9aa6c4;min-width:110px}
  tr{break-inside:avoid}`;
const marcaHoja = `<span class="marca"><svg width="20" height="20" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span>`;
const docHoja = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>${estiloHoja}</style></head><body>${cuerpo}</body></html>`;

function recoleccion(lista) {
  const m = new Map();
  for (const p of lista) p.items.forEach(i => {
    const k = i.id + "|" + i.color + "|" + i.talla;
    const r = m.get(k) || { id: i.id, nombre: i.nombre, color: i.color, talla: i.talla, cant: 0, pedidos: [] };
    r.cant += i.cant;
    if (!r.pedidos.includes(p.codigo)) r.pedidos.push(p.codigo);
    m.set(k, r);
  });
  return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || a.color.localeCompare(b.color, "es") || String(a.talla).localeCompare(String(b.talla), "es", { numeric: true }));
}
function imprimirRecoleccion(lista) {
  const filas = recoleccion(lista);
  const piezas = filas.reduce((a, r) => a + r.cant, 0);
  P.imprimir(docHoja("Lista de recolección", `
    <div class="cab"><div>${marcaHoja}<h1>Lista de recolección</h1></div><small>${esc(fecha(Date.now(), true))} · ${plural(lista.length, "pedido", "pedidos")} · ${plural(piezas, "pieza", "piezas")}</small></div>
    <table><thead><tr><th></th><th>Producto</th><th>Color</th><th>Talla</th><th class="der">Cantidad</th><th>Pedidos</th></tr></thead><tbody>
      ${filas.map(r => `<tr><td><span class="caja"></span></td><td><b>${esc(r.nombre)}</b></td><td>${esc(r.color)}</td><td>${esc(r.talla)}</td><td class="der"><b style="font-size:15px">${r.cant}</b></td><td class="peq">${r.pedidos.join(", ")}</td></tr>`).join("")}
    </tbody></table>
    <h2>Por pedido</h2>
    <table><thead><tr><th></th><th>Pedido</th><th>Cliente</th><th>Artículos</th><th>Entrega</th></tr></thead><tbody>
      ${lista.map(p => `<tr><td><span class="caja"></span></td><td><b>${p.codigo}</b>${esContra(p) ? `<div class="peq">Contra entrega · ${Q(p.total)}</div>` : ""}</td><td>${esc(p.cliente.nombre)}</td><td>${p.items.map(i => `${i.cant} × ${esc(i.nombre)} · ${esc(i.color)}${i.talla !== "Única" ? " · " + esc(i.talla) : ""}`).join("<br>")}</td><td class="peq">${esc(lugarDe(p))}</td></tr>`).join("")}
    </tbody></table>`));
}

function rutaDe(nombre) {
  return CMB.pedidos.filter(p => !enTiendaZona(p) && (p.estado === "preparando" || p.estado === "enviado") && (env(p).mensajero || "").trim() === nombre).sort(porOrden);
}
function imprimirRuta(nombre) {
  const l = rutaDe(nombre);
  if (!l.length) return aviso(`${esc(nombre)} no tiene pedidos asignados.`, { tipo: "mal" });
  const cobrar = l.filter(esContra).reduce((a, p) => a + p.total, 0);
  P.imprimir(docHoja("Hoja de ruta " + nombre, `
    <div class="cab"><div>${marcaHoja}<h1>Hoja de ruta · ${esc(nombre)}</h1></div><small>${esc(fecha(Date.now(), true))} · ${plural(l.length, "entrega", "entregas")}</small></div>
    <table><thead><tr><th>#</th><th>Pedido</th><th>Cliente</th><th>Dirección</th><th class="der">Cobrar</th><th>Recibió</th></tr></thead><tbody>
      ${l.map((p, i) => `<tr><td><b>${i + 1}</b></td><td><b>${p.codigo}</b>${valorDe(p, "guia") ? `<div class="peq">Guía ${esc(valorDe(p, "guia"))}</div>` : ""}<div class="peq">${plural(P.piezasDe(p), "pieza", "piezas")}</div></td><td>${esc(p.cliente.nombre)}<div class="peq">Tel. ${esc(p.cliente.tel)}</div></td><td>${esc(p.entrega.dir)}${p.entrega.ref ? `<div class="peq">${esc(p.entrega.ref)}</div>` : ""}<div><b>${esc(p.entrega.muni)}, ${esc(p.entrega.depto)}</b></div></td><td class="der">${esContra(p) ? `<b>${Q(p.total)}</b>` : `<span class="peq">Ya pagado</span>`}</td><td><div class="firma"></div></td></tr>`).join("")}
    </tbody></table>
    <div class="tot"><span>Total a cobrar en efectivo</span><span>${Q(cobrar)}</span></div>`));
}
async function waRuta(nombre) {
  const l = rutaDe(nombre);
  if (!l.length) return aviso(`${esc(nombre)} no tiene pedidos asignados.`, { tipo: "mal" });
  const cobrar = l.filter(esContra).reduce((a, p) => a + p.total, 0);
  const texto = `Hola ${nombre}, esta es tu ruta de CUMBRE del ${dia(Date.now())}:\n\n` + l.map((p, i) => `${i + 1}. ${p.codigo} · ${p.cliente.nombre} · Tel. ${p.cliente.tel}\n${p.entrega.dir}${p.entrega.ref ? " (" + p.entrega.ref + ")" : ""}, ${p.entrega.muni}, ${p.entrega.depto}\n${esContra(p) ? "Cobrar " + Q(p.total) + " en efectivo" : "Ya pagado, no se cobra"}`).join("\n\n") + `\n\nTotal a cobrar: ${Q(cobrar)}. Gracias.`;
  let m = mensajerosGuardados().find(x => x.nombre === nombre);
  if (!m || !m.tel) {
    const r = await preguntar({ titulo: `WhatsApp de ${nombre}`, texto: "Escribe su número una sola vez y queda guardado para las próximas rutas. Si lo dejas vacío, WhatsApp te deja escoger el contacto.", campos: [{ id: "tel", label: "Teléfono (8 dígitos)", ph: "5555 1234", valor: m ? m.tel : "" }], aceptar: "Seguir" });
    if (!r) return;
    const d = P.digitos(r.tel);
    if (d.length >= 8) m = CMB.guardarEn("mensajeros", { ...(m || {}), id: m ? m.id : "ms" + Date.now().toString(36), nombre, tel: d.slice(-8) }, "Guardó teléfono de mensajero");
  }
  ofrecerWa({ titulo: `Ruta de ${nombre}`, texto, numero: m && m.tel ? "502" + m.tel : "", aceptar: "Mandar ruta" });
}

const fEnv = { q: "" };
const sel = new Set();
let ultimaPestana = "";
const PESTANAS = [
  { id: "empacar", n: "Por empacar", l: porEmpacar },
  { id: "despachar", n: "Por despachar", l: porDespachar },
  { id: "tienda", n: "Para recoger en tienda", l: paraRecoger },
  { id: "camino", n: "En camino", l: enCamino },
  { id: "liquidar", n: "Contra entrega por liquidar", l: porLiquidar }
];
function coincide(p) {
  const q = P.sinAcentos(fEnv.q).trim(), qd = P.digitos(fEnv.q);
  if (!q) return true;
  const t = P.sinAcentos([p.codigo, p.cliente.nombre, env(p).mensajero, p.entrega.muni, ...p.items.map(i => i.nombre)].join(" "));
  return t.includes(q) || (qd.length >= 3 && P.digitos(p.cliente.tel).includes(qd));
}

function chipDe(p) {
  if (enTiendaZona(p) && p.estado === "enviado") return `<span class="estado enviado">Listo en mostrador</span>`;
  if (esContra(p) && p.estado === "recibido" && env(p).confirmado) return `<span class="estado pagado">Confirmado</span>`;
  return P.chipPed(p);
}
const chipCobrar = (p, txt) => esContra(p) ? `<span class="env-cobrar" title="Contra entrega">${ico("billete")} ${txt || (enTiendaZona(p) ? "Paga al recoger" : "Cobrar")} ${Q(p.total)}</span>` : "";
const cabPed = (p, extra = "") => `<div class="env-cab"><button class="env-cod" data-ver="${p.codigo}" title="Abrir el pedido ${p.codigo}">${p.codigo}</button>${chipDe(p)}${chipCobrar(p)}${extra}</div>
  <div class="env-quien"><b>${esc(p.cliente.nombre)}</b><span>${esc(p.cliente.tel)} · ${esc(lugarDe(p))}</span></div>`;

function htmlEmpacar(lista) {
  const elegidos = lista.filter(p => sel.has(p.codigo));
  const base = elegidos.length ? elegidos : lista;
  const filas = recoleccion(base);
  const piezas = filas.reduce((a, r) => a + r.cant, 0);
  const todos = lista.length && elegidos.length === lista.length;
  return `
    <div class="env-barra">
      <p>${lista.length ? `${plural(lista.length, "pedido", "pedidos")} por empacar${elegidos.length ? ` · <b>${elegidos.length} seleccionados</b>` : ""}` : "No hay pedidos por empacar."}</p>
      <div class="env-acc">
        <button class="btn claro chico" data-a="sel-todos" ${lista.length ? "" : "disabled"} title="${todos ? "Quitar la selección de todos los pedidos" : "Seleccionar todos los pedidos de la lista"}">${todos ? "Quitar selección" : "Seleccionar todos"}</button>
        <button class="btn salida chico" data-a="imp-reco" ${lista.length ? "" : "disabled"} title="Imprime la lista de recolección de ${elegidos.length ? "los pedidos seleccionados" : "todos los pedidos por empacar"}">${ico("imprimir")} Imprimir lista de recolección</button>
        <button class="btn salida chico" data-a="imp-etq" ${elegidos.length ? "" : "disabled"} title="${elegidos.length ? "Imprime una etiqueta 4×6 por cada pedido seleccionado" : "Selecciona al menos un pedido para imprimir sus etiquetas"}">${ico("imprimir")} Imprimir etiquetas</button>
      </div>
    </div>
    ${lista.length ? `<section class="tarjeta-p env-reco-t">
      <h2>Lista de recolección <small>${elegidos.length ? "De los seleccionados" : "De todos"} · ${plural(piezas, "pieza", "piezas")}</small></h2>
      <ul class="env-reco">${filas.map(r => { const pr = CMB.producto(r.id); return `<li><img src="${P.img(pr, r.color, 120)}" alt="" loading="lazy"><span><b>${esc(r.nombre)}</b><small>${esc(r.color)}${r.talla !== "Única" ? " · Talla " + esc(r.talla) : ""} · ${r.pedidos.join(", ")}</small></span><strong title="Cantidad a sacar de bodega">${r.cant}</strong></li>`; }).join("")}</ul>
    </section>` : ""}
    <div class="env-lista">${lista.map((p, n) => {
      const tengo = env(p).tengo || [];
      const listos = p.items.filter((_, i) => tengo.includes(i)).length;
      const completo = listos === p.items.length;
      return `<article class="env-ped${sel.has(p.codigo) ? " elegido" : ""}" style="--i:${Math.min(n, 8)}">
        <label class="casilla env-sel"><input type="checkbox" data-sel="${p.codigo}" ${sel.has(p.codigo) ? "checked" : ""}> Seleccionar</label>
        ${cabPed(p)}
        <ul class="env-items">${p.items.map((i, k) => { const pr = CMB.producto(i.id); return `<li><label class="env-item"><input type="checkbox" data-tengo="${p.codigo}" data-k-i="${k}" ${tengo.includes(k) ? "checked" : ""} aria-label="Ya lo tengo: ${esc(i.nombre)} ${esc(i.color)} ${esc(i.talla)}"><img src="${P.img(pr, i.color, 120)}" alt="" loading="lazy"><span><b>${esc(i.nombre)}</b><small>${esc(i.color)}${i.talla !== "Única" ? " · " + esc(i.talla) : ""}</small></span><strong>× ${i.cant}</strong></label></li>`; }).join("")}</ul>
        <div class="env-pie">
          <span class="env-avance${completo ? " listo" : ""}">${completo ? ico("check") + " Todo listo" : `Ya tengo ${listos} de ${p.items.length}`}</span>
          <div class="env-acc">
            ${completo ? "" : `<button class="btn claro chico" data-a="todo" data-c="${p.codigo}" title="Marca todos los artículos de ${p.codigo} como ya recogidos">Ya tengo todo</button>`}
            <button class="btn ${completo ? "" : "claro"} chico" data-a="empacado" data-c="${p.codigo}" ${completo ? "" : "disabled"} title="${completo ? `Pasa ${p.codigo} a «Preparando» y lo manda a ${enTiendaZona(p) ? "«Para recoger en tienda»" : "«Por despachar»"}` : "Marca primero todos los artículos con «Ya lo tengo»"}">${ico("check")} Empacado</button>
          </div>
        </div>
      </article>`;
    }).join("")}</div>`;
}

function htmlDespachar(lista) {
  if (!lista.length) return `<div class="nada">No hay pedidos por despachar. Cuando empaques uno a domicilio, aparece aquí.</div>`;
  const zonas = CMB.ajustes.zonas.filter(z => z.id !== "tienda");
  const grupos = zonas.map(z => ({ z, l: lista.filter(p => p.entrega.zona === z.id).sort(porOrden) })).filter(g => g.l.length);
  const otros = lista.filter(p => !zonas.some(z => z.id === p.entrega.zona));
  if (otros.length) grupos.push({ z: { id: "otra", nombre: "Otra zona" }, l: otros.sort(porOrden) });
  const ms = mensajeros();
  const conRuta = ms.filter(m => rutaDe(m).length);
  let n = 0;
  return `
    <datalist id="env-mensajeros">${ms.map(m => `<option value="${esc(m)}">`).join("")}</datalist>
    ${conRuta.length ? `<section class="tarjeta-p"><h2>Rutas por mensajero</h2><ul class="env-rutas">${conRuta.map(m => { const l = rutaDe(m); const c = l.filter(esContra).reduce((a, p) => a + p.total, 0); return `<li><span><b>${esc(m)}</b><small>${plural(l.length, "entrega", "entregas")}${c ? " · cobrar " + Q(c) : ""}</small></span><div class="env-acc"><button class="btn salida chico" data-a="hoja" data-m="${esc(m)}" title="Imprime la hoja de ruta de ${esc(m)}, en orden y con lo que hay que cobrar">${ico("imprimir")} Hoja de ruta</button><button class="btn claro chico" data-a="wa-ruta" data-m="${esc(m)}" title="Manda la ruta de ${esc(m)} por WhatsApp">${ico("chat")} Mandar ruta por WhatsApp</button></div></li>`; }).join("")}</ul></section>` : ""}
    ${grupos.map(g => `<section class="env-grupo">
      <h2 class="env-grupo-t">${esc(g.z.nombre)} <small>${plural(g.l.length, "pedido", "pedidos")}</small></h2>
      <div class="env-lista">${g.l.map((p, i) => `<article class="env-ped" style="--i:${Math.min(n++, 8)}">
        <div class="env-orden">
          <span class="env-num" title="Lugar en la ruta">${i + 1}</span>
          <button class="btn-icono" data-a="subir" data-c="${p.codigo}" ${i === 0 ? "disabled" : ""} aria-label="Subir ${p.codigo} en la ruta" title="Subir en la ruta">${ico("flecha-arriba")}</button>
          <button class="btn-icono" data-a="bajar" data-c="${p.codigo}" ${i === g.l.length - 1 ? "disabled" : ""} aria-label="Bajar ${p.codigo} en la ruta" title="Bajar en la ruta">${ico("flecha-abajo")}</button>
        </div>
        ${cabPed(p)}
        <p class="env-dir">${esc(p.entrega.dir)}${p.entrega.ref ? `<small>${esc(p.entrega.ref)}</small>` : ""}</p>
        ${(env(p).intentos || []).length ? `<div class="alerta mal">No se pudo entregar: ${esc(env(p).intentos.slice(-1)[0].nota)}</div>` : ""}
        <div class="env-campos">
          <div class="campo"><label for="m-${p.codigo}">Mensajero o empresa</label><input class="entrada-texto" id="m-${p.codigo}" data-k="men" data-c="${p.codigo}" list="env-mensajeros" value="${esc(valorDe(p, "mensajero"))}" placeholder="Escribe o escoge" autocomplete="off"></div>
          <div class="campo"><label for="g-${p.codigo}">Número de guía</label><input class="entrada-texto" id="g-${p.codigo}" data-k="guia" data-c="${p.codigo}" value="${esc(valorDe(p, "guia"))}" placeholder="Opcional" autocomplete="off"></div>
        </div>
        <div class="env-acc">
          <button class="btn chico" data-a="salio" data-c="${p.codigo}" title="Pasa ${p.codigo} a «En camino» con su guía">${ico("camion")} Salió a ruta</button>
          <button class="btn claro chico" data-a="etq" data-c="${p.codigo}" title="Imprime la etiqueta 4×6 de ${p.codigo}">${ico("imprimir")} Etiqueta</button>
        </div>
      </article>`).join("")}</div>
    </section>`).join("")}`;
}

function htmlTienda(lista) {
  const r = CMB.ajustes.recoger || {};
  const fase = p => {
    if (p.estado === "enviado") return "listo";
    if (["pagado", "preparando"].includes(p.estado) || (esContra(p) && p.estado === "recibido")) return "preparar";
    return "pago";
  };
  const orden = { listo: 0, preparar: 1, pago: 2 };
  lista = [...lista].sort((a, b) => orden[fase(a)] - orden[fase(b)] || (fase(a) === "listo" ? listoDesde(a) - listoDesde(b) : a.t - b.t));
  return `
    <section class="tarjeta-p env-tienda-info">
      <span class="ic">${ico("tiendita")}</span>
      <div><b>${esc(r.direccion || "Falta la dirección de la tienda en Ajustes")}</b><small>${esc(r.horario || "")}${r.tarjeta ? " · Se acepta efectivo o tarjeta" : " · Solo efectivo"}</small></div>
    </section>
    ${lista.length ? `<div class="env-lista">${lista.map((p, n) => {
      const f = fase(p);
      const espera = f === "listo" ? Date.now() - listoDesde(p) : 0;
      const estado = f === "listo" ? `<span class="env-espera${tarde(p) ? " tarde" : ""}">${ico("reloj")} Esperando hace ${duracion(espera)}</span>`
        : f === "preparar" ? `<span class="env-nota">${p.estado === "preparando" ? "Empacado" : "Falta empacar"}</span>`
        : `<span class="env-nota">Esperando el pago</span>`;
      return `<article class="env-ped${tarde(p) ? " tarde" : ""}" style="--i:${Math.min(n, 8)}">
        ${cabPed(p)}
        <div class="env-fila">${estado}<span class="env-nota">${plural(P.piezasDe(p), "pieza", "piezas")}</span></div>
        <div class="env-acc">
          ${f === "preparar" ? `<button class="btn chico" data-a="listo" data-c="${p.codigo}" title="Marca ${p.codigo} como listo en mostrador y ofrece avisar al cliente">${ico("check")} Listo para recoger</button>` : ""}
          ${f !== "pago" ? `<button class="btn ${f === "listo" ? "" : "claro"} chico" data-a="entregado-t" data-c="${p.codigo}" title="Registra quién recogió ${p.codigo}${esContra(p) ? " y cómo pagó" : ""}">${ico("tiendita")} Entregado en tienda</button>` : ""}
          ${f === "listo" ? `<button class="btn claro chico" data-a="wa-listo" data-c="${p.codigo}" title="Recuerda al cliente que su pedido está listo">${ico("chat")} Recordar por WhatsApp</button>` : ""}
          ${f === "pago" ? `<button class="btn claro chico" data-ver="${p.codigo}" title="Abrir ${p.codigo} para revisar su pago">${ico("ojo")} Ver pedido</button>` : ""}
        </div>
      </article>`;
    }).join("")}</div>` : `<div class="nada">No hay pedidos para recoger en tienda.</div>`}`;
}

function htmlCamino(lista) {
  if (!lista.length) return `<div class="nada">No hay pedidos en camino.</div>`;
  const nombres = [...new Set(lista.map(p => (env(p).mensajero || "").trim()))].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b, "es"));
  let n = 0;
  return nombres.map(m => {
    const l = lista.filter(p => (env(p).mensajero || "").trim() === m).sort(porOrden);
    const c = l.filter(esContra).reduce((a, p) => a + p.total, 0);
    return `<section class="env-grupo">
      <h2 class="env-grupo-t">${m ? esc(m) : "Sin mensajero"} <small>${plural(l.length, "pedido", "pedidos")}${c ? " · cobrar " + Q(c) : ""}</small>${m ? `<span class="env-acc"><button class="btn salida chico" data-a="hoja" data-m="${esc(m)}" title="Imprime la hoja de ruta de ${esc(m)}">${ico("imprimir")} Hoja de ruta</button></span>` : ""}</h2>
      <div class="env-lista">${l.map(p => {
        const ruta = Date.now() - salioDesde(p);
        const intentos = env(p).intentos || [];
        return `<article class="env-ped${ruta > 2 * DIA ? " tarde" : ""}" style="--i:${Math.min(n++, 8)}">
          ${cabPed(p)}
          <p class="env-dir">${esc(p.entrega.dir)}</p>
          <div class="env-fila"><span class="env-espera${ruta > 2 * DIA ? " tarde" : ""}">${ico("reloj")} En ruta hace ${duracion(ruta)}</span>${p.guia ? `<span class="env-nota">Guía ${esc(p.guia)}</span>` : ""}</div>
          ${intentos.length ? `<div class="alerta">${plural(intentos.length, "intento fallido", "intentos fallidos")}. Último: ${esc(intentos.slice(-1)[0].nota)} (${fecha(intentos.slice(-1)[0].t)})</div>` : ""}
          <div class="env-acc">
            <button class="btn chico" data-a="entregado" data-c="${p.codigo}" title="${esContra(p) ? "Registra lo cobrado y" : ""} pasa ${p.codigo} a «Entregado»">${ico("check")} Entregado</button>
            <button class="btn claro chico" data-a="fallo" data-c="${p.codigo}" title="Anota por qué no se pudo entregar ${p.codigo}">No se pudo entregar</button>
            <a class="btn claro chico" href="${esc(CMB.waUrl(CMB.textoMensaje("enviado", p), telWa(p.cliente.tel)))}" target="_blank" rel="noopener" title="Escribe al cliente por WhatsApp">${ico("chat")} WhatsApp</a>
          </div>
        </article>`;
      }).join("")}</div>
    </section>`;
  }).join("");
}

function htmlLiquidar(lista) {
  if (!lista.length) return `<div class="nada">No hay efectivo pendiente. Todo lo cobrado contra entrega ya se entregó.</div>`;
  const nombres = [...new Set(lista.map(p => env(p).cobro.quien || "Sin nombre"))].sort((a, b) => a.localeCompare(b, "es"));
  const total = lista.reduce((a, p) => a + Number(env(p).cobro.monto || 0), 0);
  return `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Efectivo por recibir</span><strong>${Q(total)}</strong><small>${plural(lista.length, "pedido", "pedidos")}</small></div>
      <div class="kpi"><span>Mensajeros</span><strong>${nombres.length}</strong><small>Con efectivo en mano</small></div>
    </div></div>
    <div class="env-lista">${nombres.map((m, n) => {
      const l = lista.filter(p => (env(p).cobro.quien || "Sin nombre") === m).sort((a, b) => env(a).cobro.t - env(b).cobro.t);
      const t = l.reduce((a, p) => a + Number(env(p).cobro.monto || 0), 0);
      return `<article class="env-ped" style="--i:${Math.min(n, 8)}">
        <div class="env-cab"><b class="env-men">${esc(m)}</b><span class="env-cobrar">${Q(t)}</span></div>
        <ul class="env-cobros">${l.map(p => `<li><button class="env-cod" data-ver="${p.codigo}" title="Abrir el pedido ${p.codigo}">${p.codigo}</button><span>${esc(p.cliente.nombre)}<small>${fecha(env(p).cobro.t)}</small></span><b>${Q(env(p).cobro.monto)}</b></li>`).join("")}</ul>
        <button class="btn oscuro" data-a="liquidar" data-m="${esc(m)}" title="Marca como recibido todo el efectivo que tiene ${esc(m)}">${ico("billete")} Recibí el efectivo de ${esc(m)}</button>
      </article>`;
    }).join("")}</div>`;
}

P.VISTAS.envios = (el, arg) => {
  const pest = PESTANAS.find(t => t.id === arg) || PESTANAS.find(t => t.id === P.leer("cumbre.env.tab", "empacar")) || PESTANAS[0];
  P.guardar("cumbre.env.tab", pest.id);
  const animar = ultimaPestana !== pest.id;
  ultimaPestana = pest.id;
  const todos = pest.l();
  const lista = todos.filter(coincide).sort((a, b) => a.t - b.t);
  const presentes = new Set(porEmpacar().map(p => p.codigo));
  [...sel].forEach(c => { if (!presentes.has(c)) sel.delete(c); });
  const cuenta = { empacar: porEmpacar().length, despachar: porDespachar().length, tienda: paraRecoger().length, camino: enCamino().length, liquidar: porLiquidar().length };
  const alerta = { empacar: cuenta.empacar, despachar: cuenta.despachar, tienda: listosTienda().filter(tarde).length, liquidar: cuenta.liquidar };
  const cuerpo = { empacar: htmlEmpacar, despachar: htmlDespachar, tienda: htmlTienda, camino: htmlCamino, liquidar: htmlLiquidar }[pest.id](lista);
  el.innerHTML = `<div class="env-vista${animar ? " env-entrada" : ""}">
    <div class="herr">
      <div class="campo"><label for="b-env">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-env" data-k="q" type="search" placeholder="Código, cliente, teléfono, producto o mensajero" value="${esc(fEnv.q)}" autocomplete="off"></div></div>
    </div>
    <div class="chips env-pestanas" role="group" aria-label="Etapas del envío">${PESTANAS.map(t => `<a class="chip${alerta[t.id] && t.id !== pest.id ? " pide" : ""}" href="#/envios/${t.id}" aria-pressed="${t.id === pest.id}" title="Ver ${t.n.toLowerCase()}">${t.n} <small>${cuenta[t.id]}</small></a>`).join("")}</div>
    ${fEnv.q && todos.length !== lista.length ? `<p class="env-filtro">Mostrando ${lista.length} de ${todos.length}. <button class="btn claro chico" data-a="limpiar" title="Quitar el texto del buscador">Quitar búsqueda</button></p>` : ""}
    ${cuerpo}
  </div>`;

  const b = $("#b-env");
  b.oninput = () => { fEnv.q = b.value; const pos = b.selectionStart; P.VISTAS.envios(el, arg); const nb = $("#b-env"); nb.focus(); nb.setSelectionRange(pos, pos); };

  el.oninput = e => {
    const i = e.target.closest("input[data-k='men'], input[data-k='guia']");
    if (!i) return;
    const c = i.dataset.c;
    borrador[c] = { ...(borrador[c] || {}), [i.dataset.k === "men" ? "mensajero" : "guia"]: i.value };
  };
  el.onchange = e => {
    const i = e.target;
    if (i.matches("input[data-k='men'], input[data-k='guia']")) { guardarLuego(i.dataset.c); return; }
    if (i.matches("[data-sel]")) {
      if (i.checked) sel.add(i.dataset.sel); else sel.delete(i.dataset.sel);
      P.VISTAS.envios(el, arg);
      return;
    }
    if (i.matches("[data-tengo]")) {
      const p = CMB.pedido(i.dataset.tengo);
      if (!p) return;
      const k = Number(i.dataset.kI);
      const s = new Set(env(p).tengo || []);
      if (i.checked) s.add(k); else s.delete(k);
      anotarEnvio(p.codigo, { tengo: [...s].sort((a, b) => a - b) });
    }
  };
  el.onclick = async e => {
    const v = e.target.closest("[data-ver]");
    if (v) { P.abrirPedido(v.dataset.ver); return; }
    const btn = e.target.closest("[data-a]");
    if (!btn || btn.disabled) return;
    const a = btn.dataset.a, c = btn.dataset.c, m = btn.dataset.m;
    if (c) guardarBorrador(c);
    const p = c ? CMB.pedido(c) : null;
    if (a === "limpiar") { fEnv.q = ""; P.VISTAS.envios(el, arg); return; }
    if (a === "sel-todos") {
      const l = porEmpacar().filter(coincide);
      if (l.every(x => sel.has(x.codigo))) l.forEach(x => sel.delete(x.codigo)); else l.forEach(x => sel.add(x.codigo));
      P.VISTAS.envios(el, arg);
      return;
    }
    if (a === "imp-reco") { const l = porEmpacar().filter(coincide); const s = l.filter(x => sel.has(x.codigo)); imprimirRecoleccion(s.length ? s : l); return; }
    if (a === "imp-etq") { imprimirEtiquetas(porEmpacar().filter(x => sel.has(x.codigo))); return; }
    if (a === "etq" && p) { imprimirEtiquetas([p]); return; }
    if (a === "hoja") { imprimirRuta(m); return; }
    if (a === "wa-ruta") { waRuta(m); return; }
    if (!p && a !== "liquidar") return;
    if (a === "todo") { anotarEnvio(c, { tengo: p.items.map((_, i) => i) }); return; }
    if (a === "empacado") {
      anotarEnvio(c, { empacado: Date.now() });
      CMB.cambiarEstado(c, "preparando", { nota: "Empacado" });
      sel.delete(c);
      if (enTiendaZona(p)) aviso(`${c} empacado. Ya aparece en «Para recoger en tienda».`, { accion: "Marcar listo", fn: () => marcarListo(c) });
      else aviso(`${c} empacado. Ya aparece en «Por despachar».`);
      return;
    }
    if (a === "subir" || a === "bajar") { mover(p, a === "subir" ? -1 : 1); return; }
    if (a === "salio") {
      const men = (env(p).mensajero || "").trim();
      const guia = (env(p).guia || p.guia || "").trim();
      if (!men) { aviso(`Escribe primero el mensajero o la empresa de ${c}.`, { tipo: "mal" }); const i = $(`#m-${c}`); i && i.focus(); return; }
      anotarEnvio(c, { salio: Date.now(), mensajero: men, guia });
      CMB.cambiarEstado(c, "enviado", { guia, nota: "Salió con " + men });
      aviso(`${c} salió a ruta con ${esc(men)}.`, { accion: "Avisar al cliente", fn: () => open(CMB.waUrl(CMB.textoMensaje("enviado", CMB.pedido(c)), telWa(p.cliente.tel)), "_blank") });
      return;
    }
    if (a === "listo") { marcarListo(c); return; }
    if (a === "wa-listo") { ofrecerWa({ titulo: `Recordar a ${primerNombre(p)}`, texto: mensajeListo(p), numero: telWa(p.cliente.tel) }); return; }
    if (a === "entregado-t") { entregarTienda(c); return; }
    if (a === "entregado") { entregarDomicilio(c); return; }
    if (a === "fallo") { noEntregado(c); return; }
    if (a === "liquidar") { liquidar(m); return; }
  };
};

function mover(p, d) {
  const l = porDespachar().filter(x => x.entrega.zona === p.entrega.zona).sort(porOrden);
  const i = l.findIndex(x => x.codigo === p.codigo);
  const j = i + d;
  if (i < 0 || j < 0 || j >= l.length) return;
  let claves = l.map(ordenDe);
  if (new Set(claves).size !== claves.length) claves = l.map((_, k) => Date.now() + k);
  [l[i], l[j]] = [l[j], l[i]];
  const cambios = l.map((x, k) => [x, claves[k]]).filter(([x, k]) => env(x).orden !== k);
  cambios.forEach(([x, k], n) => anotarEnvio(x.codigo, { orden: k }, n === cambios.length - 1 ? "Ordenó la ruta" : ""));
}

function marcarListo(c) {
  const p = CMB.pedido(c);
  if (!p) return;
  anotarEnvio(c, { listo: Date.now() });
  CMB.cambiarEstado(c, "enviado", { nota: "Listo para recoger en tienda" });
  ofrecerWa({ titulo: `${c} listo en mostrador`, texto: mensajeListo(CMB.pedido(c)), numero: telWa(p.cliente.tel), aceptar: "Avisar al cliente" });
}

const aNumero = s => { const n = Number(String(s || "").replace(/[^\d.,]/g, "").replace(/,(?=\d{3}\b)/g, "").replace(",", ".")); return isFinite(n) ? Math.round(n * 100) / 100 : NaN; };

async function entregarTienda(c) {
  const p = CMB.pedido(c);
  if (!p) return;
  const contra = esContra(p);
  const r = CMB.ajustes.recoger || {};
  const campos = [{ id: "quien", label: "Quién recogió", valor: p.cliente.nombre, requerido: true }];
  if (contra) {
    campos.push({ id: "forma", label: "Cómo pagó", tipo: "select", opciones: r.tarjeta ? ["Efectivo", "Tarjeta"] : ["Efectivo"], valor: "Efectivo" });
    campos.push({ id: "monto", label: "Monto cobrado (Q)", valor: String(p.total), requerido: true });
  }
  const v = await preguntar({ titulo: `Entregar ${c} en tienda`, texto: contra ? `Es contra entrega: el cliente paga ${Q(p.total)} al recoger.` : "El pedido ya está pagado.", campos, aceptar: "Entregado" });
  if (!v) return;
  const cambios = { recogio: v.quien, entregadoEn: "tienda" };
  let nota = "Recogió " + v.quien;
  if (contra) {
    const monto = aNumero(v.monto);
    if (!(monto > 0)) { aviso("El monto cobrado no es válido. Intenta otra vez.", { tipo: "mal" }); return; }
    const forma = v.forma === "Tarjeta" ? "tarjeta" : "efectivo";
    const t = Date.now();
    cambios.cobro = { monto, forma, t, quien: quien(), lugar: "tienda", liquidado: t };
    nota += ` · pagó ${Q(monto)} con ${forma}`;
    if (Math.abs(monto - p.total) >= 0.01) aviso(`Ojo: se cobró ${Q(monto)} y el pedido era de ${Q(p.total)}.`, { tipo: "mal", ms: 7000 });
  }
  anotarEnvio(c, cambios);
  CMB.cambiarEstado(c, "entregado", { nota });
  aviso(`${c} entregado en tienda.`);
}

async function entregarDomicilio(c) {
  const p = CMB.pedido(c);
  if (!p) return;
  const men = (env(p).mensajero || "").trim();
  if (!esContra(p)) {
    CMB.cambiarEstado(c, "entregado", { nota: men ? "Entregó " + men : "" });
    aviso(`${c} entregado.`);
    return;
  }
  const v = await preguntar({ titulo: `Entregar ${c}`, texto: `Contra entrega: había que cobrar ${Q(p.total)} en efectivo. El dinero queda a cargo de ${esc(men || "quien lo entregó")} hasta que lo liquide.`, campos: [{ id: "monto", label: "Monto cobrado (Q)", valor: String(p.total), requerido: true }, ...(men ? [] : [{ id: "men", label: "Quién cobró", valor: quien(), requerido: true }])], aceptar: "Entregado y cobrado" });
  if (!v) return;
  const monto = aNumero(v.monto);
  if (!(monto >= 0) || isNaN(monto)) { aviso("El monto cobrado no es válido. Intenta otra vez.", { tipo: "mal" }); return; }
  const cobrador = men || v.men;
  anotarEnvio(c, { cobro: { monto, forma: "efectivo", t: Date.now(), quien: cobrador } });
  CMB.cambiarEstado(c, "entregado", { nota: `Cobró ${Q(monto)} ${cobrador}` });
  aviso(`${c} entregado. ${Q(monto)} quedan por liquidar con ${esc(cobrador)}.`);
}

async function noEntregado(c) {
  const p = CMB.pedido(c);
  if (!p) return;
  const OP = ["Regresarlo a «Por despachar»", "Dejarlo en camino para otro intento"];
  const v = await preguntar({ titulo: `No se pudo entregar ${c}`, texto: "La nota queda en el historial de intentos del pedido.", campos: [{ id: "nota", label: "Qué pasó", ph: "No había nadie en casa", requerido: true }, { id: "que", label: "Qué hacemos", tipo: "select", opciones: OP, valor: OP[0] }], aceptar: "Guardar" });
  if (!v) return;
  const intentos = [...(env(p).intentos || []), { t: Date.now(), nota: v.nota, mensajero: env(p).mensajero || "", quien: quien() }];
  anotarEnvio(c, { intentos }, "Anotó intento de entrega");
  if (v.que === OP[0]) {
    CMB.cambiarEstado(c, "preparando", { nota: "No se pudo entregar: " + v.nota });
    aviso(`${c} regresó a «Por despachar».`);
  } else aviso(`Intento anotado. ${c} sigue en camino.`);
}

async function liquidar(m) {
  const l = porLiquidar().filter(p => (env(p).cobro.quien || "Sin nombre") === m);
  if (!l.length) return;
  const total = l.reduce((a, p) => a + Number(env(p).cobro.monto || 0), 0);
  const v = await preguntar({ titulo: "Recibir efectivo", texto: `Confirma que recibiste <b>${Q(total)}</b> de ${esc(m)} por ${plural(l.length, "pedido", "pedidos")}: ${l.map(p => p.codigo).join(", ")}.`, aceptar: "Sí, lo recibí" });
  if (!v) return;
  const t = Date.now();
  l.forEach((p, i) => anotarEnvio(p.codigo, { cobro: { ...env(p).cobro, liquidado: t, recibio: quien() } }, i === l.length - 1 ? "Liquidó efectivo de " + m : ""));
  aviso(`Listo: recibiste ${Q(total)} de ${esc(m)}.`);
}

P.INSIGNIAS.envios = () => porEmpacar().length + porDespachar().length + listosTienda().length;

P.TAREAS.push(() => {
  const t = [];
  const e = porEmpacar();
  if (e.length) t.push({ i: "productos", t: `Empacar ${plural(e.length, "pedido", "pedidos")}`, s: `${plural(e.reduce((a, p) => a + P.piezasDe(p), 0), "pieza", "piezas")} por sacar de bodega`, b: "Empacar", fn: "v:envios/empacar" });
  const l = listosTienda();
  if (l.length) { const k = l.filter(tarde).length; t.push({ i: "tiendita", t: `Hay ${plural(l.length, "pedido", "pedidos")} esperando en tienda`, s: k ? `${k} con más de 3 días` : "Listos en mostrador", b: "Ver", fn: "v:envios/tienda" }); }
  const porM = {};
  porLiquidar().forEach(p => { const m = env(p).cobro.quien || "Sin nombre"; porM[m] = (porM[m] || 0) + Number(env(p).cobro.monto || 0); });
  Object.entries(porM).forEach(([m, q]) => t.push({ i: "billete", t: `Liquidar efectivo de ${esc(m)}`, s: Q(q), b: "Liquidar", fn: "v:envios/liquidar" }));
  return t;
});
