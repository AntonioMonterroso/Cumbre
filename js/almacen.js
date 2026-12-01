"use strict";
window.CMB = (() => {
  const D = window.CMB_DATOS;
  const LLAVE = "cumbre.demo.v2";
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("cumbre-demo") : null;
  const oyentes = new Set();
  let S = null;

  const copia = o => JSON.parse(JSON.stringify(o));
  const ahora = () => Date.now();
  const llave = (color, talla) => color + "|" + talla;
  const redondear = n => Math.round(n * 100) / 100;

  function azar(semilla) {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sembrarStock(r) {
    return D.productos.map(p => {
      const q = copia(p);
      q.activo = true;
      q.stock = {};
      q.apartado = {};
      for (const c of p.colores) for (const t of p.tallas) {
        const x = r();
        q.stock[llave(c.n, t)] = x < 0.08 ? 0 : x < 0.22 ? 1 + Math.floor(r() * 2) : 4 + Math.floor(r() * 14);
        q.apartado[llave(c.n, t)] = 0;
      }
      return q;
    });
  }

  function comprobanteDemo(total, ref, fecha) {
    try {
      const c = document.createElement("canvas");
      c.width = 360; c.height = 520;
      const g = c.getContext("2d");
      g.fillStyle = "#f7f7f5"; g.fillRect(0, 0, 360, 520);
      g.fillStyle = "#1b3b7a"; g.fillRect(0, 0, 360, 86);
      g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.fillText("Banco Industrial", 24, 52);
      g.fillStyle = "#1a1b1e"; g.font = "bold 20px sans-serif"; g.fillText("Transferencia exitosa", 24, 136);
      g.font = "15px sans-serif"; g.fillStyle = "#555";
      const filas = [["Fecha", fecha], ["Cuenta destino", "000-000000-0"], ["Nombre", "CUMBRE, S.A."], ["Referencia", ref], ["Monto", "Q " + total.toFixed(2)]];
      filas.forEach(([a, b], i) => {
        g.fillStyle = "#777"; g.fillText(a, 24, 196 + i * 58);
        g.fillStyle = "#1a1b1e"; g.font = "bold 18px sans-serif"; g.fillText(b, 24, 220 + i * 58); g.font = "15px sans-serif";
      });
      return c.toDataURL("image/jpeg", 0.72);
    } catch (e) { return null; }
  }

  function sembrarPedidos(prods, r) {
    const nombres = ["Andrea López", "Luis Pérez", "María José Castillo", "Diego Ramírez", "Sofía Hernández", "Carlos Morales", "Valeria García", "José Pablo Reyes", "Gabriela Méndez", "Fernando Cruz", "Daniela Ortiz", "Kevin Juárez", "Lucía Barrios", "Jorge Estrada", "Ana Lucía Pineda", "Rodrigo Sandoval", "Paola Aguilar", "Mario Fuentes", "Isabel Cifuentes", "Esteban Mejía"];
    const lugares = [["Guatemala", "Guatemala", "capital"], ["Guatemala", "Mixco", "depto"], ["Guatemala", "Villa Nueva", "depto"], ["Sacatepéquez", "Antigua Guatemala", "pais"], ["Quetzaltenango", "Quetzaltenango", "pais"], ["Escuintla", "Escuintla", "pais"], ["Guatemala", "Guatemala", "tienda"], ["Retalhuleu", "Retalhuleu", "pais"]];
    const lista = [];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const dias = Math.floor((1 - i / n) * 52 + r() * 2);
      const t = ahora() - dias * 864e5 - Math.floor(r() * 10 * 36e5);
      const piezas = 1 + Math.floor(r() * 3);
      const items = [];
      for (let k = 0; k < piezas; k++) {
        const p = prods[Math.floor(r() * prods.length)];
        const color = p.colores[Math.floor(r() * p.colores.length)].n;
        const talla = p.tallas[Math.floor(r() * p.tallas.length)];
        const ya = items.find(x => x.id === p.id && x.color === color && x.talla === talla);
        if (ya) ya.cant++; else items.push({ id: p.id, color, talla, cant: 1 + (r() < 0.2 ? 1 : 0) });
      }
      const [depto, muni, zona] = lugares[Math.floor(r() * lugares.length)];
      const nombre = nombres[i % nombres.length];
      const ni = i % nombres.length;
      const tel = "0" + String(301 + ni * 17) + " " + String(1000 + ni * 373);
      const cupon = r() < 0.18 ? "CUMBRE10" : "";
      const metodo = (zona === "capital" || zona === "depto") && r() < 0.35 && i < n - 3 ? "contra" : "transferencia";
      const calc = calcularCon(prods, D.ajustes, D.cupones, items, zona, cupon, metodo);
      let estado;
      if (dias > 6) estado = r() < 0.08 ? "cancelado" : "entregado";
      else if (dias > 3) estado = ["enviado", "entregado", "entregado"][Math.floor(r() * 3)];
      else if (dias > 1) estado = ["pagado", "preparando", "enviado"][Math.floor(r() * 3)];
      else estado = ["revision", "recibido", "revision", "pagado"][i % 4];
      if (i >= n - 3) estado = ["revision", "recibido", "revision"][n - 1 - i];
      const codigo = "CMB-" + (1001 + i);
      if (metodo === "contra" && (estado === "revision" || estado === "pagado")) estado = "preparando";
      const orden = metodo === "contra" ? ["recibido", "preparando", "enviado", "entregado"] : ["recibido", "revision", "pagado", "preparando", "enviado", "entregado"];
      const eventos = [];
      const hasta = estado === "cancelado" ? 1 : orden.indexOf(estado);
      let cur = t;
      for (let k = 0; k <= hasta; k++) {
        const paso = (3 + r() * 9) * 36e5 * (orden[k] === "entregado" ? 2.5 : 1);
        if (k) cur += paso;
        eventos.push({ e: orden[k], t: cur, quien: k < 2 ? "Cliente" : "CUMBRE" });
      }
      if (estado === "cancelado") eventos.push({ e: "cancelado", t: t + 30 * 36e5, quien: "CUMBRE", nota: "El cliente pidió cancelar" });
      const fecha = new Date(t + 2 * 36e5).toLocaleDateString("es-GT");
      const ref = String(70000000 + Math.floor(r() * 9999999));
      const conComp = metodo !== "contra" && estado !== "recibido";
      lista.push({
        codigo, t, estado, eventos,
        cliente: { nombre, tel, correo: "" },
        entrega: { zona, depto, muni, dir: zona === "tienda" ? "" : "Zona " + (1 + Math.floor(r() * 18)), ref: "" },
        items: calc.lineas.map(l => ({ id: l.id, nombre: l.nombre, color: l.color, talla: l.talla, cant: l.cant, precio: l.precio })),
        subtotal: calc.subtotal, kit: calc.kit.monto, cupon: calc.cupon.ok ? cupon : "", descCupon: calc.cupon.monto, envio: calc.envio, recargo: calc.recargo, total: calc.total, metodo,
        comprobante: conComp ? { img: i >= n - 8 ? comprobanteDemo(calc.total, ref, fecha) : null, ocr: { banco: "Banco Industrial", monto: calc.total, referencia: ref, fecha } } : null,
        guia: ["enviado", "entregado"].includes(estado) && zona !== "tienda" ? "CGT-" + (480000 + i * 37) : "",
        demo: true
      });
      if ((estado === "recibido" || estado === "revision")) for (const it of items) {
        const p = prods.find(x => x.id === it.id);
        const k = llave(it.color, it.talla);
        if (p.stock[k] < it.cant) p.stock[k] = it.cant + 2;
        p.apartado[k] += it.cant;
      }
    }
    return lista;
  }

  function ordenarEventos(p) {
    const ev = p.eventos || [];
    let cambio = false;
    for (let k = 1; k < ev.length; k++) {
      if (ev[k].t <= ev[k - 1].t) {
        const extra = ev[k].e === "entregado" ? 20 : ev[k].e === "cancelado" ? 6 : 4 + (k % 3) * 2;
        ev[k].t = ev[k - 1].t + extra * 36e5;
        cambio = true;
      }
    }
    const limite = ahora();
    if (ev.length > 1 && ev[ev.length - 1].t > limite) {
      const ini = ev[0].t;
      const largo = ev[ev.length - 1].t - ini;
      const cabe = Math.max(ev.length * 6e4, limite - ini);
      if (largo > 0) for (let k = 1; k < ev.length; k++) ev[k].t = ini + Math.round((ev[k].t - ini) * cabe / largo);
      cambio = true;
    }
    return cambio;
  }

  function sembrar() {
    const r = azar(20261129);
    const productos = sembrarStock(r);
    const estado = {
      version: 1,
      productos,
      ajustes: copia(D.ajustes),
      cupones: copia(D.cupones),
      pedidos: [],
      movimientos: [],
      resenas: [],
      seq: 1047
    };
    estado.pedidos = sembrarPedidos(productos, r);
    return estado;
  }

  function leer() {
    try {
      const x = localStorage.getItem(LLAVE);
      if (x) return JSON.parse(x);
    } catch (e) {}
    return null;
  }

  const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  function claveNueva() {
    const b = new Uint32Array(4);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < 4; i++) b[i] = Math.floor(Math.random() * 1e9);
    return [...b].map(n => LETRAS[n % LETRAS.length]).join("");
  }
  function cargar() {
    S = leer() || sembrar();
    if (!S.resenas) S.resenas = [];
    for (const p of S.pedidos) {
      if (!p.clave) p.clave = claveNueva();
      if (p.demo) ordenarEventos(p);
    }
    S.ajustes = { ...copia(D.ajustes), ...S.ajustes };
    vencer();
    escribir(false);
  }

  function escribir(avisar = true, info = {}) {
    try { localStorage.setItem(LLAVE, JSON.stringify(S)); } catch (e) {
      for (const p of S.pedidos) if (p.comprobante && p.comprobante.img && p.demo) p.comprobante.img = null;
      try { localStorage.setItem(LLAVE, JSON.stringify(S)); } catch (e2) {}
    }
    if (avisar) {
      if (canal) canal.postMessage(info);
      oyentes.forEach(f => f(info));
    }
  }

  function alCambiar(info) {
    S = leer() || S;
    oyentes.forEach(f => f(info || {}));
  }
  if (canal) canal.onmessage = e => alCambiar(e.data);
  window.addEventListener("storage", e => { if (e.key === LLAVE && !canal) alCambiar({}); });

  function on(f) { oyentes.add(f); return () => oyentes.delete(f); }

  function vencer() {
    const lim = (S.ajustes.apartadoHoras || 48) * 36e5;
    for (const p of S.pedidos) {
      if (p.estado === "recibido" && p.metodo !== "contra" && !p.demo && ahora() - p.t > lim) {
        liberar(p);
        p.estado = "vencido";
        p.eventos.push({ e: "vencido", t: ahora(), quien: "Sistema" });
      }
    }
  }

  const producto = id => S.productos.find(p => p.id === id);
  const precioDe = (p, talla) => (p.precioTalla && p.precioTalla[talla]) || p.precio;
  const disponible = (p, color, talla) => {
    const k = llave(color, talla);
    return Math.max(0, (p.stock[k] || 0) - (p.apartado[k] || 0));
  };
  const totalDisponible = p => {
    let n = 0;
    for (const c of p.colores) for (const t of p.tallas) n += disponible(p, c.n, t);
    return n;
  };

  function validarCuponCon(cupones, codigo, base) {
    const c = cupones.find(x => x.codigo.toUpperCase() === String(codigo || "").trim().toUpperCase());
    if (!codigo) return { ok: false, monto: 0, msg: "" };
    if (!c || !c.activo) return { ok: false, monto: 0, msg: "Ese cupón no existe o ya no está activo." };
    if (c.vence && new Date(c.vence + "T23:59:59") < new Date()) return { ok: false, monto: 0, msg: "Ese cupón ya venció." };
    if (c.usosMax && c.usos >= c.usosMax) return { ok: false, monto: 0, msg: "Ese cupón ya se agotó." };
    if (base < (c.minimo || 0)) return { ok: false, monto: 0, msg: "Este cupón aplica desde Q " + fmt(c.minimo) + "." };
    const monto = c.tipo === "pct" ? redondear(base * c.valor / 100) : Math.min(c.valor, base);
    return { ok: true, monto, msg: c.tipo === "pct" ? c.valor + " % de descuento" : "Q " + fmt(c.valor) + " de descuento", cupon: c };
  }

  function contraPermitida(aj, zonaId) {
    const c = aj.contra || {};
    return !!(c.activo && (c.zonas || []).includes(zonaId));
  }

  function calcularCon(prods, aj, cupones, items, zonaId, codigo, metodo) {
    const lineas = [];
    for (const it of items) {
      const p = prods.find(x => x.id === it.id);
      if (!p) continue;
      const precio = precioDe(p, it.talla);
      lineas.push({ ...it, nombre: p.nombre, cat: p.cat, precio, total: redondear(precio * it.cant) });
    }
    const subtotal = redondear(lineas.reduce((a, l) => a + l.total, 0));
    const cats = [...new Set(lineas.map(l => l.cat))];
    const piezas = lineas.reduce((a, l) => a + l.cant, 0);
    const aplica = cats.length >= (aj.kitMin || 3);
    const kit = { aplica, cats, piezas, faltan: Math.max(0, (aj.kitMin || 3) - cats.length), pct: aj.kitPct, monto: aplica ? redondear(subtotal * aj.kitPct / 100) : 0 };
    const base = redondear(subtotal - kit.monto);
    const cupon = validarCuponCon(cupones, codigo, base);
    const neto = redondear(base - cupon.monto);
    const zona = aj.zonas.find(z => z.id === zonaId);
    let envio = zona ? zona.precio : 0;
    const gratis = zona && zona.id !== "tienda" && aj.envioGratis && neto >= aj.envioGratis;
    if (gratis) envio = 0;
    const recargo = metodo === "contra" && contraPermitida(aj, zonaId) ? Number((aj.contra || {}).recargo || 0) : 0;
    return { lineas, subtotal, kit, cupon, envio, recargo, gratis: !!gratis, zona, neto, total: redondear(neto + envio + recargo), faltaGratis: aj.envioGratis ? Math.max(0, redondear(aj.envioGratis - neto)) : 0 };
  }

  const calcular = (items, zonaId, codigo, metodo) => calcularCon(S.productos, S.ajustes, S.cupones, items, zonaId, codigo, metodo);

  function apartar(p, it, signo) {
    const k = llave(it.color, it.talla);
    p.apartado[k] = Math.max(0, (p.apartado[k] || 0) + signo * it.cant);
  }
  function liberar(ped) {
    for (const it of ped.items) { const p = producto(it.id); if (p) apartar(p, it, -1); }
  }

  function pedir({ cliente, entrega, items, cupon, metodo = "transferencia" }) {
    S = leer() || S;
    for (const it of items) {
      const p = producto(it.id);
      if (!p || !p.activo) return { error: "Uno de los productos ya no está a la venta." };
      if (disponible(p, it.color, it.talla) < it.cant) return { error: `De ${p.nombre} (${it.color}, ${it.talla}) solo quedan ${disponible(p, it.color, it.talla)}.`, id: it.id };
    }
    if (metodo === "contra" && !contraPermitida(S.ajustes, entrega.zona)) return { error: "El pago contra entrega no está disponible para esa forma de entrega." };
    const calc = calcular(items, entrega.zona, cupon, metodo);
    if (calc.cupon.ok) calc.cupon.cupon.usos++;
    for (const it of items) apartar(producto(it.id), it, 1);
    S.seq++;
    const ped = {
      codigo: "CMB-" + S.seq, clave: claveNueva(), t: ahora(), estado: "recibido",
      eventos: [{ e: "recibido", t: ahora(), quien: "Cliente" }],
      cliente, entrega,
      items: calc.lineas.map(l => ({ id: l.id, nombre: l.nombre, color: l.color, talla: l.talla, cant: l.cant, precio: l.precio })),
      subtotal: calc.subtotal, kit: calc.kit.monto, cupon: calc.cupon.ok ? cupon.toUpperCase() : "", descCupon: calc.cupon.monto,
      envio: calc.envio, recargo: calc.recargo, total: calc.total, comprobante: null, guia: "", metodo
    };
    S.pedidos.push(ped);
    escribir(true, { tipo: "pedido-nuevo", codigo: ped.codigo });
    return { pedido: ped };
  }

  function pedido(codigo) { return S.pedidos.find(p => p.codigo === String(codigo || "").trim().toUpperCase()); }
  const soloDigitos = s => String(s || "").replace(/\D/g, "");
  function buscarPedido(codigo, tel) {
    const p = pedido(codigo);
    if (!p) return null;
    return soloDigitos(p.cliente.tel).slice(-8) === soloDigitos(tel).slice(-8) ? p : null;
  }

  const seguimiento = p => p.codigo + "-" + p.clave;
  function porSeguimiento(txt) {
    const m = String(txt || "").toUpperCase().replace(/\s+/g, "").match(/^(CMB-?\d+)-?([A-Z0-9]{4})$/);
    if (!m) return null;
    const p = pedido(m[1].replace(/^CMB-?/, "CMB-"));
    return p && p.clave === m[2] ? p : null;
  }
  function pedidosDeTel(tel) {
    const d = soloDigitos(tel).slice(-8);
    if (d.length < 8) return [];
    return S.pedidos.filter(p => soloDigitos(p.cliente.tel).slice(-8) === d).sort((a, b) => b.t - a.t);
  }

  function adjuntarComprobante(codigo, img, ocr) {
    S = leer() || S;
    const p = pedido(codigo);
    if (!p) return false;
    p.comprobante = { img, ocr, t: ahora() };
    if (p.estado === "recibido") {
      p.estado = "revision";
      p.eventos.push({ e: "revision", t: ahora(), quien: "Cliente" });
    }
    escribir(true, { tipo: "comprobante", codigo });
    return true;
  }

  function cambiarEstado(codigo, estado, extra = {}) {
    S = leer() || S;
    const p = pedido(codigo);
    if (!p) return;
    const antes = p.estado;
    const activo = e => e === "recibido" || e === "revision";
    if (activo(antes) && ["pagado", "preparando", "enviado", "entregado"].includes(estado)) {
      for (const it of p.items) {
        const q = producto(it.id); if (!q) continue;
        const k = llave(it.color, it.talla);
        q.stock[k] = Math.max(0, (q.stock[k] || 0) - it.cant);
        apartar(q, it, -1);
      }
    }
    if (activo(antes) && (estado === "cancelado" || estado === "vencido")) liberar(p);
    if (!activo(antes) && antes !== "cancelado" && antes !== "vencido" && estado === "cancelado" && extra.devolver) {
      for (const it of p.items) { const q = producto(it.id); if (q) q.stock[llave(it.color, it.talla)] += it.cant; }
    }
    if (estado === "recibido" && antes === "revision") p.comprobante = p.comprobante ? { ...p.comprobante, rechazado: extra.nota || "" } : null;
    if (extra.guia != null) p.guia = extra.guia;
    p.estado = estado;
    p.eventos.push({ e: estado, t: ahora(), quien: extra.quien || "CUMBRE", nota: extra.nota || "" });
    escribir(true, { tipo: "estado", codigo, estado });
  }

  function vence(p) { return p.t + (S.ajustes.apartadoHoras || 48) * 36e5; }

  function agregarResena({ codigo, tel, id, estrellas, texto }) {
    S = leer() || S;
    const p = buscarPedido(codigo, tel);
    if (!p || p.estado !== "entregado" || !p.items.some(i => i.id === id)) return false;
    S.resenas = S.resenas || [];
    const ya = S.resenas.find(r => r.codigo === p.codigo && r.pid === id);
    const nombre = p.cliente.nombre.split(" ")[0] + " " + ((p.cliente.nombre.split(" ")[1] || "")[0] || "") + ".";
    const r = { id: ya ? ya.id : "r" + Date.now().toString(36), pid: id, codigo: p.codigo, nombre: nombre.replace(/ \.$/, ""), estrellas: Math.min(5, Math.max(1, Math.round(estrellas))), texto: String(texto || "").slice(0, 600), t: ahora(), estado: "pendiente" };
    if (ya) Object.assign(ya, r); else S.resenas.unshift(r);
    escribir(true, { tipo: "resena", codigo: p.codigo });
    return true;
  }
  function resenaEstado(rid, estado) {
    S = leer() || S;
    if (estado === "quitar") S.resenas = S.resenas.filter(r => r.id !== rid);
    else { const r = S.resenas.find(x => x.id === rid); if (r) r.estado = estado; }
    escribir(true, { tipo: "resena" });
  }
  function resenasDe(pid) { return (S.resenas || []).filter(r => r.pid === pid && r.estado === "publicada"); }
  function promedio(pid) {
    const l = resenasDe(pid);
    return l.length ? { n: l.length, prom: l.reduce((a, r) => a + r.estrellas, 0) / l.length } : null;
  }

  function guardarProducto(q) {
    S = leer() || S;
    const i = S.productos.findIndex(p => p.id === q.id);
    for (const c of q.colores) for (const t of q.tallas) {
      const k = llave(c.n, t);
      if (q.stock[k] == null) q.stock[k] = 0;
      if (q.apartado[k] == null) q.apartado[k] = 0;
    }
    if (i >= 0) S.productos[i] = q; else S.productos.push(q);
    escribir(true, { tipo: "producto", id: q.id });
  }

  function nuevoId() {
    let n = S.productos.length + 1;
    while (S.productos.some(p => p.id === "p" + String(n).padStart(2, "0"))) n++;
    return "p" + String(n).padStart(2, "0");
  }

  function ajustarStock(id, k, nuevo, motivo, quien) {
    S = leer() || S;
    const p = producto(id);
    if (!p) return;
    const antes = p.stock[k] || 0;
    p.stock[k] = Math.max(0, Math.round(nuevo));
    S.movimientos.unshift({ t: ahora(), id, nombre: p.nombre, k, antes, despues: p.stock[k], motivo, quien });
    S.movimientos = S.movimientos.slice(0, 300);
    escribir(true, { tipo: "stock", id });
  }

  function guardarCupon(c, original) {
    S = leer() || S;
    const i = S.cupones.findIndex(x => x.codigo === (original || c.codigo));
    if (i >= 0) S.cupones[i] = c; else S.cupones.push(c);
    escribir(true, { tipo: "cupon" });
  }
  function quitarCupon(codigo) {
    S = leer() || S;
    S.cupones = S.cupones.filter(x => x.codigo !== codigo);
    escribir(true, { tipo: "cupon" });
  }
  function guardarAjustes(a) {
    S = leer() || S;
    S.ajustes = a;
    escribir(true, { tipo: "ajustes" });
  }
  function restablecer() {
    S = sembrar();
    escribir(true, { tipo: "todo" });
  }

  function fmt(n) { return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  const Q = n => "Q " + fmt(n);
  const estadoN = id => (D.estados.find(e => e.id === id) || { n: id }).n;
  const estadoCorto = id => (D.estados.find(e => e.id === id) || { corto: id }).corto;
  const hexDe = (p, color) => (p.colores.find(c => c.n === color) || p.colores[0] || { hex: "#888" }).hex;

  function waUrl(texto, numero) {
    return "https://wa.me/" + String(numero || S.ajustes.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent(texto);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  cargar();

  return {
    get estado() { return S; },
    get productos() { return S.productos; },
    get ajustes() { return S.ajustes; },
    get cupones() { return S.cupones; },
    get pedidos() { return S.pedidos; },
    get movimientos() { return S.movimientos; },
    get resenas() { return S.resenas || []; },
    categorias: D.categorias, estados: D.estados, guia: D.tallasGuia, kitIds: D.kit,
    on, producto, precioDe, disponible, totalDisponible, llave, calcular, pedir, pedido, buscarPedido, seguimiento, porSeguimiento, pedidosDeTel,
    adjuntarComprobante, cambiarEstado, guardarProducto, nuevoId, ajustarStock, guardarCupon, quitarCupon,
    guardarAjustes, restablecer, vence, agregarResena, resenaEstado, resenasDe, promedio, contraPermitida: z => contraPermitida(S.ajustes, z), fmt, Q, estadoN, estadoCorto, hexDe, waUrl, esc, recargar: () => { S = leer() || S; }
  };
})();
