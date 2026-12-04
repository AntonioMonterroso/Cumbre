const P = window.PANEL;
const { $, $$, ico, esc, Q, fecha, dia, img, aviso, abrir, cerrar, preguntar, sinAcentos, catN, zonaN, piezasDe } = P;

const TABS = [["resumen", "Resumen"], ["gastos", "Gastos"], ["cierre", "Cierre del día"], ["costos", "Costos"]];
const PERIODOS = [["mes", "Este mes"], ["pasado", "Mes pasado"], ["30", "30 días"], ["90", "90 días"]];
const CATS = ["Alquiler", "Publicidad", "Empaques", "Mensajería", "Servicios", "Compras de mercadería", "Sueldos", "Comisiones bancarias", "Mantenimiento", "Otros"];
const MARGEN_MIN = 0.3;
const dos = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const hoyISO = () => iso(new Date());
const ms = s => new Date(s + "T00:00").getTime();
const diaLargo = s => { const t = new Date(s + "T12:00").toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); };
const diaCorto = s => new Date(s + "T12:00").toLocaleDateString("es-GT", { day: "numeric", month: "short", year: "numeric" });
const num = v => Number(String(v == null ? "" : v).replace(/[^\d.,-]/g, "").replace(",", "."));
const Qn = n => n < 0 ? "−" + Q(-n) : Q(n);
const quien = () => (P.usuario && P.usuario.nombre) || "CUMBRE";
const f = { tab: P.leer("cumbre.caja.tab", "resumen"), per: P.leer("cumbre.caja.per", "mes"), qg: "", cat: "", fecha: hoyISO(), cargada: "", contado: "", nota: "", qc: "", qk: "", kcat: "" };
let ultimoArg = "";
let animar = true;
const anim = i => animar ? ` caja-entra" style="--i:${Math.min(i, 12)}` : "";

function rango() {
  const h = new Date();
  const fin0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime() + 864e5;
  if (f.per === "mes") return [new Date(h.getFullYear(), h.getMonth(), 1).getTime(), fin0];
  if (f.per === "pasado") return [new Date(h.getFullYear(), h.getMonth() - 1, 1).getTime(), new Date(h.getFullYear(), h.getMonth(), 1).getTime()];
  return [fin0 - Number(f.per) * 864e5, fin0];
}
const costoPedido = p => p.items.reduce((a, i) => a + i.cant * ((CMB.producto(i.id) || {}).costo || 0), 0);
const gastosEn = (a, b) => CMB.gastos.filter(g => { const t = ms(g.fecha); return t >= a && t < b; });
const enDia = (t, d0) => t >= d0 && t < d0 + 864e5;
const eventoEn = (p, e, d0) => (p.eventos || []).some(ev => ev.e === e && enDia(ev.t, d0));

const cobroDe = p => (p.despacho && typeof p.despacho === "object" && p.despacho.cobro) || null;
function cobrosDelDia(d0) {
  const out = [];
  for (const p of CMB.pedidos) {
    if (p.metodo !== "contra") continue;
    const c = cobroDe(p);
    if (c && c.t && enDia(c.t, d0)) out.push({ p, monto: Number(c.monto) || p.total, forma: c.forma === "tarjeta" ? "tarjeta" : "efectivo", quien: c.quien || "" });
    else if (!c && p.estado === "entregado" && eventoEn(p, "entregado", d0)) out.push({ p, monto: p.total, forma: "efectivo", quien: "" });
  }
  return out;
}
function esperadoDe(fechaISO) {
  const d0 = ms(fechaISO);
  const trans = CMB.pedidos.filter(p => p.metodo !== "contra" && eventoEn(p, "pagado", d0));
  const cobros = cobrosDelDia(d0);
  const contra = cobros.filter(x => x.forma === "efectivo");
  const tarjeta = cobros.filter(x => x.forma === "tarjeta");
  const gastos = CMB.gastos.filter(g => g.fecha === fechaISO && g.efectivo !== false);
  const sT = trans.reduce((a, p) => a + p.total, 0);
  const sC = contra.reduce((a, x) => a + x.monto, 0);
  const sK = tarjeta.reduce((a, x) => a + x.monto, 0);
  const sG = gastos.reduce((a, g) => a + (Number(g.monto) || 0), 0);
  return { trans, contra, tarjeta, gastos, sT, sC, sK, sG, efectivo: Math.round((sC - sG) * 100) / 100 };
}

P.VISTAS.caja = (el, arg) => {
  if (arg !== ultimoArg) {
    ultimoArg = arg || "";
    const m = /^cierre-(\d{4}-\d{2}-\d{2})$/.exec(arg || "");
    if (m) { f.tab = "cierre"; f.fecha = m[1]; }
    else if (TABS.some(t => t[0] === arg)) f.tab = arg;
  }
  if (!TABS.some(t => t[0] === f.tab)) f.tab = "resumen";
  const cuerpo = f.tab === "gastos" ? hGastos() : f.tab === "cierre" ? hCierre() : f.tab === "costos" ? hCostos() : hResumen();
  el.innerHTML = `<div class="chips caja-tabs" role="group" aria-label="Secciones de caja">${TABS.map(([id, n]) => `<button class="chip" data-tab="${id}" aria-pressed="${f.tab === id}" title="Ver ${n}">${n}</button>`).join("")}</div>${cuerpo}`;
  animar = false;
  if (f.tab === "cierre") pintarDiferencia(el);
  const buscar = (id, k) => {
    const b = $("#" + id, el);
    if (!b) return;
    b.oninput = e => { e.stopPropagation(); f[k] = b.value; const pos = b.selectionStart; P.VISTAS.caja(el, ultimoArg); const nb = $("#" + id); if (nb) { nb.focus(); nb.setSelectionRange(pos, pos); } };
  };
  buscar("caja-bg", "qg");
  buscar("caja-bc", "qc");
  buscar("caja-bk", "qk");
  el.oninput = e => {
    const t = e.target;
    if (t.id === "caja-contado") { f.contado = t.value; pintarDiferencia(el); }
    if (t.id === "caja-nota") f.nota = t.value;
    if (t.matches("[data-costo]")) pintarMargen(t);
  };
  el.onchange = e => {
    const t = e.target;
    if (t.id === "caja-f" && /^\d{4}-\d{2}-\d{2}$/.test(t.value)) { f.fecha = t.value; P.VISTAS.caja(el, ultimoArg); }
    if (t.matches("[data-costo]")) guardarCosto(t);
  };
  el.onclick = async e => {
    const b = e.target.closest("button, a");
    if (!b) return;
    const d = b.dataset;
    if (d.tab) { f.tab = d.tab; P.guardar("cumbre.caja.tab", f.tab); animar = true; P.VISTAS.caja(el, ultimoArg); return; }
    if (d.per) { f.per = d.per; P.guardar("cumbre.caja.per", f.per); P.VISTAS.caja(el, ultimoArg); return; }
    if (d.gcat != null) { f.cat = d.gcat; P.VISTAS.caja(el, ultimoArg); return; }
    if (d.kcat != null) { f.kcat = d.kcat; P.VISTAS.caja(el, ultimoArg); return; }
    if (d.ped) { P.abrirPedido(d.ped); return; }
    if (d.acc === "nuevo-gasto") { editarGasto(null); return; }
    if (d.gasto) { editarGasto(d.gasto); return; }
    if (d.acc === "hoy") { f.fecha = hoyISO(); P.VISTAS.caja(el, ultimoArg); return; }
    if (d.acc === "dia-ant" || d.acc === "dia-sig") { const x = new Date(f.fecha + "T12:00"); x.setDate(x.getDate() + (d.acc === "dia-ant" ? -1 : 1)); f.fecha = iso(x); P.VISTAS.caja(el, ultimoArg); return; }
    if (d.acc === "cerrar-caja") { await cerrarCaja(); return; }
    if (d.acc === "imprimir-cierre") { imprimirCierre(armarCierre(), false); return; }
    if (d.impcierre) { const c = CMB.cierres.find(x => x.id === d.impcierre); if (c) imprimirCierre(c, true); return; }
    if (d.vercierre) { f.fecha = d.vercierre; P.VISTAS.caja(el, ultimoArg); scrollTo({ top: 0 }); return; }
  };
};

P.TAREAS.push(() => {
  if (P.rol !== "dueno") return [];
  const h = new Date();
  const ayer = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1);
  const a = iso(ayer), d0 = ayer.getTime();
  if (CMB.cierres.some(c => c.id === "cierre-" + a)) return [];
  const hubo = CMB.pedidos.some(p => (P.VENDIDO.includes(p.estado) && enDia(p.t, d0)) || eventoEn(p, "pagado", d0) || eventoEn(p, "entregado", d0) || (cobroDe(p) && cobroDe(p).t && enDia(cobroDe(p).t, d0)));
  if (!hubo) return [];
  const e = esperadoDe(a);
  return [{ i: "caja", t: "Cerrar caja de ayer", s: `${diaCorto(a)} · efectivo esperado ${Qn(e.efectivo)}`, b: "Cerrar", fn: `v:caja/cierre-${a}` }];
});

function semanas(a, b) {
  const out = [];
  for (let s = a; s < b; s += 7 * 864e5) out.push([s, Math.min(s + 7 * 864e5, b)]);
  return out;
}

function graficaSemanas(filas) {
  const W = 640, H = 220, pad = 34, base = H - 26;
  const max = Math.max(1, ...filas.flatMap(x => [x.v, x.g]));
  const bw = (W - pad) / Math.max(1, filas.length);
  const k = v => Math.round(v) >= 1000 ? (v / 1000).toFixed(1) + "k" : String(Math.round(v));
  const alto = v => (H - 44) * v / max;
  return `<svg class="grafica caja-grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas contra gastos por semana">
    ${[0.5, 1].map(r => `<line x1="${pad}" x2="${W}" y1="${(base - (H - 44) * r).toFixed(1)}" y2="${(base - (H - 44) * r).toFixed(1)}" stroke="#e1e4f0"/><text x="0" y="${(base - (H - 44) * r + 4).toFixed(1)}">${k(max * r)}</text>`).join("")}
    <line x1="${pad}" x2="${W}" y1="${base}" y2="${base}" stroke="#d6d9e6"/>
    ${filas.map((x, i) => {
      const w = Math.min(28, bw * 0.32);
      const x0 = pad + i * bw + bw / 2 - w - 2;
      const hv = alto(x.v), hg = alto(x.g);
      return `<rect x="${x0.toFixed(1)}" y="${(base - hv).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(hv, x.v ? 2 : 0).toFixed(1)}" rx="4" fill="#1b2340"><title>Semana del ${dia(x.a)}: ventas ${Q(x.v)}</title></rect>
        <rect x="${(x0 + w + 4).toFixed(1)}" y="${(base - hg).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(hg, x.g ? 2 : 0).toFixed(1)}" rx="4" fill="#f490b8"><title>Semana del ${dia(x.a)}: gastos ${Q(x.g)}</title></rect>
        ${filas.length <= 8 || i % 2 === 0 ? `<text x="${(pad + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${dia(x.a)}</text>` : ""}`;
    }).join("")}
  </svg>`;
}

function hResumen() {
  const [a, b] = rango();
  const vend = CMB.pedidos.filter(p => P.VENDIDO.includes(p.estado) && p.t >= a && p.t < b);
  const ventas = vend.reduce((s, p) => s + p.total, 0);
  const costo = vend.reduce((s, p) => s + costoPedido(p), 0);
  const bruta = ventas - costo;
  const gs = gastosEn(a, b);
  const gastos = gs.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const real = bruta - gastos;
  const sem = semanas(a, b).map(([x, y]) => ({ a: x, v: vend.filter(p => p.t >= x && p.t < y).reduce((s, p) => s + p.total, 0), g: gastosEn(x, y).reduce((s, g) => s + (Number(g.monto) || 0), 0) }));
  const trans = CMB.pedidos.filter(p => p.estado === "revision").sort((x, y) => x.t - y.t);
  const contra = CMB.pedidos.filter(p => p.metodo === "contra" && !cobroDe(p) && !["entregado", "cancelado", "vencido"].includes(p.estado)).sort((x, y) => x.t - y.t);
  const tienda = contra.filter(p => p.entrega.zona === "tienda");
  const domicilio = contra.filter(p => p.entrega.zona !== "tienda");
  const suma = l => l.reduce((s, p) => s + p.total, 0);
  const itemPed = (p, extra) => `<button class="item-c" data-ped="${p.codigo}" title="Abrir el pedido ${p.codigo}"><span><b>${p.codigo}</b> · ${esc(p.cliente.nombre)}<small>${fecha(p.t)} · ${extra}</small></span><span class="der"><b>${Q(p.total)}</b>${P.chipPed(p)}</span></button>`;
  const grupoContra = (titulo, l, nada) => `<div class="caja-grupo"><div class="caja-grupo-cab"><b>${titulo}</b><span>${l.length} · ${Q(suma(l))}</span></div>${l.length ? `<div class="caja-items">${l.map(p => itemPed(p, p.entrega.zona === "tienda" ? "Paga al recoger" : esc(p.entrega.muni || zonaN(p.entrega.zona)))).join("")}</div>` : `<p class="caja-vacio">${nada}</p>`}</div>`;
  return `
    <div class="herr"><div class="chips" role="group" aria-label="Periodo">${PERIODOS.map(([id, n]) => `<button class="chip" data-per="${id}" aria-pressed="${f.per === id}" title="Ver ${n.toLowerCase()}">${n}</button>`).join("")}</div><span class="caja-rango">${dia(a)} – ${dia(b - 1)}</span></div>
    <div class="kpis"><div class="kpis-int caja-kpis">
      <div class="kpi"><span>Ventas</span><strong>${Q(ventas)}</strong><small>${vend.length} pedidos pagados</small></div>
      <div class="kpi"><span>Costo de lo vendido</span><strong>${Q(costo)}</strong><small>Cantidad × costo del producto</small></div>
      <div class="kpi"><span>Utilidad bruta</span><strong>${Qn(bruta)}</strong><small class="${ventas && bruta / ventas < MARGEN_MIN ? "caja-mal" : ""}">Margen ${ventas ? Math.round(bruta / ventas * 100) : 0} %</small></div>
      <div class="kpi"><span>Gastos</span><strong>${Q(gastos)}</strong><small>${gs.length} ${gs.length === 1 ? "gasto" : "gastos"} del periodo</small></div>
      <div class="kpi ${real >= 0 ? "oscuro" : "rosa"}"><span>Utilidad real</span><strong>${Qn(real)}</strong><small>Bruta menos gastos</small></div>
    </div></div>
    <section class="tarjeta-p"><h2 class="con-acc caja-h2">Ventas contra gastos por semana <span class="caja-leyenda"><i class="v"></i>Ventas <i class="g"></i>Gastos</span></h2>${graficaSemanas(sem)}</section>
    <div class="dos">
      <section class="tarjeta-p"><h2 class="con-acc caja-h2">Contra entrega por cobrar <small class="caja-h2-nota">${contra.length} · ${Q(suma(contra))}</small></h2>
        ${grupoContra("A domicilio", domicilio, "Nada pendiente a domicilio.")}
        ${grupoContra("Al recoger en tienda", tienda, "Nadie tiene pendiente pagar al recoger.")}
      </section>
      <section class="tarjeta-p"><h2 class="con-acc caja-h2">Transferencias por confirmar <small class="caja-h2-nota">${trans.length} · ${Q(suma(trans))}</small></h2>
        ${trans.length ? `<div class="caja-items">${trans.map(p => itemPed(p, "comprobante subido")).join("")}</div>` : `<div class="nada">No hay comprobantes por revisar.</div>`}
      </section>
    </div>`;
}

function hGastos() {
  const [a, b] = rango();
  const delPer = gastosEn(a, b).sort((x, y) => y.fecha.localeCompare(x.fecha) || String(y.id).localeCompare(String(x.id)));
  const cats = [...new Set(delPer.map(g => g.cat))].sort();
  if (f.cat && !cats.includes(f.cat)) f.cat = "";
  const q = sinAcentos(f.qg);
  const l = delPer.filter(g => (!f.cat || g.cat === f.cat) && (!q || sinAcentos(g.concepto + " " + g.cat + " " + (g.quien || "")).includes(q)));
  const total = l.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const porCat = {};
  delPer.forEach(g => { porCat[g.cat] = (porCat[g.cat] || 0) + (Number(g.monto) || 0); });
  const top = Object.entries(porCat).sort((x, y) => y[1] - x[1]);
  const maxC = Math.max(1, ...top.map(x => x[1]));
  const totalPer = delPer.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  return `
    <div class="herr">
      <div class="campo"><label for="caja-bg">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="caja-bg" type="search" placeholder="Concepto, categoría o quién" value="${esc(f.qg)}" autocomplete="off"></div></div>
      <button class="btn oscuro" data-acc="nuevo-gasto" title="Anotar un gasto nuevo">${ico("mas")} Nuevo gasto</button>
    </div>
    <div class="herr caja-filtros">
      <div class="chips" role="group" aria-label="Periodo">${PERIODOS.map(([id, n]) => `<button class="chip" data-per="${id}" aria-pressed="${f.per === id}" title="Ver ${n.toLowerCase()}">${n}</button>`).join("")}</div>
      <div class="chips" role="group" aria-label="Categoría">${[["", "Todas"], ...cats.map(c => [c, c])].map(([id, n]) => `<button class="chip" data-gcat="${esc(id)}" aria-pressed="${f.cat === id}" title="Ver ${id ? "solo " + esc(n) : "todas las categorías"}">${esc(n)} <small>${id ? delPer.filter(g => g.cat === id).length : delPer.length}</small></button>`).join("")}</div>
    </div>
    <div class="dos">
      <section class="tarjeta-p"><h2 class="con-acc caja-h2">Gastos <small class="caja-h2-nota">${l.length} · ${Q(total)}</small></h2>${l.length ? `
        <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Fecha</th><th>Categoría</th><th>Concepto</th><th class="der">Monto</th><th>Pago</th><th>Quién</th><th></th></tr></thead><tbody>
          ${l.map((g, i) => `<tr class="${anim(i).replace(/^ /, "")}"><td class="peq">${diaCorto(g.fecha)}</td><td>${esc(g.cat)}</td><td>${esc(g.concepto)}</td><td class="der"><b>${Q(g.monto)}</b></td><td class="peq">${g.efectivo === false ? "Otro medio" : "Efectivo"}</td><td class="peq">${esc(g.quien || "")}</td><td><button class="lapiz" data-gasto="${esc(g.id)}" aria-label="Editar ${esc(g.concepto)}" title="Editar o quitar este gasto">${ico("lapiz")}</button></td></tr>`).join("")}
          <tr class="caja-total"><td colspan="3">Total</td><td class="der">${Q(total)}</td><td colspan="3"></td></tr>
        </tbody></table></div>
        <div class="lista-movil">${l.map(g => `<button class="item-m" data-gasto="${esc(g.id)}" title="Editar o quitar este gasto"><span><b>${esc(g.concepto)}</b><br><small>${diaCorto(g.fecha)} · ${esc(g.cat)}${g.efectivo === false ? " · otro medio" : ""}</small></span><span class="der">${Q(g.monto)}</span></button>`).join("")}<div class="caja-total-m"><span>Total</span><b>${Q(total)}</b></div></div>`
        : `<div class="nada">${delPer.length ? "Sin resultados." : "No hay gastos en este periodo."}</div>`}
      </section>
      <section class="tarjeta-p"><h2 class="con-acc caja-h2">Por categoría <small class="caja-h2-nota">${Q(totalPer)}</small></h2>${top.length ? `<div class="barras-h">${top.map(([c, v]) => `<div class="barra-h"><div><span>${esc(c)}</span><b class="num">${Q(v)}</b></div><i><b style="--v:${(v / maxC).toFixed(3)}"></b></i></div>`).join("")}</div>` : `<div class="nada">Sin gastos.</div>`}</section>
    </div>`;
}

function editarGasto(id) {
  const orig = id ? CMB.gastos.find(g => g.id === id) : null;
  const g = orig ? { ...orig } : { fecha: hoyISO(), cat: "", concepto: "", monto: "", efectivo: true };
  const sugeridas = [...new Set([...CATS, ...CMB.gastos.map(x => x.cat).filter(Boolean)])];
  const d = $("#dialogo");
  abrir(d, `<h2>${orig ? "Editar gasto" : "Nuevo gasto"}</h2>
    ${orig && orig.ref ? `<div class="alerta" style="margin-bottom:var(--s4)">Este gasto lo registró el pago de ${esc(orig.ref)} en Compras.</div>` : ""}
    <form id="f-gasto" class="rejilla-campos" novalidate>
      <div class="campo"><label for="ga-f">Fecha</label><input class="entrada-texto" id="ga-f" type="date" value="${esc(g.fecha)}"><span class="error"></span></div>
      <div class="campo"><label for="ga-m">Monto (Q)</label><input class="entrada-texto" id="ga-m" inputmode="decimal" value="${esc(g.monto)}" data-enfoque><span class="error"></span></div>
      <div class="campo todo"><label for="ga-c">Categoría</label><input class="entrada-texto" id="ga-c" list="ga-cats" value="${esc(g.cat)}" placeholder="Escoge o escribe una"><datalist id="ga-cats">${sugeridas.map(c => `<option value="${esc(c)}">`).join("")}</datalist><span class="error"></span></div>
      <div class="campo todo"><label for="ga-k">Concepto</label><input class="entrada-texto" id="ga-k" value="${esc(g.concepto)}" placeholder="Ej.: Bolsas con logo"><span class="error"></span></div>
      <label class="casilla todo"><input type="checkbox" id="ga-e" ${g.efectivo !== false ? "checked" : ""}> Se pagó con efectivo de la caja</label>
      <div class="todo caja-dlg-botones">
        ${orig ? `<button type="button" class="btn claro" id="ga-quitar" style="--tinta:var(--rojo)" title="Quitar este gasto">Quitar</button>` : "<span></span>"}
        <span class="caja-botones"><button type="button" class="btn claro" data-cerrar title="Cerrar sin guardar">Cancelar</button><button type="submit" class="btn oscuro" title="Guardar el gasto">Guardar</button></span>
      </div>
    </form>`);
  const fm = $("#f-gasto", d);
  fm.onsubmit = e => {
    e.preventDefault();
    const err = (idc, m) => { const k = $("#" + idc, d).closest(".campo"); k.classList.toggle("mal", !!m); $(".error", k).textContent = m || ""; return !m; };
    const fe = $("#ga-f", d).value;
    const monto = Math.round(num($("#ga-m", d).value) * 100) / 100;
    const cat = $("#ga-c", d).value.trim();
    const concepto = $("#ga-k", d).value.trim();
    const ok = [
      err("ga-f", /^\d{4}-\d{2}-\d{2}$/.test(fe) ? "" : "Escoge la fecha."),
      err("ga-m", monto > 0 ? "" : "Escribe un monto mayor a cero."),
      err("ga-c", cat.length >= 2 ? "" : "Escoge o escribe la categoría."),
      err("ga-k", concepto.length >= 2 ? "" : "Escribe el concepto.")
    ].every(Boolean);
    if (!ok) return;
    const obj = { ...g, fecha: fe, monto, cat, concepto, efectivo: $("#ga-e", d).checked, quien: orig ? (orig.quien || quien()) : quien() };
    if (!orig) obj.id = "g" + Date.now().toString(36);
    CMB.guardarEn("gastos", obj, orig ? "Editó gasto" : "Registró gasto");
    cerrar(d);
    aviso(`Gasto de ${Q(monto)} guardado.`);
  };
  const q = $("#ga-quitar", d);
  if (q) q.onclick = async () => {
    cerrar(d);
    const r = await preguntar({ titulo: "Quitar el gasto", texto: `${esc(orig.concepto)} · ${Q(orig.monto)}. Se borra para siempre.`, aceptar: "Quitar", peligro: true });
    if (r) { CMB.quitarDe("gastos", orig.id, "Quitó gasto"); aviso("Gasto quitado."); }
  };
}

function armarCierre() {
  const e = esperadoDe(f.fecha);
  const contado = Math.round(num(f.contado) * 100) / 100;
  return {
    id: "cierre-" + f.fecha, fecha: f.fecha, esperado: e.efectivo, contado, diferencia: Math.round((contado - e.efectivo) * 100) / 100, nota: f.nota.trim(), quien: quien(), t: Date.now(),
    detalle: { transferencias: e.sT, nTransferencias: e.trans.length, tarjeta: e.sK, nTarjeta: e.tarjeta.length, contra: e.sC, nContra: e.contra.length, gastos: e.sG, nGastos: e.gastos.length }
  };
}

function textoDif(dif) {
  if (Math.abs(dif) < 0.005) return { cl: "bien", t: "Cuadra exacto" };
  return dif > 0 ? { cl: "mal", t: `Sobran ${Q(dif)}` } : { cl: "mal", t: `Faltan ${Q(-dif)}` };
}

function pintarDiferencia(el) {
  const out = $("#caja-dif", el);
  if (!out) return;
  if (String(f.contado).trim() === "" || isNaN(num(f.contado))) { out.className = "caja-dif"; out.innerHTML = `<span>Diferencia</span><b>Escribe lo contado</b>`; return; }
  const e = esperadoDe(f.fecha);
  const dif = Math.round((num(f.contado) - e.efectivo) * 100) / 100;
  const x = textoDif(dif);
  out.className = "caja-dif " + x.cl;
  out.innerHTML = `<span>Diferencia</span><b>${x.t}</b>`;
}

function hCierre() {
  const hoy = hoyISO();
  if (f.fecha > hoy) f.fecha = hoy;
  const ya = CMB.cierres.find(c => c.id === "cierre-" + f.fecha);
  if (f.cargada !== f.fecha) { f.cargada = f.fecha; f.contado = ya ? String(ya.contado) : ""; f.nota = ya ? (ya.nota || "") : ""; }
  const e = esperadoDe(f.fecha);
  const lineaCob = x => lineaPed({ ...x.p, total: x.monto }, `${x.p.entrega.zona === "tienda" ? "Pagó al recoger en tienda" : "Cobrado al entregar"}${x.quien ? " · " + esc(x.quien) : ""}`);
  const lineaPed = (p, txt) => `<button class="item-c" data-ped="${p.codigo}" title="Abrir el pedido ${p.codigo}"><span><b>${p.codigo}</b> · ${esc(p.cliente.nombre)}<small>${txt}</small></span><span class="der"><b>${Q(p.total)}</b></span></button>`;
  const bloque = (titulo, ayuda, total, n, cl, lista) => `<details class="caja-bloque ${cl}"${n && n <= 4 ? " open" : ""}><summary><span><b>${titulo}</b><small>${ayuda}</small></span><span class="caja-monto">${cl === "resta" && total ? "−" : ""}${Q(total)}<small>${n} ${n === 1 ? "movimiento" : "movimientos"}</small></span></summary>${n ? `<div class="caja-items">${lista}</div>` : `<p class="caja-vacio">Nada este día.</p>`}</details>`;
  const q = sinAcentos(f.qc);
  const cierres = [...CMB.cierres].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const lc = cierres.filter(c => !q || sinAcentos(diaCorto(c.fecha) + " " + c.fecha + " " + (c.nota || "") + " " + (c.quien || "")).includes(q));
  return `
    <div class="herr caja-dia">
      <div class="campo"><label for="caja-f">Día</label><input class="entrada-texto" id="caja-f" type="date" max="${hoy}" value="${f.fecha}"></div>
      <div class="caja-botones"><button class="btn claro chico" data-acc="dia-ant" title="Ver el día anterior">${ico("flecha", 'style="transform:scaleX(-1)"')} Día anterior</button><button class="btn claro chico" data-acc="dia-sig" ${f.fecha >= hoy ? "disabled" : ""} title="Ver el día siguiente">Día siguiente ${ico("flecha")}</button>${f.fecha !== hoy ? `<button class="btn claro chico" data-acc="hoy" title="Volver a hoy">Hoy</button>` : ""}</div>
    </div>
    <p class="caja-fecha-larga">${esc(diaLargo(f.fecha))}</p>
    ${ya ? `<div class="alerta bien">Esta caja ya se cerró con ${Q(ya.contado)} contados (${esc(textoDif(ya.diferencia).t)}). La cerró ${esc(ya.quien || "")} (${fecha(ya.t || ms(ya.fecha))}). Si vuelves a cerrar, se reemplaza.</div>` : ""}
    <div class="dos">
      <section class="tarjeta-p"><h2>Lo esperado</h2>
        ${bloque("Transferencias aprobadas", "Van al banco, no a la caja", e.sT, e.trans.length, "banco", e.trans.map(p => lineaPed(p, "Pago aprobado este día")).join(""))}
        ${e.tarjeta.length ? bloque("Contra entrega con tarjeta", "Cobrado con POS: va al banco", e.sK, e.tarjeta.length, "banco", e.tarjeta.map(x => lineaCob(x)).join("")) : ""}
        ${bloque("Efectivo de contra entrega", "Cobrado en efectivo este día", e.sC, e.contra.length, "suma", e.contra.map(x => lineaCob(x)).join(""))}
        ${bloque("Gastos pagados en efectivo", "Salieron de la caja este día", e.sG, e.gastos.length, "resta", e.gastos.map(g => `<div class="item-c caja-gasto"><span><b>${esc(g.concepto)}</b><small>${esc(g.cat)}</small></span><span class="der"><b>${Q(g.monto)}</b></span></div>`).join(""))}
        <div class="caja-esperado"><span>Efectivo esperado en caja</span><b>${Qn(e.efectivo)}</b></div>
      </section>
      <section class="tarjeta-p caja-contar"><h2>Lo contado</h2>
        <div class="campo"><label for="caja-contado">Efectivo contado (Q)</label><input class="entrada-texto caja-contado" id="caja-contado" data-k="contado" inputmode="decimal" autocomplete="off" value="${esc(f.contado)}" placeholder="0.00"></div>
        <div id="caja-dif" class="caja-dif"></div>
        <div class="campo"><label for="caja-nota">Nota <span class="ayuda">(opcional)</span></label><textarea class="entrada-texto" id="caja-nota" placeholder="Ej.: faltó cambio para un billete de Q 200">${esc(f.nota)}</textarea></div>
        <div class="caja-botones"><button class="btn claro" data-acc="imprimir-cierre" title="Imprimir el cierre de este día">${ico("imprimir")} Imprimir cierre</button><button class="btn oscuro" data-acc="cerrar-caja" title="Guardar el cierre de caja de este día">${ico("candado")} ${ya ? "Volver a cerrar" : "Cerrar caja"}</button></div>
      </section>
    </div>
    <section class="tarjeta-p"><h2 class="con-acc caja-h2">Historial de cierres <small class="caja-h2-nota">${cierres.length}</small></h2>
      ${cierres.length > 10 ? `<div class="campo caja-bc"><label for="caja-bc" class="sr">Buscar en el historial</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="caja-bc" type="search" placeholder="Fecha, nota o quién" value="${esc(f.qc)}" autocomplete="off"></div></div>` : ""}
      ${lc.length ? `
      <div class="desplaza tabla-movil-oculta"><table class="tabla-p"><thead><tr><th>Día</th><th class="der">Esperado</th><th class="der">Contado</th><th class="der">Diferencia</th><th>Quién</th><th>Nota</th><th></th></tr></thead><tbody>
        ${lc.map(c => { const x = textoDif(c.diferencia); return `<tr><td><button class="caja-link" data-vercierre="${c.fecha}" title="Ver el cierre de este día">${diaCorto(c.fecha)}</button></td><td class="der">${Qn(c.esperado)}</td><td class="der">${Q(c.contado)}</td><td class="der"><span class="caja-pill ${x.cl}">${x.t}</span></td><td class="peq">${esc(c.quien || "")}</td><td class="peq">${esc(c.nota || "")}</td><td><button class="lapiz" data-impcierre="${c.id}" aria-label="Imprimir el cierre del ${diaCorto(c.fecha)}" title="Imprimir este cierre">${ico("imprimir")}</button></td></tr>`; }).join("")}
      </tbody></table></div>
      <div class="lista-movil">${lc.map(c => { const x = textoDif(c.diferencia); return `<button class="item-m" data-vercierre="${c.fecha}" title="Ver el cierre de este día"><span><b>${diaCorto(c.fecha)}</b><br><small>Esperado ${Qn(c.esperado)} · ${esc(c.quien || "")}</small></span><span class="der">${Q(c.contado)}<br><span class="caja-pill ${x.cl}">${x.t}</span></span></button>`; }).join("")}</div>`
      : `<div class="nada">${cierres.length ? "Sin resultados." : "Todavía no hay cierres. El primero queda aquí en cuanto cierres la caja."}</div>`}
    </section>`;
}

async function cerrarCaja() {
  const el = $("#vista");
  if (String(f.contado).trim() === "" || isNaN(num(f.contado)) || num(f.contado) < 0) {
    aviso("Escribe cuánto efectivo contaste.", { tipo: "mal" });
    const i = $("#caja-contado", el);
    if (i) { i.closest(".campo").classList.add("mal"); i.focus(); }
    return;
  }
  if (f.fecha > hoyISO()) { aviso("No se puede cerrar un día que todavía no llega.", { tipo: "mal" }); return; }
  const c = armarCierre();
  const ya = CMB.cierres.find(x => x.id === c.id);
  if (ya) {
    const r = await preguntar({ titulo: "Volver a cerrar", texto: `La caja del ${esc(diaCorto(c.fecha))} ya tiene un cierre de ${Q(ya.contado)}. El nuevo lo reemplaza.`, aceptar: "Reemplazar" });
    if (!r) return;
  }
  CMB.guardarEn("cierres", c, "Cerró caja");
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest("#vista")) document.activeElement.blur();
  P.repintar();
  const x = textoDif(c.diferencia);
  aviso(`Caja del ${esc(diaCorto(c.fecha))} cerrada. ${esc(x.t)}.`, { accion: "Imprimir", fn: () => imprimirCierre(c, true) });
}

function imprimirCierre(c, guardado) {
  const d = c.detalle || {};
  const x = textoDif(c.diferencia);
  const contadoTxt = guardado || String(f.contado).trim() !== "" ? Q(c.contado) : "________";
  P.imprimir(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cierre de caja ${c.fecha}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><style>
    @page{size:letter;margin:16mm}*{box-sizing:border-box}html,body{margin:0}body{font-family:Archivo,sans-serif;color:#0a0f1f;font-size:12px;line-height:1.4;max-width:520px}
    .cab{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:3px solid #0a0f1f;padding-bottom:10px;margin-bottom:18px}
    .marca{display:flex;align-items:center;gap:8px;font-weight:900;font-size:22px;letter-spacing:.06em;font-stretch:125%}
    .doc{text-align:right}.doc b{display:block;font-size:18px;font-weight:900;font-stretch:80%;letter-spacing:.04em}.doc span{color:#4e5774}
    .et{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#4e5774;font-weight:700;margin:16px 0 4px}
    .fila{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #d6d9e6}.fila span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
    .fila small{color:#4e5774}
    .fuerte{border-top:2px solid #0a0f1f;border-bottom:0;font-weight:900;font-size:14px;margin-top:4px}
    .dif{margin-top:12px;padding:10px 12px;border:2px solid #0a0f1f;border-radius:8px;display:flex;justify-content:space-between;font-weight:900;font-size:14px}
    .nota{margin-top:16px;padding:10px 12px;border-radius:8px;background:#eef0f8}
    .firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:64px}.firmas div{border-top:1px solid #0a0f1f;padding-top:6px;text-align:center;color:#4e5774}
  </style></head><body>
    <div class="cab"><span class="marca"><svg width="26" height="26" viewBox="0 0 32 32"><path d="M16 3 30 28h-7.6L16 16.6 9.6 28H2Z" fill="#0a0f1f"/><path d="M16 3l4.5 8H11.5Z" fill="#f490b8"/></svg>CUMBRE</span><div class="doc"><span>Cierre de caja</span><b>${esc(diaCorto(c.fecha))}</b><span>${esc(diaLargo(c.fecha))}</span></div></div>
    <div class="et">Banco</div>
    <div class="fila"><span>Transferencias aprobadas <small>(${d.nTransferencias || 0})</small></span><span>${Q(d.transferencias || 0)}</span></div>
    ${d.nTarjeta ? `<div class="fila"><span>Contra entrega con tarjeta <small>(${d.nTarjeta})</small></span><span>${Q(d.tarjeta || 0)}</span></div>` : ""}
    <div class="et">Efectivo</div>
    <div class="fila"><span>Contra entrega cobrado <small>(${d.nContra || 0})</small></span><span>${Q(d.contra || 0)}</span></div>
    <div class="fila"><span>Gastos pagados en efectivo <small>(${d.nGastos || 0})</small></span><span>−${Q(d.gastos || 0)}</span></div>
    <div class="fila fuerte"><span>Efectivo esperado</span><span>${Qn(c.esperado)}</span></div>
    <div class="fila"><span>Efectivo contado</span><span>${contadoTxt}</span></div>
    ${guardado || String(f.contado).trim() !== "" ? `<div class="dif"><span>Diferencia</span><span>${esc(x.t)}</span></div>` : ""}
    ${c.nota ? `<div class="nota"><div class="et" style="margin-top:0">Nota</div>${esc(c.nota)}</div>` : ""}
    <div class="firmas"><div>Contó · ${esc(c.quien || "")}</div><div>Revisó</div></div>
  </body></html>`);
}

function hCostos() {
  const q = sinAcentos(f.qk);
  const todos = [...CMB.productos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const l = todos.filter(p => (!f.kcat || p.cat === f.kcat) && (!q || sinAcentos(p.nombre + " " + (p.marca || "")).includes(q)));
  const margen = p => p.precio ? (p.precio - (p.costo || 0)) / p.precio : 0;
  const bajos = todos.filter(p => p.activo !== false && margen(p) < MARGEN_MIN).length;
  const activos = todos.filter(p => p.activo !== false && p.precio);
  const prom = activos.length ? activos.reduce((a, p) => a + margen(p), 0) / activos.length : 0;
  const sinCosto = todos.filter(p => !p.costo).length;
  return `
    <div class="kpis"><div class="kpis-int">
      <div class="kpi oscuro"><span>Margen promedio</span><strong>${Math.round(prom * 100)} %</strong><small>Productos visibles</small></div>
      <div class="kpi ${bajos ? "rosa" : ""}"><span>Bajo 30 %</span><strong>${bajos}</strong><small>Productos con margen bajo</small></div>
      <div class="kpi"><span>Sin costo</span><strong>${sinCosto}</strong><small>Ponles costo para medir</small></div>
      <div class="kpi"><span>Productos</span><strong>${todos.length}</strong><small>${activos.length} visibles</small></div>
    </div></div>
    <div class="herr">
      <div class="campo"><label for="caja-bk">Buscar</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="caja-bk" type="search" placeholder="Nombre o marca" value="${esc(f.qk)}" autocomplete="off"></div></div>
      <p class="caja-ayuda">El costo se guarda al salir del campo. Al recibir mercadería se recalcula como promedio.</p>
    </div>
    <div class="chips" role="group" aria-label="Categoría">${[{ id: "", nombre: "Todas" }, ...CMB.categorias].map(c => `<button class="chip" data-kcat="${c.id}" aria-pressed="${f.kcat === c.id}" title="Ver ${c.id ? esc(c.nombre) : "todas las categorías"}">${esc(c.nombre)} <small>${todos.filter(p => !c.id || p.cat === c.id).length}</small></button>`).join("")}</div>
    <section class="tarjeta-p">${l.length ? `<div class="caja-costos" role="table" aria-label="Costos y márgenes">
      <div class="caja-c-fila caja-c-cab" role="row"><span role="columnheader">Producto</span><span role="columnheader">Categoría</span><span role="columnheader" class="der">Precio</span><span role="columnheader" class="der">Costo (Q)</span><span role="columnheader" class="der">Margen Q</span><span role="columnheader" class="der">Margen %</span></div>
      ${l.map((p, i) => { const m = margen(p); return `<div class="caja-c-fila${anim(i)}" role="row" data-fila="${p.id}">
        <span role="cell" class="caja-c-prod"><img src="${img(p)}" alt=""><span><b>${esc(p.nombre)}</b><small>${esc(p.marca || "")}${p.activo === false ? " · oculto" : ""}</small></span></span>
        <span role="cell" class="caja-c-cat">${esc(catN(p.cat))}</span>
        <span role="cell" class="der caja-c-precio"><small>Precio</small>${Q(p.precio)}</span>
        <span role="cell" class="der caja-c-costo"><label class="sr" for="cc-${p.id}">Costo de ${esc(p.nombre)}</label><input class="entrada-texto" id="cc-${p.id}" data-k="costo-${p.id}" data-costo="${p.id}" inputmode="decimal" autocomplete="off" value="${p.costo != null ? esc(p.costo) : ""}" placeholder="0.00"></span>
        <span role="cell" class="der caja-c-mq ${m < MARGEN_MIN ? "caja-mal" : ""}" data-mq><small>Margen</small>${Qn(p.precio - (p.costo || 0))}</span>
        <span role="cell" class="der caja-c-mp ${m < MARGEN_MIN ? "caja-mal" : ""}" data-mp>${Math.round(m * 100)} %</span>
      </div>`; }).join("")}
    </div>` : `<div class="nada">Sin resultados.</div>`}</section>`;
}

function pintarMargen(inp) {
  const p = CMB.producto(inp.dataset.costo);
  const fila = inp.closest("[data-fila]");
  if (!p || !fila) return;
  const c = inp.value.trim() === "" ? 0 : num(inp.value);
  const okN = !isNaN(c) && c >= 0;
  inp.classList.toggle("caja-input-mal", !okN);
  if (!okN) return;
  const m = p.precio ? (p.precio - c) / p.precio : 0;
  const mq = $("[data-mq]", fila), mp = $("[data-mp]", fila);
  mq.innerHTML = `<small>Margen</small>${Qn(p.precio - c)}`;
  mp.textContent = `${Math.round(m * 100)} %`;
  mq.classList.toggle("caja-mal", m < MARGEN_MIN);
  mp.classList.toggle("caja-mal", m < MARGEN_MIN);
}

function guardarCosto(inp) {
  const p = CMB.producto(inp.dataset.costo);
  if (!p) return;
  const txt = inp.value.trim();
  const c = txt === "" ? 0 : Math.round(num(txt) * 100) / 100;
  if (isNaN(c) || c < 0) { aviso("El costo debe ser un número de cero o más.", { tipo: "mal" }); return; }
  if (c === (p.costo || 0)) return;
  CMB.guardarProducto({ ...p, costo: c });
  aviso(`Costo de ${esc(p.nombre)}: ${Q(c)}.`);
}

if (/^#\/caja/.test(location.hash)) P.pintar();
