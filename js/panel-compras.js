const P = window.PANEL;
const { $, $$, ico, esc, Q, fecha, dia, img, aviso, abrir, cerrar, preguntar, sinAcentos, digitos, catN } = P;

const ESTADOS_OC = { borrador: ["entregado", "Borrador"], enviada: ["enviado", "Enviada"], parcial: ["revision", "Parcial"], recibida: ["pagado", "Recibida"], cancelada: ["cancelado", "Cancelada"] };
const TIPOS = { ajuste: ["entregado", "Ajuste"], venta: ["enviado", "Venta"], compra: ["pagado", "Compra"], devolucion: ["recibido", "Devolución"], cambio: ["preparando", "Cambio"] };
const TABS = [["ordenes", "Órdenes"], ["proveedores", "Proveedores"], ["kardex", "Kárdex"], ["pedir", "Qué pedir"]];
const FILTROS = [["todas", "Todas"], ["porrecibir", "Por recibir"], ["borrador", "Borrador"], ["enviada", "Enviadas"], ["parcial", "Parciales"], ["recibida", "Recibidas"], ["cancelada", "Canceladas"], ["sinpagar", "Sin pagar"]];
const MOTIVOS = ["Conteo físico", "Producto dañado", "Muestra o regalo", "Error de captura", "Pérdida o robo"];
const f = { tab: P.leer("cumbre.oc.tab", "ordenes"), q: "", estado: "todas", qp: "", kp: "", kc: "", kt: "", ktipo: "", kdias: "30", kq: "", qq: "" };
let animar = true;
let abierta = null;

const chipOC = e => { const x = ESTADOS_OC[e] || ["entregado", e]; return `<span class="estado ${x[0]}">${x[1]}</span>`; };
const chipTipo = t => { const x = TIPOS[t || "ajuste"] || ["entregado", t]; return `<span class="estado ${x[0]}">${x[1]}</span>`; };
const prov = id => CMB.proveedores.find(v => v.id === id);
const provN = id => (prov(id) || { nombre: id ? "Proveedor quitado" : "Sin proveedor" }).nombre;
const prodN = id => (CMB.producto(id) || { nombre: "Producto quitado" }).nombre;
const costoOC = oc => oc.lineas.reduce((a, l) => a + l.cant * l.costo, 0);
const piezasOC = oc => oc.lineas.reduce((a, l) => a + l.cant, 0);
const recibidoOC = oc => oc.lineas.reduce((a, l) => a + Math.min(l.cant, l.recibido || 0), 0);
const pendiente = l => Math.max(0, l.cant - (l.recibido || 0));
const varN = (color, talla) => [color, talla && talla !== "Única" ? talla : ""].filter(Boolean).join(" · ");
const quien = () => (P.usuario && P.usuario.nombre) || "CUMBRE";
const dos = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const hoyISO = () => iso(new Date());
const num = v => Number(String(v == null ? "" : v).replace(/[^\d.,-]/g, "").replace(",", "."));
const porRecibir = () => CMB.compras.filter(o => o.estado === "enviada" || o.estado === "parcial");
const puedeCompras = () => P.rol && (P.PERMISOS[P.rol] || []).includes("compras");
const telWa = t => { const d = digitos(t); return d.length === 8 ? "502" + d : d; };
const anim = i => animar ? ` oc-entra" style="--i:${Math.min(i, 12)}` : "";

P.VISTAS.compras = (el, arg) => {
  if (/^OC-\d+$/i.test(arg || "")) {
    f.tab = "ordenes";
    const id = arg.toUpperCase();
    if (!$("#cajon").classList.contains("abierto")) setTimeout(() => abrirOC(id, true), 0);
  }
  if (!TABS.some(t => t[0] === f.tab)) f.tab = "ordenes";
  const cuerpo = f.tab === "proveedores" ? hProveedores() : f.tab === "kardex" ? hKardex() : f.tab === "pedir" ? hPedir() : hOrdenes();
  el.innerHTML = `<div class="chips oc-tabs" role="group" aria-label="Secciones de compras">${TABS.map(([id, n]) => `<button class="chip" data-tab="${id}" aria-pressed="${f.tab === id}" title="Ver ${n}">${n}${id === "ordenes" && porRecibir().length ? ` <small>${porRecibir().length} por recibir</small>` : ""}</button>`).join("")}</div>${cuerpo}`;
  animar = false;
  const buscar = (id, k) => {
    const b = $("#" + id, el);
    if (!b) return;
    b.oninput = () => { f[k] = b.value; const pos = b.selectionStart; P.VISTAS.compras(el, ""); const nb = $("#" + id); if (nb) { nb.focus(); nb.setSelectionRange(pos, pos); } };
  };
  buscar("oc-b", "q");
  buscar("oc-bp", "qp");
  buscar("oc-bk", "kq");
  buscar("oc-bq", "qq");
  el.onchange = e => {
    const t = e.target;
    if (t.id === "kx-p") { f.kp = t.value; f.kc = ""; f.kt = ""; P.VISTAS.compras(el, ""); }
    if (t.id === "kx-c") { f.kc = t.value; P.VISTAS.compras(el, ""); }
    if (t.id === "kx-t") { f.kt = t.value; P.VISTAS.compras(el, ""); }
  };
  el.onclick = async e => {
    const b = e.target.closest("button, a, tr[data-oc]");
    if (!b) return;
    const d = b.dataset;
    if (d.tab) { f.tab = d.tab; P.guardar("cumbre.oc.tab", f.tab); animar = true; P.VISTAS.compras(el, ""); return; }
    if (d.fil) { f.estado = d.fil; P.VISTAS.compras(el, ""); return; }
    if (d.ktipo != null) { f.ktipo = d.ktipo; P.VISTAS.compras(el, ""); return; }
    if (d.kdias) { f.kdias = d.kdias; P.VISTAS.compras(el, ""); return; }
    if (d.ped) { P.abrirPedido(d.ped); return; }
    if (d.oc) { abrirOC(d.oc); return; }
    if (d.acc === "nueva") { editorOC({ proveedor: "" }); return; }
    if (d.acc === "nuevo-prov") { editarProveedor(null); return; }
    if (d.acc === "ajuste") { ajusteManual(); return; }
    if (d.edprov) { editarProveedor(d.edprov); return; }
    if (d.ocprov) { editorOC({ proveedor: d.ocprov }); return; }
    if (d.actprov) {
      const v = prov(d.actprov);
      if (!v) return;
      const activo = v.activo === false;
      CMB.guardarEn("proveedores", { ...v, activo }, activo ? "Activó proveedor" : "Desactivó proveedor");
      aviso(`${esc(v.nombre)} quedó ${activo ? "activo" : "inactivo"}.`);
      return;
    }
    if (d.crear != null) { crearDesdeSugerencia(d.crear); return; }
  };
};

P.INSIGNIAS.compras = () => porRecibir().length;

P.TAREAS.push(() => {
  if (!puedeCompras()) return [];
  const ahora = Date.now();
  return porRecibir().filter(o => {
    const v = prov(o.proveedor);
    const dias = v ? Number(v.dias) || 7 : 7;
    return ahora - o.t > dias * 864e5;
  }).map(o => ({ i: "compras", t: `Recibir ${o.id}`, s: `${esc(provN(o.proveedor))} · ${o.lineas.length} ${o.lineas.length === 1 ? "línea" : "líneas"} · se pidió el ${dia(o.t)}`, b: "Recibir", fn: `v:compras/${o.id}` }));
});

function hOrdenes() {
  const q = sinAcentos(f.q);
  const pasa = (o, id) => id === "todas" || (id === "porrecibir" ? ["enviada", "parcial"].includes(o.estado) : id === "sinpagar" ? !o.pagada && o.estado !== "cancelada" : o.estado === id);
  const todas = [...CMB.compras].sort((a, b) => b.t - a.t);
  const lista = todas.filter(o => pasa(o, f.estado)).filter(o => !q || sinAcentos(o.id + " " + provN(o.proveedor) + " " + o.lineas.map(l => prodN(l.id)).join(" ")).includes(q));
  const h = new Date();
  const mes0 = new Date(h.getFullYear(), h.getMonth(), 1).getTime();
  const pr = porRecibir();
  const valorPend = pr.reduce((a, o) => a + o.lineas.reduce((s, l) => s + pendiente(l) * l.costo, 0), 0);
  const sinPagar = todas.filter(o => !o.pagada && !["cancelada", "borrador"].includes(o.estado));
  const delMes = todas.filter(o => o.t >= mes0 && o.estado !== "cancelada");
  return `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Por recibir</span><strong>${pr.length}</strong><small>${Q(valorPend)} en mercadería pendiente</small></div>
      <div class="kpi ${sinPagar.length ? "rosa" : ""}"><span>Sin pagar</span><strong>${Q(sinPagar.reduce((a, o) => a + costoOC(o), 0))}</strong><small>${sinPagar.length} ${sinPagar.length === 1 ? "orden" : "órdenes"}</small></div>
      <div class="kpi"><span>Comprado este mes</span><strong>${Q(delMes.reduce((a, o) => a + costoOC(o), 0))}</strong><small>${delMes.length} ${delMes.length === 1 ? "orden" : "órdenes"}</small></div>
      <div class="kpi"><span>Proveedores activos</span><strong>${CMB.proveedores.filter(v => v.activo !== false).length}</strong><small>${CMB.proveedores.length} en total</small></div>
    </div></div>
    <div class="herr">
      <div class="campo"><label for="oc-b">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="oc-b" type="search" placeholder="Orden, proveedor o producto" value="${esc(f.q)}" autocomplete="off"></div></div>
      <button class="btn oscuro" data-acc="nueva" title="Armar una orden de compra nueva">${ico("mas")} Nueva orden</button>
    </div>
    <div class="chips" role="group" aria-label="Estado de la orden">${FILTROS.map(([id, n]) => `<button class="chip" data-fil="${id}" aria-pressed="${f.estado === id}" title="Ver órdenes: ${n.toLowerCase()}">${n} <small>${todas.filter(o => pasa(o, id)).length}</small></button>`).join("")}</div>
    <section class="tarjeta-p">${lista.length ? `
      <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Orden</th><th>Proveedor</th><th>Fecha</th><th>Líneas</th><th class="der">Costo total</th><th>Estado</th><th>Pago</th><th></th></tr></thead><tbody>
        ${lista.map((o, i) => `<tr class="fila-click${anim(i)}" data-oc="${o.id}"><td><b>${o.id}</b></td><td>${esc(provN(o.proveedor))}</td><td class="peq">${fecha(o.t)}</td><td>${o.lineas.length} ${o.lineas.length === 1 ? "línea" : "líneas"}<div class="peq">${piezasOC(o)} piezas${["parcial", "recibida"].includes(o.estado) ? ` · llegaron ${recibidoOC(o)}` : ""}</div></td><td class="der"><b>${Q(costoOC(o))}</b></td><td>${chipOC(o.estado)}</td><td>${o.pagada ? `<span class="estado pagado">Pagada</span>` : o.estado === "cancelada" ? `<span class="peq">—</span>` : `<span class="oc-sinpago">Sin pagar</span>`}</td><td><button class="lapiz" data-oc="${o.id}" aria-label="Ver ${o.id}" title="Ver el detalle de ${o.id}">${ico("ojo")}</button></td></tr>`).join("")}
      </tbody></table></div>
      <div class="lista-movil">${lista.map((o, i) => `<button class="item-m${anim(i)}" data-oc="${o.id}" title="Ver el detalle de ${o.id}"><span><b>${o.id}</b> · ${esc(provN(o.proveedor))}<br><small>${dia(o.t)} · ${o.lineas.length} ${o.lineas.length === 1 ? "línea" : "líneas"} · ${piezasOC(o)} piezas</small></span><span class="der">${Q(costoOC(o))}<br>${chipOC(o.estado)}${o.pagada ? `<br><small class="oc-pagada-m">Pagada</small>` : ""}</span></button>`).join("")}</div>`
      : `<div class="nada">${todas.length ? "No hay órdenes con ese filtro." : "Todavía no hay órdenes de compra. Arma la primera con «Nueva orden»."}</div>`}</section>`;
}

function productosPara(idProv) {
  const l = [...CMB.productos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const op = p => `<option value="${p.id}">${esc(p.nombre)}${p.activo === false ? " (oculto)" : ""}</option>`;
  const suyos = idProv ? l.filter(p => p.proveedor === idProv) : [];
  const otros = l.filter(p => !suyos.includes(p));
  return suyos.length ? `<optgroup label="De este proveedor">${suyos.map(op).join("")}</optgroup><optgroup label="Otros productos">${otros.map(op).join("")}</optgroup>` : otros.map(op).join("");
}

function limpiarCajon(cj) {
  cj.onclick = null;
  cj.oninput = null;
  cj.onchange = null;
  cj.onkeydown = null;
  cj.onsubmit = null;
}

function editorOC(base) {
  const cj = $("#cajon");
  const st = {
    id: base.id || null,
    proveedor: base.proveedor || "",
    lineas: (base.lineas || []).map(l => ({ id: l.id, color: l.color, talla: l.talla, cant: l.cant, costo: l.costo })),
    nota: base.nota || ""
  };
  if (!st.lineas.length) st.lineas.push({ id: "", color: "", talla: "", cant: 1, costo: 0 });
  abierta = null;
  const total = () => st.lineas.reduce((a, l) => a + (l.id ? (Number(l.cant) || 0) * (Number(l.costo) || 0) : 0), 0);
  const fila = (l, i) => {
    const p = l.id ? CMB.producto(l.id) : null;
    return `<div class="oc-linea" data-i="${i}">
      <div class="campo oc-l-prod"><label for="ol-p-${i}">Producto</label><select class="selector" id="ol-p-${i}" data-l="id"><option value="">Escoge un producto</option>${productosPara(st.proveedor).replace(`value="${l.id}"`, `value="${l.id}" selected`)}</select></div>
      <div class="campo"><label for="ol-c-${i}">Color</label><select class="selector" id="ol-c-${i}" data-l="color" ${p ? "" : "disabled"}>${p ? p.colores.map(c => `<option ${c.n === l.color ? "selected" : ""}>${esc(c.n)}</option>`).join("") : "<option>—</option>"}</select></div>
      <div class="campo"><label for="ol-t-${i}">Talla</label><select class="selector" id="ol-t-${i}" data-l="talla" ${p ? "" : "disabled"}>${p ? p.tallas.map(t => `<option ${t === l.talla ? "selected" : ""}>${esc(t)}</option>`).join("") : "<option>—</option>"}</select></div>
      <div class="campo"><label for="ol-n-${i}">Cantidad</label><input class="entrada-texto" id="ol-n-${i}" data-l="cant" type="number" min="1" step="1" inputmode="numeric" value="${esc(l.cant)}"><span class="error"></span></div>
      <div class="campo"><label for="ol-k-${i}">Costo c/u (Q)</label><input class="entrada-texto" id="ol-k-${i}" data-l="costo" inputmode="decimal" value="${esc(l.costo)}"><span class="error"></span></div>
      <div class="oc-l-sub"><span>Subtotal</span><b class="num" data-sub="${i}">${Q(p ? (Number(l.cant) || 0) * (Number(l.costo) || 0) : 0)}</b></div>
      <button type="button" class="btn-icono oc-quitar" data-ed="quitar" data-qi="${i}" aria-label="Quitar la línea ${i + 1}" title="Quitar esta línea" ${st.lineas.length < 2 ? "disabled" : ""}>${ico("basura")}</button>
    </div>`;
  };
  const pintarE = () => {
    const activos = CMB.proveedores.filter(v => v.activo !== false || v.id === st.proveedor);
    cj.innerHTML = `
      <div class="cajon-cab"><div><h2>${st.id ? "Editar " + st.id : "Nueva orden de compra"}</h2><small style="color:var(--suave)">El costo de cada línea viene del costo del producto; puedes cambiarlo.</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar" title="Cerrar sin guardar">${ico("x")}</button></div>
      <div class="cajon-cuerpo"><form id="f-oc" class="oc-editor" novalidate>
        <div class="campo"><label for="oc-prov">Proveedor</label><select class="selector" id="oc-prov" data-enfoque><option value="">Escoge el proveedor</option>${activos.map(v => `<option value="${v.id}" ${v.id === st.proveedor ? "selected" : ""}>${esc(v.nombre)}</option>`).join("")}</select><span class="error"></span></div>
        <div class="oc-lineas">${st.lineas.map(fila).join("")}</div>
        <button type="button" class="enlace" data-ed="mas" title="Agregar otra línea a la orden">+ Agregar línea</button>
        <div class="campo"><label for="oc-nota">Nota para el proveedor <span class="ayuda">(opcional)</span></label><textarea class="entrada-texto" id="oc-nota">${esc(st.nota)}</textarea></div>
      </form></div>
      <div class="cajon-pie oc-pie">
        <div class="oc-total"><span>Total de costo</span><b class="num" id="oc-tot">${Q(total())}</b></div>
        <div class="oc-botones"><button type="button" class="btn claro" data-ed="borrador" title="Guardar la orden sin mandarla todavía">Guardar borrador</button><button type="button" class="btn oscuro" data-ed="enviada" title="Guardar la orden y marcarla como enviada al proveedor">Guardar como enviada</button></div>
      </div>`;
  };
  const leerF = () => {
    const pv = $("#oc-prov", cj);
    if (pv) st.proveedor = pv.value;
    const n = $("#oc-nota", cj);
    if (n) st.nota = n.value.trim();
    $$(".oc-linea", cj).forEach(r => {
      const l = st.lineas[r.dataset.i];
      if (!l) return;
      $$("[data-l]", r).forEach(x => {
        const k = x.dataset.l;
        if (k === "cant") l.cant = x.value;
        else if (k === "costo") l.costo = x.value;
        else if (!x.disabled) l[k] = x.value;
      });
    });
  };
  const sumar = () => {
    st.lineas.forEach((l, i) => { const s = $(`[data-sub="${i}"]`, cj); if (s) s.textContent = Q(l.id ? (num(l.cant) || 0) * (num(l.costo) || 0) : 0); });
    const t = $("#oc-tot", cj);
    if (t) t.textContent = Q(st.lineas.reduce((a, l) => a + (l.id ? (num(l.cant) || 0) * (num(l.costo) || 0) : 0), 0));
  };
  const guardarOC = estado => {
    leerF();
    let ok = true;
    const marca = (el, msg) => { const c = el.closest(".campo"); c.classList.toggle("mal", !!msg); const s = $(".error", c); if (s) s.textContent = msg || ""; if (msg) ok = false; };
    marca($("#oc-prov", cj), st.proveedor ? "" : "Escoge el proveedor.");
    const usadas = st.lineas.filter(l => l.id);
    $$(".oc-linea", cj).forEach(r => {
      const l = st.lineas[r.dataset.i];
      if (!l.id) return;
      const c = num(l.cant), k = num(l.costo);
      marca($("[data-l=cant]", r), Number.isInteger(c) && c > 0 ? "" : "Cantidad entera mayor a cero.");
      marca($("[data-l=costo]", r), k >= 0 && String(l.costo).trim() !== "" ? "" : "Escribe el costo.");
    });
    if (!usadas.length) { aviso("Agrega al menos un producto a la orden.", { tipo: "mal" }); ok = false; }
    if (!ok) return;
    const mezcla = [];
    for (const l of usadas) {
      const x = mezcla.find(m => m.id === l.id && m.color === l.color && m.talla === l.talla);
      if (x) x.cant += num(l.cant);
      else mezcla.push({ id: l.id, color: l.color, talla: l.talla, cant: num(l.cant), costo: Math.round(num(l.costo) * 100) / 100 });
    }
    let id;
    if (st.id) {
      const oc = CMB.compras.find(o => o.id === st.id);
      if (!oc) return;
      const extra = estado === "enviada" && oc.estado !== "enviada" ? { enviadaT: Date.now() } : {};
      CMB.guardarEn("compras", { ...oc, ...extra, proveedor: st.proveedor, lineas: mezcla.map(l => ({ ...l, recibido: 0 })), nota: st.nota, estado }, "Editó orden de compra");
      id = st.id;
    } else {
      const oc = CMB.nuevaCompra({ proveedor: st.proveedor, lineas: mezcla, estado, nota: st.nota, quien: quien(), ...(estado === "enviada" ? { enviadaT: Date.now() } : {}) });
      id = oc.id;
    }
    aviso(`${id} ${estado === "enviada" ? "guardada como enviada" : "guardada como borrador"}.`, estado === "enviada" ? { accion: "Mandar por WhatsApp", fn: () => { const oc = CMB.compras.find(o => o.id === id); const v = oc && prov(oc.proveedor); if (oc) open(CMB.waUrl(textoWA(oc), v ? telWa(v.tel) : undefined), "_blank", "noopener"); } } : {});
    abrirOC(id);
  };
  pintarE();
  limpiarCajon(cj);
  cj._repintar = null;
  cj._alCerrar = () => { cj._repintar = null; };
  abrir(cj);
  cj.onchange = e => {
    if (!$("#f-oc", cj)) return;
    const t = e.target;
    if (t.id === "oc-prov") { leerF(); pintarE(); return; }
    const r = t.closest(".oc-linea");
    if (!r) return;
    const l = st.lineas[r.dataset.i];
    if (t.dataset.l === "id") {
      leerF();
      const p = CMB.producto(t.value);
      l.id = t.value;
      l.color = p ? p.colores[0].n : "";
      l.talla = p ? p.tallas[0] : "";
      l.costo = p ? (p.costo || 0) : 0;
      if (p && !st.proveedor && p.proveedor && prov(p.proveedor)) st.proveedor = p.proveedor;
      pintarE();
      const s = $(`#ol-n-${r.dataset.i}`, cj);
      if (s) s.focus({ preventScroll: true });
    } else if (t.dataset.l === "color" || t.dataset.l === "talla") l[t.dataset.l] = t.value;
  };
  cj.oninput = e => {
    if (!$("#f-oc", cj)) return;
    const r = e.target.closest(".oc-linea");
    if (!r) return;
    const l = st.lineas[r.dataset.i];
    if (e.target.dataset.l === "cant") l.cant = e.target.value;
    if (e.target.dataset.l === "costo") l.costo = e.target.value;
    sumar();
  };
  cj.onclick = e => {
    if (!$("#f-oc", cj)) return;
    const b = e.target.closest("[data-ed]");
    if (!b) return;
    const a = b.dataset.ed;
    if (a === "mas") { leerF(); st.lineas.push({ id: "", color: "", talla: "", cant: 1, costo: 0 }); pintarE(); const s = $(`#ol-p-${st.lineas.length - 1}`, cj); if (s) s.focus({ preventScroll: false }); }
    if (a === "quitar") { leerF(); st.lineas.splice(Number(b.dataset.qi), 1); pintarE(); }
    if (a === "borrador" || a === "enviada") guardarOC(a);
  };
}

function textoWA(oc) {
  const v = prov(oc.proveedor);
  const saludo = v && v.contacto ? `Hola ${v.contacto.split(" ")[0]}` : "Hola";
  const lineas = oc.lineas.map(l => `• ${l.cant} × ${prodN(l.id)} (${varN(l.color, l.talla)}) a ${Q(l.costo)} c/u`).join("\n");
  return `${saludo}, le saludamos de CUMBRE. Le compartimos la orden de compra ${oc.id}:\n\n${lineas}\n\nTotal: ${Q(costoOC(oc))}${oc.nota ? "\nNota: " + oc.nota : ""}\n\n¿Nos confirma la fecha de entrega, por favor? Muchas gracias.`;
}

function docImprimir(titulo, cabDerecha, cuerpo) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>
    @page{size:letter;margin:16mm}*{box-sizing:border-box}html,body{margin:0}body{font-family:Archivo,sans-serif;color:#0a0f1f;font-size:12px;line-height:1.4}
    .cab{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:3px solid #0a0f1f;padding-bottom:10px;margin-bottom:18px}
    .marca{display:flex;align-items:center;gap:8px;font-weight:900;font-size:22px;letter-spacing:.06em;font-stretch:125%}
    .doc{text-align:right}.doc b{display:block;font-size:20px;font-weight:900;font-stretch:80%;letter-spacing:.04em}.doc span{color:#4e5774}
    .et{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#4e5774;font-weight:700;margin-bottom:3px}
    .dos{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:18px}.caja{border:1.5px solid #0a0f1f;border-radius:8px;padding:10px 12px}
    .caja b{font-size:14px}
    table{width:100%;border-collapse:collapse}th{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#4e5774;text-align:left;border-bottom:1.5px solid #0a0f1f;padding:6px 4px}td{padding:7px 4px;border-bottom:1px solid #d6d9e6;vertical-align:top}.der{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
    .total td{border-bottom:0;border-top:2px solid #0a0f1f;font-weight:900;font-size:14px}
    .nota{margin-top:16px;padding:10px 12px;border-radius:8px;background:#eef0f8}
    .firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:64px}.firmas div{border-top:1px solid #0a0f1f;padding-top:6px;text-align:center;color:#4e5774}
    .pie{margin-top:24px;color:#4e5774;font-size:10px}
  </style></head><body>
    <div class="cab"><span class="marca"><svg width="26" height="26" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span><div class="doc">${cabDerecha}</div></div>
    ${cuerpo}
  </body></html>`;
}

function imprimirOC(oc) {
  const v = prov(oc.proveedor) || {};
  const a = CMB.ajustes;
  const tel = a.whatsapp ? "+" + String(a.whatsapp).replace(/^(\d{3})(\d{4})(\d{4})$/, "$1 $2 $3") : "";
  P.imprimir(docImprimir(`Orden de compra ${oc.id}`, `<span class="et">Orden de compra</span><b>${oc.id}</b><span>${new Date(oc.t).toLocaleDateString("es-GT", { day: "numeric", month: "long", year: "numeric" })}</span>`, `
    <div class="dos">
      <div class="caja"><div class="et">Proveedor</div><b>${esc(v.nombre || provN(oc.proveedor))}</b>${v.contacto ? `<div>Atención: ${esc(v.contacto)}</div>` : ""}${v.tel ? `<div>Tel. ${esc(v.tel)}</div>` : ""}${v.correo ? `<div>${esc(v.correo)}</div>` : ""}${v.nit ? `<div>NIT ${esc(v.nit)}</div>` : ""}</div>
      <div class="caja"><div class="et">Entregar en</div><b>CUMBRE</b>${a.recoger && a.recoger.direccion ? `<div>${esc(a.recoger.direccion)}</div>` : ""}${a.recoger && a.recoger.horario ? `<div>${esc(a.recoger.horario)}</div>` : ""}${tel ? `<div>Tel. ${esc(tel)}</div>` : ""}</div>
    </div>
    <table><thead><tr><th>#</th><th>Producto</th><th>Color</th><th>Talla</th><th class="der">Cantidad</th><th class="der">Costo c/u</th><th class="der">Subtotal</th></tr></thead><tbody>
      ${oc.lineas.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(prodN(l.id))}</td><td>${esc(l.color)}</td><td>${esc(l.talla)}</td><td class="der">${l.cant}</td><td class="der">${Q(l.costo)}</td><td class="der">${Q(l.cant * l.costo)}</td></tr>`).join("")}
      <tr class="total"><td colspan="4">Total · ${piezasOC(oc)} piezas</td><td colspan="3" class="der">${Q(costoOC(oc))}</td></tr>
    </tbody></table>
    ${oc.nota ? `<div class="nota"><div class="et">Nota</div>${esc(oc.nota)}</div>` : ""}
    <div class="firmas"><div>Autoriza · CUMBRE</div><div>Recibe · ${esc(v.nombre || "Proveedor")}</div></div>
    <p class="pie">Documento generado desde el panel de CUMBRE por ${esc(oc.quien || quien())}.</p>`));
}

function abrirOC(id, porRuta) {
  const cj = $("#cajon");
  if (!CMB.compras.find(o => o.id === id)) { if (porRuta) aviso(`No encontramos la orden ${esc(id)}.`, { tipo: "mal" }); return; }
  abierta = id;
  let modo = "ver";
  const pintarD = () => {
    const oc = CMB.compras.find(o => o.id === id);
    if (!oc) { cerrar(cj); return; }
    cj.innerHTML = modo === "recibir" ? hRecibir(oc) : hDetalle(oc);
  };
  pintarD();
  limpiarCajon(cj);
  cj._repintar = pintarD;
  cj._alCerrar = () => { cj._repintar = null; abierta = null; if (location.hash.toUpperCase().startsWith("#/COMPRAS/" + id)) history.replaceState(null, "", "#/compras"); };
  abrir(cj);
  const contar = () => {
    const n = $$("[data-r]", cj).reduce((a, x) => a + Math.max(0, Math.round(Number(x.value) || 0)), 0);
    const b = $("[data-o=confirmar-rec]", cj);
    if (b) { b.textContent = n ? `Recibir ${n} ${n === 1 ? "pieza" : "piezas"}` : "Recibir"; b.disabled = !n; }
  };
  cj.oninput = e => { if (e.target.matches("[data-r]")) contar(); };
  cj.onclick = async e => {
    const b = e.target.closest("[data-o]");
    if (!b) return;
    const a = b.dataset.o;
    const oc = CMB.compras.find(o => o.id === id);
    if (!oc) return;
    const v = prov(oc.proveedor);
    if (a === "editar") { editorOC(oc); return; }
    if (a === "enviada") { CMB.guardarEn("compras", { ...oc, estado: "enviada", enviadaT: Date.now() }, "Marcó enviada la orden de compra"); aviso(`${id} quedó como enviada.`); }
    if (a === "recibir") { modo = "recibir"; pintarD(); const x = $("[data-r]", cj); if (x) x.focus({ preventScroll: true }); contar(); }
    if (a === "volver") { modo = "ver"; pintarD(); }
    if (a === "confirmar-rec") {
      const arr = oc.lineas.map((l, i) => { const x = $(`[data-r="${i}"]`, cj); return x ? Math.max(0, Math.round(Number(x.value) || 0)) : 0; });
      const n = arr.reduce((s, x) => s + x, 0);
      if (!n) { aviso("Escribe cuánto llegó de al menos una línea.", { tipo: "mal" }); return; }
      const nota = ($("#rc-nota", cj) || { value: "" }).value.trim();
      modo = "ver";
      const r = CMB.recibirCompra(id, arr, nota);
      pintarD();
      aviso(`${n} ${n === 1 ? "pieza subió" : "piezas subieron"} al inventario. ${id} quedó ${r && r.estado === "recibida" ? "recibida completa" : "con recepción parcial"}.`);
    }
    if (a === "pagar") {
      const total = costoOC(oc);
      const r = await preguntar({ titulo: `Marcar pagada ${id}`, texto: `Se registra el gasto en Caja con la categoría «Compras de mercadería» para que cuadre.`, campos: [{ id: "monto", label: "Monto pagado (Q)", valor: total.toFixed(2), requerido: true }, { id: "fecha", label: "Fecha del pago (AAAA-MM-DD)", valor: hoyISO(), requerido: true }, { id: "efectivo", label: "Se pagó con efectivo de la caja", tipo: "check", valor: false }], aceptar: "Marcar pagada" });
      if (!r) return;
      const monto = Math.round(num(r.monto) * 100) / 100;
      if (!(monto > 0)) { aviso("El monto debe ser mayor a cero.", { tipo: "mal" }); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha) || isNaN(new Date(r.fecha + "T12:00").getTime())) { aviso("Escribe la fecha como AAAA-MM-DD.", { tipo: "mal" }); return; }
      const actual = CMB.compras.find(o => o.id === id);
      CMB.guardarEn("compras", { ...actual, pagada: true, pagadaT: Date.now(), pagadaMonto: monto }, "Marcó pagada la orden de compra");
      CMB.guardarEn("gastos", { id: "g-" + id, fecha: r.fecha, cat: "Compras de mercadería", concepto: `${id} · ${provN(oc.proveedor)}`, monto, quien: quien(), efectivo: !!r.efectivo, ref: id }, "Registró gasto");
      aviso(`${id} quedó pagada y el gasto de ${Q(monto)} ya está en Caja.`);
    }
    if (a === "cancelar") {
      const algo = recibidoOC(oc) > 0;
      const r = await preguntar({ titulo: `Cancelar ${id}`, texto: algo ? "Lo que ya llegó se queda en el inventario. Lo pendiente ya no se espera." : "La orden queda cancelada y ya no se espera la mercadería.", campos: [{ id: "motivo", label: "Motivo", requerido: true, ph: "El proveedor no tenía existencias" }], aceptar: "Cancelar orden", peligro: true });
      if (!r) return;
      const actual = CMB.compras.find(o => o.id === id);
      CMB.guardarEn("compras", { ...actual, estado: "cancelada", canceladaT: Date.now(), motivo: r.motivo }, "Canceló orden de compra");
      aviso(`${id} cancelada.`);
    }
    if (a === "imprimir") imprimirOC(oc);
  };
}

function hDetalle(oc) {
  const v = prov(oc.proveedor);
  const acc = [];
  if (oc.estado === "borrador") acc.push(`<button class="btn" data-o="enviada" title="Marcar que ya le mandaste la orden al proveedor">${ico("flecha")} Marcar enviada</button>`, `<button class="btn claro" data-o="editar" title="Cambiar proveedor, líneas o nota">${ico("lapiz")} Editar</button>`);
  if (oc.estado === "enviada" || oc.estado === "parcial") acc.push(`<button class="btn" data-o="recibir" title="Anotar lo que llegó y subirlo al inventario">${ico("inventario")} Recibir mercadería</button>`);
  if (!oc.pagada && oc.estado !== "cancelada" && oc.estado !== "borrador") acc.push(`<button class="btn oscuro" data-o="pagar" title="Marcar pagada y registrar el gasto en Caja">${ico("billete")} Marcar pagada</button>`);
  acc.push(`<button class="btn claro" data-o="imprimir" title="Imprimir la orden en un documento limpio">${ico("imprimir")} Imprimir orden</button>`);
  if (v && v.tel) acc.push(`<a class="btn claro" href="${esc(CMB.waUrl(textoWA(oc), telWa(v.tel)))}" target="_blank" rel="noopener" title="Abrir WhatsApp con el detalle de la orden para ${esc(v.nombre)}">${ico("chat")} Mandar por WhatsApp</a>`);
  const hist = [{ t: oc.t, txt: `Creada${oc.quien ? " · " + esc(oc.quien) : ""}` }];
  if (oc.enviadaT) hist.push({ t: oc.enviadaT, txt: "Enviada al proveedor" });
  const recs = {};
  CMB.movimientos.filter(m => m.ref === oc.id && m.tipo === "compra").forEach(m => { const k = Math.floor(m.t / 6e4); recs[k] = recs[k] || { t: m.t, n: 0, quien: m.quien, nota: m.motivo }; recs[k].n += m.despues - m.antes; });
  Object.values(recs).forEach(r => hist.push({ t: r.t, txt: `Llegaron ${r.n} ${r.n === 1 ? "pieza" : "piezas"} · ${esc(r.quien)}${r.nota ? " · " + esc(r.nota) : ""}` }));
  if (oc.recibida) hist.push({ t: oc.recibida, txt: "Recibida completa" });
  if (oc.pagadaT) hist.push({ t: oc.pagadaT, txt: `Pagada${oc.pagadaMonto ? " · " + Q(oc.pagadaMonto) : ""}` });
  if (oc.canceladaT) hist.push({ t: oc.canceladaT, txt: `Cancelada${oc.motivo ? " · " + esc(oc.motivo) : ""}` });
  hist.sort((a, b) => b.t - a.t);
  const pz = piezasOC(oc), rec = recibidoOC(oc);
  return `
    <div class="cajon-cab"><div><h2 class="oc-cab-t">${oc.id} ${chipOC(oc.estado)}</h2><small style="color:var(--suave)">${esc(provN(oc.proveedor))} · ${fecha(oc.t, true)}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar" title="Cerrar">${ico("x")}</button></div>
    <div class="cajon-cuerpo">
      <div class="det-acciones">${acc.join("")}</div>
      <section class="seccion-d"><h3>Resumen</h3><dl class="datos">
        <dt>Costo total</dt><dd>${Q(costoOC(oc))}</dd>
        <dt>Pago</dt><dd>${oc.pagada ? `<span class="estado pagado">Pagada</span>${oc.pagadaMonto ? " " + Q(oc.pagadaMonto) : ""}` : oc.estado === "cancelada" ? "No aplica" : `<span class="oc-sinpago">Sin pagar</span>`}</dd>
        <dt>Recibido</dt><dd>${rec} de ${pz} piezas</dd>
      </dl>
      <div class="oc-avance" role="progressbar" aria-valuemin="0" aria-valuemax="${pz}" aria-valuenow="${rec}" aria-label="Piezas recibidas"><i style="--v:${pz ? (rec / pz).toFixed(3) : 0}"></i></div></section>
      <section class="seccion-d"><h3>Líneas</h3>
        ${oc.lineas.map(l => { const p = CMB.producto(l.id); const pend = pendiente(l); return `<div class="mini-item oc-mini"><img src="${img(p, l.color)}" alt=""><span>${esc(prodN(l.id))}<small>${esc(varN(l.color, l.talla) || "Única")} · ${l.cant} × ${Q(l.costo)}</small><small class="${pend && oc.estado !== "borrador" && oc.estado !== "cancelada" ? "oc-falta" : ""}">${(l.recibido || 0) >= l.cant ? "Llegó completo" : `Llegaron ${l.recibido || 0} · faltan ${pend}`}</small></span><b class="num">${Q(l.cant * l.costo)}</b></div>`; }).join("")}
        <div class="resumen"><div class="total"><span>Total</span><span>${Q(costoOC(oc))}</span></div></div>
      </section>
      ${v ? `<section class="seccion-d"><h3>Proveedor</h3><dl class="datos"><dt>Nombre</dt><dd>${esc(v.nombre)}</dd>${v.contacto ? `<dt>Contacto</dt><dd>${esc(v.contacto)}</dd>` : ""}${v.tel ? `<dt>Teléfono</dt><dd>${esc(v.tel)}</dd>` : ""}${v.correo ? `<dt>Correo</dt><dd>${esc(v.correo)}</dd>` : ""}<dt>Entrega</dt><dd>${Number(v.dias) || 0} días</dd></dl></section>` : ""}
      ${oc.nota ? `<section class="seccion-d"><h3>Nota</h3><p style="margin:0">${esc(oc.nota)}</p></section>` : ""}
      <section class="seccion-d"><h3>Historial</h3><ul class="hist">${hist.map(x => `<li><time>${fecha(x.t)}</time><span>${x.txt}</span></li>`).join("")}</ul></section>
      ${["borrador", "enviada", "parcial"].includes(oc.estado) ? `<section class="seccion-d"><button class="btn claro chico" data-o="cancelar" style="--tinta:var(--rojo)" title="Cancelar esta orden de compra">Cancelar orden</button></section>` : ""}
    </div>`;
}

function hRecibir(oc) {
  const filas = oc.lineas.map((l, i) => ({ l, i })).filter(x => pendiente(x.l) > 0);
  return `
    <div class="cajon-cab"><div><h2>Recibir ${oc.id}</h2><small style="color:var(--suave)">${esc(provN(oc.proveedor))}</small></div><button class="btn-icono" data-cerrar aria-label="Cerrar" title="Cerrar sin recibir">${ico("x")}</button></div>
    <div class="cajon-cuerpo"><form id="f-rec" class="oc-rec" novalidate onsubmit="return false">
      <p class="oc-ayuda">Escribe cuánto llegó de cada línea. Ya viene lo pendiente; si llegó menos, cámbialo.</p>
      ${filas.length ? filas.map(({ l, i }) => { const p = CMB.producto(l.id); return `<div class="oc-rec-fila"><img src="${img(p, l.color)}" alt=""><span><b>${esc(prodN(l.id))}</b><small>${esc(varN(l.color, l.talla) || "Única")} · pedido ${l.cant} · ya llegaron ${l.recibido || 0}</small></span><div class="campo"><label for="rc-${i}">Llegó</label><input class="entrada-texto" id="rc-${i}" data-r="${i}" type="number" min="0" step="1" inputmode="numeric" value="${pendiente(l)}"></div></div>`; }).join("") : `<div class="nada">No queda nada pendiente en esta orden.</div>`}
      <div class="campo"><label for="rc-nota">Nota <span class="ayuda">(opcional)</span></label><input class="entrada-texto" id="rc-nota" placeholder="Ej.: llegó en dos cajas"></div>
    </form></div>
    <div class="cajon-pie"><div class="oc-botones"><button type="button" class="btn claro" data-o="volver" title="Volver al detalle sin recibir">Volver</button><button type="button" class="btn oscuro" data-o="confirmar-rec" title="Subir estas piezas al inventario">Recibir</button></div></div>`;
}

function hProveedores() {
  const q = sinAcentos(f.qp), qd = digitos(f.qp);
  const todos = [...CMB.proveedores].sort((a, b) => (b.activo !== false) - (a.activo !== false) || a.nombre.localeCompare(b.nombre));
  const l = todos.filter(v => !q || sinAcentos(v.nombre + " " + (v.contacto || "") + " " + (v.nit || "") + " " + (v.correo || "")).includes(q) || (qd.length >= 3 && digitos(v.tel).includes(qd)));
  return `
    <div class="herr">
      <div class="campo"><label for="oc-bp">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="oc-bp" type="search" placeholder="Nombre, contacto, NIT o teléfono" value="${esc(f.qp)}" autocomplete="off"></div></div>
      <button class="btn oscuro" data-acc="nuevo-prov" title="Agregar un proveedor nuevo">${ico("mas")} Nuevo proveedor</button>
    </div>
    ${l.length ? `<div class="oc-provs">${l.map((v, i) => {
      const ocs = CMB.compras.filter(o => o.proveedor === v.id && o.estado !== "cancelada");
      const total = ocs.reduce((a, o) => a + costoOC(o), 0);
      const ult = ocs.length ? Math.max(...ocs.map(o => o.t)) : 0;
      const activo = v.activo !== false;
      return `<article class="tarjeta-p oc-prov${activo ? "" : " apagado"}${anim(i)}">
        <div class="oc-prov-cab"><div><h3>${esc(v.nombre)}</h3>${activo ? "" : `<span class="estado entregado">Inactivo</span>`}</div><button class="lapiz" data-edprov="${v.id}" aria-label="Editar ${esc(v.nombre)}" title="Editar los datos de ${esc(v.nombre)}">${ico("lapiz")}</button></div>
        <dl class="datos">
          ${v.contacto ? `<dt>Contacto</dt><dd>${esc(v.contacto)}</dd>` : ""}
          ${v.tel ? `<dt>Teléfono</dt><dd><a class="oc-wa" href="${esc(CMB.waUrl(`Hola${v.contacto ? " " + v.contacto.split(" ")[0] : ""}, le saludamos de CUMBRE.`, telWa(v.tel)))}" target="_blank" rel="noopener" title="Escribirle por WhatsApp">${ico("chat")} ${esc(v.tel)}</a></dd>` : ""}
          ${v.correo ? `<dt>Correo</dt><dd>${esc(v.correo)}</dd>` : ""}
          <dt>Entrega</dt><dd>${Number(v.dias) || 0} días</dd>
          <dt>Categorías</dt><dd>${(v.cats || []).length ? (v.cats || []).map(c => esc(catN(c))).join(", ") : "—"}</dd>
        </dl>
        <div class="oc-prov-cifras"><div><span>Comprado</span><b class="num">${Q(total)}</b></div><div><span>Última compra</span><b>${ult ? dia(ult) : "Sin compras"}</b></div><div><span>Órdenes</span><b class="num">${ocs.length}</b></div></div>
        ${v.nota ? `<p class="oc-prov-nota">${esc(v.nota)}</p>` : ""}
        <div class="oc-botones"><button class="btn oscuro chico" data-ocprov="${v.id}" ${activo ? "" : "disabled"} title="${activo ? "Armar una orden nueva para " + esc(v.nombre) : "Activa al proveedor para pedirle"}">${ico("mas")} Nueva orden</button><button class="btn claro chico" data-actprov="${v.id}" title="${activo ? "Desactivar: ya no aparece al armar órdenes" : "Volver a activar este proveedor"}">${activo ? "Desactivar" : "Activar"}</button></div>
      </article>`;
    }).join("")}</div>` : `<div class="nada">${todos.length ? "Sin resultados." : "Todavía no hay proveedores. Agrega el primero."}</div>`}`;
}

function editarProveedor(id) {
  const orig = id ? prov(id) : null;
  const v = orig ? { ...orig, cats: [...(orig.cats || [])] } : { nombre: "", contacto: "", tel: "", correo: "", nit: "", dias: 7, cats: [], nota: "", activo: true };
  const usada = orig && CMB.compras.some(o => o.proveedor === orig.id);
  const d = $("#dialogo");
  abrir(d, `<h2>${orig ? "Editar proveedor" : "Nuevo proveedor"}</h2>
    <form id="f-prov" class="rejilla-campos" novalidate>
      <div class="campo todo"><label for="pv-nom">Nombre</label><input class="entrada-texto" id="pv-nom" value="${esc(v.nombre)}" data-enfoque><span class="error"></span></div>
      <div class="campo"><label for="pv-con">Contacto</label><input class="entrada-texto" id="pv-con" value="${esc(v.contacto)}"></div>
      <div class="campo"><label for="pv-tel">Teléfono / WhatsApp</label><input class="entrada-texto" id="pv-tel" inputmode="tel" value="${esc(v.tel)}" placeholder="5555 1234"><span class="error"></span></div>
      <div class="campo"><label for="pv-cor">Correo</label><input class="entrada-texto" id="pv-cor" type="email" value="${esc(v.correo)}"><span class="error"></span></div>
      <div class="campo"><label for="pv-nit">NIT</label><input class="entrada-texto" id="pv-nit" value="${esc(v.nit)}"></div>
      <div class="campo"><label for="pv-dias">Días de entrega</label><input class="entrada-texto" id="pv-dias" type="number" min="0" inputmode="numeric" value="${esc(v.dias)}"><span class="error"></span></div>
      <label class="casilla" style="align-self:end"><input type="checkbox" id="pv-act" ${v.activo !== false ? "checked" : ""}> Activo</label>
      <div class="campo todo"><span>Categorías que surte</span><div class="oc-cats">${CMB.categorias.map(c => `<label class="casilla"><input type="checkbox" data-cat="${c.id}" ${v.cats.includes(c.id) ? "checked" : ""}> ${esc(c.nombre)}</label>`).join("")}</div></div>
      <div class="campo todo"><label for="pv-nota">Nota <span class="ayuda">(condiciones, pedido mínimo…)</span></label><textarea class="entrada-texto" id="pv-nota">${esc(v.nota)}</textarea></div>
      <div class="todo oc-dlg-botones">
        ${orig && !usada ? `<button type="button" class="btn claro" id="pv-quitar" style="--tinta:var(--rojo)" title="Quitar este proveedor para siempre">Quitar</button>` : "<span></span>"}
        <span class="oc-botones"><button type="button" class="btn claro" data-cerrar title="Cerrar sin guardar">Cancelar</button><button type="submit" class="btn oscuro" title="Guardar el proveedor">Guardar</button></span>
      </div>
    </form>`);
  const fm = $("#f-prov", d);
  fm.onsubmit = e => {
    e.preventDefault();
    const err = (idc, m) => { const k = $("#" + idc, d).closest(".campo"); k.classList.toggle("mal", !!m); $(".error", k).textContent = m || ""; return !m; };
    const nombre = $("#pv-nom", d).value.trim();
    const tel = telWa($("#pv-tel", d).value);
    const correo = $("#pv-cor", d).value.trim();
    const dias = Number($("#pv-dias", d).value);
    const ok = [
      err("pv-nom", nombre.length < 2 ? "Escribe el nombre." : CMB.proveedores.some(x => x.id !== (orig && orig.id) && sinAcentos(x.nombre) === sinAcentos(nombre)) ? "Ya hay un proveedor con ese nombre." : ""),
      err("pv-tel", tel && tel.length < 8 ? "Revisa el teléfono: son 8 dígitos." : ""),
      err("pv-cor", correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) ? "Revisa el correo." : ""),
      err("pv-dias", !Number.isInteger(dias) || dias < 0 || dias > 120 ? "Días entre 0 y 120." : "")
    ].every(Boolean);
    if (!ok) return;
    const obj = { ...v, nombre, contacto: $("#pv-con", d).value.trim(), tel, correo, nit: $("#pv-nit", d).value.trim(), dias, cats: $$("[data-cat]", d).filter(x => x.checked).map(x => x.dataset.cat), nota: $("#pv-nota", d).value.trim(), activo: $("#pv-act", d).checked };
    if (!orig) obj.id = "pv" + Date.now().toString(36);
    CMB.guardarEn("proveedores", obj, orig ? "Editó proveedor" : "Creó proveedor");
    cerrar(d);
    aviso(`${esc(nombre)} guardado.`, orig ? {} : { accion: "Armar orden", fn: () => editorOC({ proveedor: obj.id }) });
  };
  const q = $("#pv-quitar", d);
  if (q) q.onclick = async () => {
    cerrar(d);
    const r = await preguntar({ titulo: `Quitar ${orig.nombre}`, texto: "Se borra para siempre. Si solo ya no le compras, mejor desactívalo.", aceptar: "Quitar", peligro: true });
    if (r) { CMB.quitarDe("proveedores", orig.id, "Quitó proveedor"); aviso(`${esc(orig.nombre)} quitado.`); }
  };
}

function hKardex() {
  const prods = [...CMB.productos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const p = f.kp ? CMB.producto(f.kp) : null;
  if (!p) { f.kp = ""; f.kc = ""; f.kt = ""; }
  if (p && f.kc && !p.colores.some(c => c.n === f.kc)) f.kc = "";
  if (p && f.kt && !p.tallas.includes(f.kt)) f.kt = "";
  const desde = Date.now() - Number(f.kdias) * 864e5;
  const q = sinAcentos(f.kq);
  const base = CMB.movimientos.filter(m => m.t >= desde && (!p || m.id === p.id) && (!f.kc || m.k.split("|")[0] === f.kc) && (!f.kt || m.k.split("|")[1] === f.kt));
  const movs = base.filter(m => (!f.ktipo || (m.tipo || "ajuste") === f.ktipo) && (!q || sinAcentos([m.nombre, m.k, m.ref, m.motivo, m.quien].join(" ")).includes(q)));
  const muestra = movs.slice(0, 200);
  let resumen = "";
  if (p) {
    const llaves = p.colores.filter(c => !f.kc || c.n === f.kc).flatMap(c => p.tallas.filter(t => !f.kt || t === f.kt).map(t => CMB.llave(c.n, t)));
    const ex = llaves.reduce((a, k) => a + (p.stock[k] || 0), 0);
    const ap = llaves.reduce((a, k) => a + (p.apartado[k] || 0), 0);
    resumen = `<div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Existencias</span><strong>${ex}</strong><small>${esc(p.nombre)}${f.kc || f.kt ? " · " + esc(varN(f.kc, f.kt)) : ""}</small></div>
      <div class="kpi"><span>Apartadas</span><strong>${ap}</strong><small>En pedidos sin pagar</small></div>
      <div class="kpi"><span>Disponibles</span><strong>${Math.max(0, ex - ap)}</strong><small>Para vender ya</small></div>
      <div class="kpi"><span>Costo promedio</span><strong>${Q(p.costo || 0)}</strong><small>Se recalcula al recibir</small></div>
    </div></div>`;
  }
  const refHtml = m => {
    if (!m.ref) return `<span class="peq">—</span>`;
    if (/^OC-\d+$/.test(m.ref)) return `<button class="oc-ref" data-oc="${esc(m.ref)}" title="Abrir la orden ${esc(m.ref)}">${esc(m.ref)}</button>`;
    if (CMB.pedido && CMB.pedido(m.ref)) return `<button class="oc-ref" data-ped="${esc(m.ref)}" title="Abrir el pedido ${esc(m.ref)}">${esc(m.ref)}</button>`;
    return esc(m.ref);
  };
  const cambio = m => { const c = m.despues - m.antes; return `<b class="${c > 0 ? "oc-sube" : c < 0 ? "oc-baja" : ""}">${c > 0 ? "+" : c < 0 ? "−" : ""}${Math.abs(c)}</b>`; };
  return `
    <div class="herr oc-kx-herr">
      <div class="campo"><label for="kx-p">Producto</label><select class="selector" id="kx-p"><option value="">Todos los productos</option>${prods.map(x => `<option value="${x.id}" ${x.id === f.kp ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></div>
      <div class="campo"><label for="kx-c">Color</label><select class="selector" id="kx-c" ${p ? "" : "disabled"}><option value="">Todos</option>${p ? p.colores.map(c => `<option ${c.n === f.kc ? "selected" : ""}>${esc(c.n)}</option>`).join("") : ""}</select></div>
      <div class="campo"><label for="kx-t">Talla</label><select class="selector" id="kx-t" ${p ? "" : "disabled"}><option value="">Todas</option>${p ? p.tallas.map(t => `<option ${t === f.kt ? "selected" : ""}>${esc(t)}</option>`).join("") : ""}</select></div>
      <button class="btn oscuro" data-acc="ajuste" title="Corregir existencias a mano con un motivo">${ico("lapiz")} Ajuste manual</button>
    </div>
    ${resumen}
    <div class="oc-kx-filtros">
      <div class="chips" role="group" aria-label="Tipo de movimiento">${[["", "Todos"], ...Object.entries(TIPOS).map(([k, x]) => [k, x[1]])].map(([k, n]) => `<button class="chip" data-ktipo="${k}" aria-pressed="${f.ktipo === k}" title="Ver movimientos: ${n.toLowerCase()}">${n} <small>${k ? base.filter(m => (m.tipo || "ajuste") === k).length : base.length}</small></button>`).join("")}</div>
      <div class="chips" role="group" aria-label="Días">${["7", "30", "90"].map(x => `<button class="chip" data-kdias="${x}" aria-pressed="${f.kdias === x}" title="Ver los últimos ${x} días">${x} días</button>`).join("")}</div>
    </div>
    <section class="tarjeta-p">
      <h2 class="con-acc oc-h2">Movimientos <small class="oc-h2-nota">${movs.length}${movs.length > muestra.length ? ` · se ven los ${muestra.length} más recientes` : ""}</small></h2>
      ${base.length > 10 || f.kq ? `<div class="campo oc-kx-b"><label for="oc-bk" class="sr">Buscar en los movimientos</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="oc-bk" type="search" placeholder="Referencia, motivo o quién" value="${esc(f.kq)}" autocomplete="off"></div></div>` : ""}
      ${muestra.length ? `
      <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Fecha</th>${p ? "" : "<th>Producto</th>"}<th>Variante</th><th>Tipo</th><th>Referencia</th><th class="der">Antes → Después</th><th class="der">Cambio</th><th>Quién</th><th>Motivo</th></tr></thead><tbody>
        ${muestra.map((m, i) => `<tr class="${anim(i).replace(/^ /, "")}"><td class="peq">${fecha(m.t)}</td>${p ? "" : `<td>${esc(m.nombre)}</td>`}<td class="peq">${esc(m.k.replace("|", " · "))}</td><td>${chipTipo(m.tipo)}</td><td>${refHtml(m)}</td><td class="der">${m.antes} → <b>${m.despues}</b></td><td class="der">${cambio(m)}</td><td class="peq">${esc(m.quien || "")}</td><td class="peq">${esc(m.motivo || "")}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="lista-movil">${muestra.map(m => `<div class="item-m oc-kx-m"><span><b>${esc(m.nombre)}</b><br><small>${esc(m.k.replace("|", " · "))} · ${fecha(m.t)}</small><br><small>${esc(m.quien || "")}${m.motivo ? " · " + esc(m.motivo) : ""}</small></span><span class="der">${cambio(m)}<br><small>${m.antes} → ${m.despues}</small><br>${chipTipo(m.tipo)}${m.ref ? `<br>${refHtml(m)}` : ""}</span></div>`).join("")}</div>`
      : `<div class="nada">${CMB.movimientos.length ? "No hay movimientos con ese filtro en este rango de días." : "Todavía no hay movimientos registrados."} Los pedidos viejos de la demo no dejaron movimientos; a partir de ahora cada venta, compra, cambio y ajuste queda aquí.</div>`}
    </section>`;
}

function ajusteManual() {
  const d = $("#dialogo");
  const prods = [...CMB.productos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  if (!prods.length) return;
  const st = { id: f.kp || prods[0].id, color: f.kc, talla: f.kt, modo: "nueva", cant: "", motivo: "" };
  const pintarA = () => {
    const p = CMB.producto(st.id) || prods[0];
    st.id = p.id;
    if (!p.colores.some(c => c.n === st.color)) st.color = p.colores[0].n;
    if (!p.tallas.includes(st.talla)) st.talla = p.tallas[0];
    const k = CMB.llave(st.color, st.talla);
    const ex = p.stock[k] || 0, ap = p.apartado[k] || 0;
    abrir(d, `<h2>Ajuste manual</h2>
      <form id="f-ajm" class="rejilla-campos" novalidate>
        <div class="campo todo"><label for="aj-p">Producto</label><select class="selector" id="aj-p" data-enfoque>${prods.map(x => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></div>
        <div class="campo"><label for="aj-c">Color</label><select class="selector" id="aj-c">${p.colores.map(c => `<option ${c.n === st.color ? "selected" : ""}>${esc(c.n)}</option>`).join("")}</select></div>
        <div class="campo"><label for="aj-t">Talla</label><select class="selector" id="aj-t">${p.tallas.map(t => `<option ${t === st.talla ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
        <div class="todo oc-aj-hoy"><span>Existencias <b>${ex}</b></span><span>Apartadas <b>${ap}</b></span><span>Disponibles <b>${Math.max(0, ex - ap)}</b></span></div>
        <div class="campo todo"><span>Cómo ajustar</span><div class="chips oc-aj-modo" role="group" aria-label="Cómo ajustar"><button type="button" class="chip" data-modo="nueva" aria-pressed="${st.modo === "nueva"}" title="Escribir cuántas hay en total">Cantidad nueva</button><button type="button" class="chip" data-modo="suma" aria-pressed="${st.modo === "suma"}" title="Sumar o restar piezas a lo que hay">Sumar o restar</button></div></div>
        <div class="campo"><label for="aj-n">${st.modo === "nueva" ? "Cuántas hay en total" : "Cuántas sumar (usa − para restar)"}</label><input class="entrada-texto" id="aj-n" inputmode="numeric" value="${esc(st.cant)}" placeholder="${st.modo === "nueva" ? ex : "+2 o -1"}"><span class="error"></span></div>
        <div class="campo"><label for="aj-m">Motivo</label><input class="entrada-texto" id="aj-m" list="aj-motivos" value="${esc(st.motivo)}" placeholder="Conteo físico"><datalist id="aj-motivos">${MOTIVOS.map(m => `<option value="${m}">`).join("")}</datalist><span class="error"></span></div>
        <div class="todo oc-dlg-botones"><span></span><span class="oc-botones"><button type="button" class="btn claro" data-cerrar title="Cerrar sin ajustar">Cancelar</button><button type="submit" class="btn oscuro" title="Guardar el ajuste en el inventario y el kárdex">Guardar ajuste</button></span></div>
      </form>`);
    const fm = $("#f-ajm", d);
    const leerA = () => { st.cant = $("#aj-n", d).value.trim(); st.motivo = $("#aj-m", d).value.trim(); };
    fm.onchange = e => {
      if (e.target.id === "aj-p") { leerA(); st.id = e.target.value; st.color = ""; st.talla = ""; pintarA(); }
      if (e.target.id === "aj-c") { leerA(); st.color = e.target.value; pintarA(); }
      if (e.target.id === "aj-t") { leerA(); st.talla = e.target.value; pintarA(); }
    };
    fm.onclick = e => { const m = e.target.closest("[data-modo]"); if (m) { leerA(); st.modo = m.dataset.modo; st.cant = ""; pintarA(); const n = $("#aj-n", d); if (n) n.focus(); } };
    fm.onsubmit = e => {
      e.preventDefault();
      leerA();
      const err = (idc, msg) => { const c = $("#" + idc, d).closest(".campo"); c.classList.toggle("mal", !!msg); $(".error", c).textContent = msg || ""; return !msg; };
      const txt = st.cant.replace("−", "-").replace(/\s/g, "");
      const n = Number(txt);
      let delta = 0, msg = "";
      if (!txt || !Number.isInteger(n)) msg = "Escribe un número entero.";
      else if (st.modo === "nueva") { if (n < 0) msg = "No puede ser menos de cero."; else if (n < ap) msg = `Hay ${ap} apartadas: no puede quedar en menos.`; else delta = n - ex; }
      else { if (ex + n < ap) msg = `Hay ${ap} apartadas: no puede quedar en menos.`; else if (ex + n < 0) msg = "No puede quedar en menos de cero."; else delta = n; }
      const ok = [err("aj-n", msg), err("aj-m", st.motivo.length < 3 ? "El motivo es obligatorio." : "")].every(Boolean);
      if (!ok) return;
      if (!delta) { err("aj-n", "Con ese número no cambia nada."); return; }
      const m = CMB.mover({ id: p.id, k, cant: delta, tipo: "ajuste", ref: "", nota: st.motivo });
      cerrar(d);
      if (m) aviso(`${esc(p.nombre)} ${esc(varN(st.color, st.talla))}: ${m.antes} → ${m.despues}.`);
    };
  };
  pintarA();
}

function sugerencias() {
  const desde = Date.now() - 30 * 864e5;
  const vend = {}, camino = {};
  const K = (id, c, t) => id + "|" + c + "|" + t;
  for (const p of CMB.pedidos) if (P.VENDIDO.includes(p.estado) && p.t >= desde) for (const i of p.items) vend[K(i.id, i.color, i.talla)] = (vend[K(i.id, i.color, i.talla)] || 0) + i.cant;
  for (const o of CMB.compras) if (["borrador", "enviada", "parcial"].includes(o.estado)) for (const l of o.lineas) camino[K(l.id, l.color, l.talla)] = (camino[K(l.id, l.color, l.talla)] || 0) + pendiente(l);
  const res = [];
  for (const p of CMB.productos) {
    if (p.activo === false) continue;
    const v = prov(p.proveedor);
    const dE = v ? Number(v.dias) || 7 : 7;
    for (const c of p.colores) for (const t of p.tallas) {
      const disp = CMB.disponible(p, c.n, t);
      const v30 = vend[K(p.id, c.n, t)] || 0;
      const ritmo = v30 / 30;
      const alcanza = ritmo ? disp / ritmo : Infinity;
      if (!(alcanza < 14 || disp <= 2)) continue;
      const enC = camino[K(p.id, c.n, t)] || 0;
      const objetivo = Math.max(Math.ceil(ritmo * (dE + 30)), 4);
      const sug = objetivo - disp - enC;
      if (sug <= 0) continue;
      res.push({ p, color: c.n, talla: t, disp, v30, alcanza, enC, sug, prov: v && v.activo !== false ? v.id : "" });
    }
  }
  return res;
}

function hPedir() {
  const todas = sugerencias();
  const q = sinAcentos(f.qq);
  const l = todas.filter(x => !q || sinAcentos(x.p.nombre + " " + x.color + " " + x.talla + " " + provN(x.prov)).includes(q));
  const grupos = {};
  l.forEach(x => { (grupos[x.prov] = grupos[x.prov] || []).push(x); });
  const orden = Object.keys(grupos).sort((a, b) => (a === "") - (b === "") || provN(a).localeCompare(provN(b)));
  const alc = x => x.disp <= 0 ? "Agotado" : x.alcanza === Infinity ? "Sin ventas" : x.alcanza < 1 ? "Menos de 1 día" : `${Math.floor(x.alcanza)} días`;
  return `
    <div class="herr">
      <p class="oc-ayuda" style="margin:0;max-width:64ch">Tallas que se acaban en menos de 14 días al ritmo de los últimos 30, o que tienen 2 o menos. La cantidad sugerida cubre la entrega del proveedor más un mes, y ya resta lo que viene en camino.</p>
      ${todas.length > 12 ? `<div class="campo"><label for="oc-bq">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="oc-bq" type="search" placeholder="Producto, color, talla o proveedor" value="${esc(f.qq)}" autocomplete="off"></div></div>` : ""}
    </div>
    ${orden.length ? orden.map((pid, gi) => {
      const g = grupos[pid];
      const costo = g.reduce((a, x) => a + x.sug * (x.p.costo || 0), 0);
      return `<section class="tarjeta-p${anim(gi)}">
        <h2 class="con-acc oc-h2"><span>${esc(pid ? provN(pid) : "Sin proveedor activo")} <small class="oc-h2-nota">${g.length} ${g.length === 1 ? "talla" : "tallas"} · ${g.reduce((a, x) => a + x.sug, 0)} piezas · ${Q(costo)}</small></span><button class="btn oscuro chico" data-crear="${pid}" title="${pid ? "Armar una orden en borrador con estas tallas para " + esc(provN(pid)) : "Armar una orden con estas tallas y escoger el proveedor"}">${ico("compras")} Crear orden con esto</button></h2>
        <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Producto</th><th>Variante</th><th class="der">Disponible</th><th class="der">Vendidas 30 días</th><th class="der">Alcanza para</th><th class="der">En camino</th><th class="der">Sugerido</th></tr></thead><tbody>
          ${g.map(x => `<tr><td><div class="prod-celda" style="min-width:180px"><img src="${img(x.p, x.color)}" alt=""><b>${esc(x.p.nombre)}</b></div></td><td class="peq">${esc(varN(x.color, x.talla) || "Única")}</td><td class="der ${x.disp <= 2 ? "oc-baja" : ""}">${x.disp}</td><td class="der">${x.v30}</td><td class="der peq">${alc(x)}</td><td class="der">${x.enC || "—"}</td><td class="der"><b>${x.sug}</b></td></tr>`).join("")}
        </tbody></table></div>
        <div class="lista-movil">${g.map(x => `<div class="item-m"><span><b>${esc(x.p.nombre)}</b><br><small>${esc(varN(x.color, x.talla) || "Única")} · quedan ${x.disp} · vendió ${x.v30} en 30 días${x.enC ? ` · vienen ${x.enC}` : ""}</small></span><span class="der">Pedir ${x.sug}<br><small>${alc(x)}</small></span></div>`).join("")}</div>
      </section>`;
    }).join("") : `<div class="nada">${todas.length ? "Sin resultados." : "Nada urgente: ninguna talla se acaba en las próximas dos semanas."}</div>`}`;
}

function crearDesdeSugerencia(pid) {
  const q = sinAcentos(f.qq);
  const g = sugerencias().filter(x => x.prov === pid && (!q || sinAcentos(x.p.nombre + " " + x.color + " " + x.talla + " " + provN(x.prov)).includes(q)));
  if (!g.length) return;
  const lineas = g.map(x => ({ id: x.p.id, color: x.color, talla: x.talla, cant: x.sug, costo: x.p.costo || 0 }));
  if (!pid) { editorOC({ proveedor: "", lineas, nota: "" }); return; }
  const oc = CMB.nuevaCompra({ proveedor: pid, lineas, estado: "borrador", nota: "", quien: quien() });
  aviso(`${oc.id} armada en borrador con ${lineas.length} ${lineas.length === 1 ? "línea" : "líneas"}. Revísala y mándala.`);
  abrirOC(oc.id);
}

if (/^#\/compras/.test(location.hash)) P.pintar();
