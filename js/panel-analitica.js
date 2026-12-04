const P = window.PANEL;
const { $, ico, esc, Q, fecha, dia, img, sinAcentos, leer, guardar, repintar } = P;
const DIA = 864e5;
const PERIODOS = [["7", "7 días"], ["30", "30 días"], ["todo", "Todo"]];
const SECCIONES = { portada: "Portada", categorias: "Categorías", tienda: "Tienda", kit: "Arma tu kit", consulta: "Consulta de pedido" };
const ORIGENES = { instagram: "Instagram", directo: "Directo", whatsapp: "WhatsApp", google: "Google", facebook: "Facebook" };
const COLORES = { instagram: "var(--rosa)", directo: "var(--carbon)", whatsapp: "var(--verde)", google: "var(--lila)", facebook: "var(--cielo)" };
const EXTRA = ["var(--acero)", "#8d939c", "var(--rosa-osc)", "#c9ccd2"];
const PASOS = [["visita", "Visitaron la tienda"], ["ver", "Vieron un producto"], ["agregar", "Agregaron a la canasta"], ["pago", "Abrieron el pago"], ["compra", "Compraron"]];

const fA = { per: leer("cumbre.an.per", "30"), q: "", todas: false };
let entradaA = "";
document.addEventListener("panel:pintado", e => { if (e.detail.vista !== "analitica") entradaA = ""; });

const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const nombreOrigen = o => ORIGENES[o] || (o ? o.charAt(0).toUpperCase() + o.slice(1) : "Sin dato");
const nombreSeccion = s => SECCIONES[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Sin dato");
const nombreProd = id => { const p = CMB.producto(id); return p ? p.nombre : "Producto que ya no existe"; };
const plural = (n, uno, varios) => `${n.toLocaleString("es-GT")} ${n === 1 ? uno : varios}`;

function rango(todos) {
  const hoy0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const fin = hoy0 + DIA;
  if (fA.per === "todo") {
    let min = fin - DIA;
    for (const e of todos) if (e.t < min) min = e.t;
    return [new Date(new Date(min).setHours(0, 0, 0, 0)).getTime(), fin];
  }
  return [fin - Number(fA.per) * DIA, fin];
}

function graficaVisitas(dias) {
  const W = 640, H = 220, pad = 28;
  const max = Math.max(1, ...dias.map(d => d.v));
  const bw = (W - pad) / dias.length;
  const cada = Math.ceil(dias.length / 12);
  return `<svg class="grafica an-grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitas por día">
    ${[0.5, 1].map(k => `<line x1="${pad}" x2="${W}" y1="${H - 24 - (H - 40) * k}" y2="${H - 24 - (H - 40) * k}" stroke="#e1e4f0"/><text x="0" y="${H - 20 - (H - 40) * k}">${Math.round(max * k)}</text>`).join("")}
    ${dias.map((d, i) => { const h = (H - 40) * d.v / max; const x = pad + i * bw + bw * 0.18; return `<rect x="${x.toFixed(1)}" y="${(H - 24 - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(h, d.v ? 2 : 0).toFixed(1)}" rx="${Math.min(4, bw * 0.2).toFixed(1)}" fill="${i === dias.length - 1 ? "#f490b8" : "#1b2340"}"><title>${dia(d.t)}: ${plural(d.v, "visita", "visitas")}</title></rect>${dias.length <= 16 || i % cada === 0 ? `<text x="${(x + bw * 0.32).toFixed(1)}" y="${H - 6}" text-anchor="middle">${new Date(d.t).getDate()}</text>` : ""}`; }).join("")}
  </svg>`;
}

function dona(partes, total) {
  const R = 52, C = 2 * Math.PI * R;
  let ac = 0;
  return `<svg class="an-dona" viewBox="0 0 140 140" role="img" aria-label="Visitas por origen">
    <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--tiza)" stroke-width="22"/>
    ${partes.map(p => { const largo = total ? p.n / total * C : 0; const s = `<circle class="an-dona-p" cx="70" cy="70" r="${R}" fill="none" stroke="${p.c}" stroke-width="22" stroke-dasharray="${Math.max(0, largo - 1.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-ac).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(p.n2)}: ${p.n}</title></circle>`; ac += largo; return s; }).join("")}
    <text x="70" y="68" text-anchor="middle" class="an-dona-n">${total.toLocaleString("es-GT")}</text>
    <text x="70" y="86" text-anchor="middle" class="an-dona-t">visitas</text>
  </svg>`;
}

const barra = (v, i, extra = "") => `<i class="an-barra ${extra}"><b style="--v:${Math.max(0, Math.min(1, v)).toFixed(3)};--i:${i}"></b></i>`;

P.VISTAS.analitica = el => {
  const act = document.activeElement;
  const foco = act && act.id === "b-ab" ? { s: act.selectionStart, e: act.selectionEnd } : null;
  const clave = "analitica/" + fA.per;
  const animar = entradaA !== clave;
  entradaA = clave;
  const todos = CMB.analitica;
  const [a, b] = rango(todos);
  const ev = todos.filter(e => e.t >= a && e.t < b);
  const sesiones = tipo => { const s = new Set(); for (const e of ev) if (!tipo || e.tipo === tipo) s.add(e.s); return s.size; };
  const visitas = sesiones();
  const paso = { visita: visitas, ver: sesiones("ver"), agregar: sesiones("agregar"), pago: sesiones("pago"), compra: sesiones("compra") };
  const conv = visitas ? paso.compra / visitas * 100 : 0;

  const vistas = {}, agregados = {};
  for (const e of ev) {
    if (e.tipo === "ver" && e.id) vistas[e.id] = (vistas[e.id] || 0) + 1;
    if (e.tipo === "agregar" && e.id) agregados[e.id] = (agregados[e.id] || 0) + 1;
  }
  const top = Object.entries(vistas).sort((x, y) => y[1] - x[1]).slice(0, 10);
  const maxV = top.length ? top[0][1] : 0;
  const umbral = Math.max(4, maxV * 0.5);

  const abandonos = ev.filter(e => e.tipo === "abandono").sort((x, y) => y.t - x.t);
  const sinCerrar = abandonos.reduce((s, e) => s + (Number(e.total) || 0), 0);
  const q = sinAcentos(fA.q);
  const abFil = abandonos.filter(e => !q || sinAcentos((e.ids || []).map(nombreProd).join(" ")).includes(q));
  const abVer = fA.todas || q ? abFil : abFil.slice(0, 10);

  const busq = new Map();
  for (const e of ev) if (e.tipo === "buscar" && e.q) {
    const k = sinAcentos(String(e.q).trim());
    if (!k) continue;
    const x = busq.get(k) || { q: String(e.q).trim(), n: 0, cero: 0, ult: 0, res: 0 };
    x.n++;
    if (!Number(e.n)) x.cero++;
    if (e.t >= x.ult) { x.ult = e.t; x.q = String(e.q).trim(); x.res = Number(e.n) || 0; }
    busq.set(k, x);
  }
  const masBuscadas = [...busq.values()].sort((x, y) => y.n - x.n).slice(0, 10);
  const sinRes = [...busq.values()].filter(x => x.cero).sort((x, y) => y.cero - x.cero || y.ult - x.ult);
  const totalBusq = [...busq.values()].reduce((s, x) => s + x.n, 0);

  const salidas = {};
  for (const e of ev) if (e.tipo === "salida") salidas[e.donde || ""] = (salidas[e.donde || ""] || 0) + 1;
  const salL = Object.entries(salidas).sort((x, y) => y[1] - x[1]);
  const totalSal = salL.reduce((s, x) => s + x[1], 0);

  const origenes = {};
  for (const e of ev) if (e.tipo === "visita") origenes[e.origen || ""] = (origenes[e.origen || ""] || 0) + 1;
  let extra = 0;
  const oriL = Object.entries(origenes).sort((x, y) => y[1] - x[1]).map(([o, n]) => ({ o, n, n2: nombreOrigen(o), c: COLORES[o] || EXTRA[extra++ % EXTRA.length] }));
  const totalOri = oriL.reduce((s, x) => s + x.n, 0);

  const nd = Math.max(1, Math.min(120, Math.round((b - a) / DIA)));
  const porDia = Array.from({ length: nd }, (_, i) => ({ t: b - (nd - i) * DIA, s: new Set() }));
  for (const e of ev) { const i = nd - Math.ceil((b - e.t) / DIA); if (porDia[i]) porDia[i].s.add(e.s); }
  const dias = porDia.map(d => ({ t: d.t, v: d.s.size }));

  const kpi = (t, n, s, cls = "") => `<div class="kpi ${cls}"><span>${t}</span><strong>${n}</strong><small>${s}</small></div>`;
  el.innerHTML = `
    <div class="herr an-herr">
      <div class="chips" role="group" aria-label="Periodo">${PERIODOS.map(([id, n]) => `<button class="chip" data-per="${id}" aria-pressed="${id === fA.per}" title="Ver los datos de ${id === "todo" ? "todo el tiempo" : "los últimos " + n}">${n}</button>`).join("")}</div>
      <p class="an-nota">Datos de esta demo: se guardan en el navegador.</p>
    </div>
    ${!ev.length ? `<div class="nada">Todavía no hay visitas registradas en este periodo.</div>` : `
    <div class="kpis an-kpis ${animar ? "an-entra" : ""}"><div class="kpis-int">
      ${kpi("Visitas", visitas.toLocaleString("es-GT"), `${dia(a)} – ${dia(b - 1)}`, "oscuro")}
      ${kpi("Vieron un producto", paso.ver.toLocaleString("es-GT"), `${pct(paso.ver, visitas)} % de las visitas`)}
      ${kpi("A la canasta", paso.agregar.toLocaleString("es-GT"), `${pct(paso.agregar, visitas)} % de las visitas`)}
      ${kpi("Abrieron el pago", paso.pago.toLocaleString("es-GT"), `${pct(paso.pago, visitas)} % de las visitas`)}
      ${kpi("Compraron", paso.compra.toLocaleString("es-GT"), `${plural(paso.compra, "compra", "compras")}`)}
      ${kpi("Conversión", conv.toLocaleString("es-GT", { maximumFractionDigits: 1 }) + " %", "Compras ÷ visitas", "rosa")}
    </div></div>
    <div class="an-rejilla ${animar ? "an-entra" : ""}">
      <section class="tarjeta-p an-caja"><h2>Embudo de compra</h2>
        <ol class="an-embudo">${PASOS.map(([k, n], i) => { const v = paso[k]; const ant = i ? paso[PASOS[i - 1][0]] : v; const pasa = i ? pct(v, ant) : 100; return `<li class="an-paso">
          <div class="an-paso-cab"><span>${n}</span><b class="num">${v.toLocaleString("es-GT")}</b></div>
          ${barra(visitas ? v / visitas : 0, i, i === PASOS.length - 1 ? "rosa" : "")}
          <small>${i ? `Pasa el <b>${pasa} %</b> del paso anterior · se pierde el ${Math.max(0, 100 - pasa)} %` : "Todas las sesiones del periodo"}</small>
        </li>`; }).join("")}</ol>
      </section>
      <section class="tarjeta-p an-caja"><h2>De dónde llegan</h2>
        ${totalOri ? `<div class="an-origen">${dona(oriL, totalOri)}<ul class="an-leyenda">${oriL.map(o => `<li><i style="background:${o.c}"></i><span>${esc(o.n2)}</span><b class="num">${pct(o.n, totalOri)} %</b><small>${o.n.toLocaleString("es-GT")}</small></li>`).join("")}</ul></div>` : `<div class="nada">Sin visitas con origen.</div>`}
      </section>
    </div>
    <section class="tarjeta-p"><h2>Visitas por día</h2>${graficaVisitas(dias)}</section>
    <section class="tarjeta-p an-caja"><h2>Productos más vistos</h2>
      ${top.length ? `<div class="desplaza"><table class="tabla-p an-tabla an-ancha"><thead><tr><th>Producto</th><th class="der">Vistas</th><th class="der">A la canasta</th><th class="der" title="Qué parte de las vistas termina en la canasta">% a canasta</th></tr></thead><tbody>
        ${top.map(([id, v]) => { const ag = agregados[id] || 0; const pc = v ? ag / v * 100 : 0; const alerta = v >= umbral && pc < 10; return `<tr>
          <td class="an-prin"><div class="prod-celda an-prod"><img src="${img(CMB.producto(id), null, 120)}" alt="" loading="lazy"><span><b>${esc(nombreProd(id))}</b>${alerta ? `<span class="estado revision an-alerta" title="Muchas personas lo ven, pero menos del 10 % lo agrega a la canasta. Revisa precio, fotos o tallas.">Mucho interés, poca compra</span>` : ""}</span></div></td>
          <td class="der" data-l="Vistas">${v}</td>
          <td class="der" data-l="A la canasta">${ag}</td>
          <td class="der" data-l="% a canasta"><b>${pc.toLocaleString("es-GT", { maximumFractionDigits: pc < 10 ? 1 : 0 })} %</b></td>
        </tr>`; }).join("")}
      </tbody></table></div>` : `<div class="nada">Nadie ha visto productos en este periodo.</div>`}
    </section>
    <div class="an-rejilla">
      <section class="tarjeta-p an-caja"><h2>Lo más buscado</h2>
        ${masBuscadas.length ? `<p class="an-sub">${plural(totalBusq, "búsqueda", "búsquedas")} en el periodo.</p><div class="desplaza"><table class="tabla-p an-tabla"><thead><tr><th>Búsqueda</th><th class="der">Veces</th><th class="der">Resultados</th></tr></thead><tbody>
          ${masBuscadas.map(x => `<tr><td class="an-prin"><b>${esc(x.q)}</b></td><td class="der" data-l="Veces">${x.n}</td><td class="der" data-l="Resultados">${x.res ? x.res : `<span class="estado cancelado">Sin resultado</span>`}</td></tr>`).join("")}
        </tbody></table></div>` : `<div class="nada">Nadie ha buscado en este periodo.</div>`}
      </section>
      <section class="tarjeta-p an-caja"><h2 class="con-acc"><span>Búsquedas sin resultado</span><a class="btn claro chico" href="#/compras" title="Ir a Compras para pedir estos productos a un proveedor">${ico("compras")} Buscar proveedor</a></h2>
        ${sinRes.length ? `<p class="an-sub">Lo que la gente busca y la tienda no tiene. Es buena idea de qué producto traer.</p><div class="desplaza"><table class="tabla-p an-tabla"><thead><tr><th>Búsqueda</th><th class="der">Veces sin resultado</th><th>Última vez</th></tr></thead><tbody>
          ${sinRes.map(x => `<tr><td class="an-prin"><b>${esc(x.q)}</b></td><td class="der" data-l="Veces sin resultado">${x.cero}</td><td class="peq" data-l="Última vez">${fecha(x.ult)}</td></tr>`).join("")}
        </tbody></table></div>` : `<div class="nada">Todo lo que buscaron tuvo resultados.</div>`}
      </section>
    </div>
    <div class="an-rejilla an-rejilla-ab">
      <section class="tarjeta-p an-caja"><h2>Canastas que no terminaron la compra</h2>
        ${abandonos.length ? `<div class="an-mini">
          <div><span>Quedó sin cerrar</span><strong>${Q(sinCerrar)}</strong></div>
          <div><span>Canastas</span><strong>${abandonos.length}</strong></div>
          <div><span>Promedio</span><strong>${Q(sinCerrar / abandonos.length)}</strong></div>
        </div>
        ${abandonos.length > 10 ? `<div class="campo an-buscar"><label for="b-ab">Buscar producto</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="b-ab" type="search" placeholder="Nombre del producto" value="${esc(fA.q)}" autocomplete="off"></div></div>` : ""}
        ${abFil.length ? `<div class="desplaza"><table class="tabla-p an-tabla an-ancha"><thead><tr><th>Productos</th><th class="der">Piezas</th><th class="der">Total</th><th>Fecha</th></tr></thead><tbody>
          ${abVer.map(e => `<tr><td class="an-prin">${(e.ids || []).length ? (e.ids || []).map(id => `<span class="an-chip-p">${esc(nombreProd(id))}</span>`).join(" ") : `<span class="peq">Sin detalle</span>`}</td><td class="der" data-l="Piezas">${Number(e.piezas) || 0}</td><td class="der" data-l="Total"><b>${Q(e.total)}</b></td><td class="peq" data-l="Fecha">${fecha(e.t)}</td></tr>`).join("")}
        </tbody></table></div>
        ${!fA.todas && !q && abFil.length > 10 ? `<button class="btn claro chico an-mas" id="ab-todas" title="Muestra todas las canastas del periodo">Ver las ${abFil.length - 10} restantes</button>` : ""}` : `<div class="nada">Ninguna canasta lleva ese producto.</div>`}` : `<div class="nada">Ninguna canasta quedó a medias en este periodo.</div>`}
      </section>
      <section class="tarjeta-p an-caja"><h2>Dónde se van</h2>
        ${salL.length ? `<p class="an-sub">La última sección que vieron antes de cerrar la tienda.</p><ul class="an-barras">${salL.map(([d, n], i) => `<li><div><span>${esc(nombreSeccion(d))}</span><b class="num">${pct(n, totalSal)} % <small>${n}</small></b></div>${barra(n / salL[0][1], i)}</li>`).join("")}</ul>` : `<div class="nada">Sin datos de salida.</div>`}
      </section>
    </div>`}`;
  if (animar) el.querySelectorAll(".an-barra").forEach(x => x.classList.add("crece"));
  if (foco) { const f = $("#b-ab"); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(foco.s, foco.e); } catch (e) {} } }
  el.oninput = e => { if (e.target.id === "b-ab") { fA.q = e.target.value; P.VISTAS.analitica(el); } };
  el.onclick = e => {
    const p = e.target.closest("[data-per]");
    if (p) { fA.per = p.dataset.per; fA.todas = false; guardar("cumbre.an.per", fA.per); P.VISTAS.analitica(el); return; }
    if (e.target.closest("#ab-todas")) { fA.todas = true; P.VISTAS.analitica(el); }
  };
};
if (P.rol && document.getElementById("titulo") && location.hash.startsWith("#/analitica")) repintar();
