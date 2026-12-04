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
    semilla(azar(20261203));
    sembrarAnalitica(azar(20261204));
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
    const recargo = metodo === "contra" && zonaId !== "tienda" && contraPermitida(aj, zonaId) ? Number((aj.contra || {}).recargo || 0) : 0;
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
        moverStock(it.id, llave(it.color, it.talla), -it.cant, "venta", p.codigo, "");
        apartar(q, it, -1);
      }
    }
    if (activo(antes) && (estado === "cancelado" || estado === "vencido")) liberar(p);
    if (!activo(antes) && antes !== "cancelado" && antes !== "vencido" && estado === "cancelado" && extra.devolver) {
      for (const it of p.items) moverStock(it.id, llave(it.color, it.talla), it.cant, "devolucion", p.codigo, "Pedido cancelado");
    }
    if (estado === "recibido" && antes === "revision") p.comprobante = p.comprobante ? { ...p.comprobante, rechazado: extra.nota || "" } : null;
    if (extra.guia != null) p.guia = extra.guia;
    p.estado = estado;
    p.eventos.push({ e: estado, t: ahora(), quien: extra.quien || quienSoy(), nota: extra.nota || "" });
    if ((extra.quien || "") !== "Cliente") anotar("Cambió estado a " + estadoN(estado), codigo);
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
    anotar(i >= 0 ? "Editó producto" : "Creó producto", q.nombre);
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
    S.movimientos.unshift({ t: ahora(), id, nombre: p.nombre, k, antes, despues: p.stock[k], motivo, quien: quien || quienSoy(), tipo: "ajuste", ref: "" });
    S.movimientos = S.movimientos.slice(0, 1500);
    anotar("Ajustó inventario", `${p.nombre} ${k.replace("|", " ")}: ${antes} → ${p.stock[k]}`);
    escribir(true, { tipo: "stock", id });
  }

  function guardarCupon(c, original) {
    S = leer() || S;
    const i = S.cupones.findIndex(x => x.codigo === (original || c.codigo));
    if (i >= 0) S.cupones[i] = c; else S.cupones.push(c);
    anotar("Guardó cupón", c.codigo);
    escribir(true, { tipo: "cupon" });
  }
  function quitarCupon(codigo) {
    S = leer() || S;
    S.cupones = S.cupones.filter(x => x.codigo !== codigo);
    anotar("Quitó cupón", codigo);
    escribir(true, { tipo: "cupon" });
  }
  function guardarAjustes(a) {
    S = leer() || S;
    S.ajustes = a;
    anotar("Cambió los ajustes");
    escribir(true, { tipo: "ajustes" });
  }
  function restablecer() {
    S = sembrar();
    semilla(azar(20261203));
    escribir(true, { tipo: "todo" });
  }

  const CONTENIDO = {
    antetitulo: "Tu equipo. Tu reto. Tu cima.",
    linea1: "Supera tus",
    linea2: "límites.",
    linea3: "Conquista tu",
    rotan: ["cima.", "ruta.", "meta.", "récord."],
    bajada: "Running, gym, calcetas y accesorios. Escoge tu talla, arma tu kit y te lo llevamos a cualquier departamento.",
    fotos: [{ id: "1538805060514-97d9cc17730c", pos: "50% 50%" }, { id: "1502224562085-639556652f33", pos: "50% 60%" }, { id: "1602619075660-d0f5459cb189", pos: "35% 62%" }, { id: "1552674605-db6ffd4facb5", pos: "50% 58%" }, { id: "1581889470536-467bdbe30cd0", pos: "50% 62%" }, { id: "1553012547-284d8c582b1f", pos: "78% 45%" }],
    franja1: ["Supera tus límites", "Conquista tu cima"],
    franja2: ["Running", "Gym", "Calcetas", "Accesorios"],
    catTitulo: "Entrena a tu manera",
    catTexto: "Cuatro líneas, una misma idea: equipo que aguante el ritmo que le pongas.",
    categorias: {},
    destacados: [],
    anuncio: { activo: false, texto: "" }
  };
  const MENSAJES = {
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

  function semilla(r) {
    const prov = [
      { id: "pv1", nombre: "Textiles del Valle", contacto: "Rosa Aguilar", tel: "50222334455", correo: "ventas@textilesdelvalle.gt", nit: "4587123-1", dias: 5, cats: ["calcetas"], nota: "Calcetas y medias. Pedido mínimo 24 pares.", activo: true },
      { id: "pv2", nombre: "Importadora Sprint", contacto: "Javier Monzón", tel: "50233445566", correo: "pedidos@sprint.gt", nit: "7741230-5", dias: 10, cats: ["running"], nota: "Running y cinturones. Paga 50 % al pedir.", activo: true },
      { id: "pv3", nombre: "Gym Pro Distribuciones", contacto: "Andrea Solís", tel: "50244556677", correo: "andrea@gympro.gt", nit: "3369874-2", dias: 7, cats: ["gym", "accesorios"], nota: "Guantes, bandas y accesorios.", activo: true }
    ];
    const provDe = p => (prov.find(v => v.cats.includes(p.cat)) || prov[2]).id;
    for (const p of S.productos) {
      if (p.costo == null) p.costo = Math.round(p.precio * (0.42 + r() * 0.12));
      if (!p.proveedor) p.proveedor = provDe(p);
    }
    if (!S.proveedores) S.proveedores = prov;
    if (!S.compras) {
      const lineasDe = (pid, n) => {
        const p = S.productos.filter(x => x.proveedor === pid).slice(0, n);
        return p.map(x => ({ id: x.id, color: x.colores[0].n, talla: x.tallas[0], cant: 6 + Math.floor(r() * 10), costo: x.costo }));
      };
      const l1 = lineasDe("pv1", 2), l2 = lineasDe("pv3", 3), l3 = lineasDe("pv2", 2);
      S.compras = [
        { id: "OC-101", proveedor: "pv1", t: ahora() - 24 * 864e5, estado: "recibida", lineas: l1.map(x => ({ ...x, recibido: x.cant })), nota: "", pagada: true, quien: "Dueño", recibida: ahora() - 19 * 864e5 },
        { id: "OC-102", proveedor: "pv3", t: ahora() - 6 * 864e5, estado: "parcial", lineas: l2.map((x, i) => ({ ...x, recibido: i === 0 ? x.cant : 0 })), nota: "Faltaron dos estilos, llegan la otra semana.", pagada: false, quien: "Dueño" },
        { id: "OC-103", proveedor: "pv2", t: ahora() - 1 * 864e5, estado: "enviada", lineas: l3.map(x => ({ ...x, recibido: 0 })), nota: "", pagada: false, quien: "Dueño" }
      ];
      S.seqCompra = 103;
    }
    if (!S.gastos) {
      const h = new Date();
      const f = (m, d) => new Date(h.getFullYear(), h.getMonth() + m, d).toISOString().slice(0, 10);
      const g = [];
      for (const m of [-1, 0]) {
        const lim = m === 0 ? Math.max(1, h.getDate()) : 28;
        g.push(
          { id: "g" + (m + 2) + "a", fecha: f(m, Math.min(1, lim)), cat: "Alquiler", concepto: "Bodega zona 12", monto: 1800 },
          { id: "g" + (m + 2) + "b", fecha: f(m, Math.min(5, lim)), cat: "Publicidad", concepto: "Anuncios en Instagram", monto: 650 },
          { id: "g" + (m + 2) + "c", fecha: f(m, Math.min(8, lim)), cat: "Empaques", concepto: "Bolsas y cajas con logo", monto: 320 },
          { id: "g" + (m + 2) + "d", fecha: f(m, Math.min(12, lim)), cat: "Mensajería", concepto: "Envíos al interior", monto: 540 },
          { id: "g" + (m + 2) + "e", fecha: f(m, Math.min(15, lim)), cat: "Servicios", concepto: "Internet y teléfono", monto: 299 }
        );
      }
      S.gastos = g.map(x => ({ ...x, quien: "Dueño" }));
    }
    if (!S.cierres) S.cierres = [];
    if (!S.devoluciones) {
      S.devoluciones = [];
      const ent = S.pedidos.filter(p => p.estado === "entregado").slice(-2);
      ent.forEach((p, i) => {
        const it = p.items[0];
        const prod = S.productos.find(x => x.id === it.id);
        const otra = prod ? prod.tallas.find(t => t !== it.talla) : null;
        const cambio = i === 0 && otra;
        S.devoluciones.push({
          id: "DV-" + (11 + i), codigo: p.codigo, cliente: { nombre: p.cliente.nombre, tel: p.cliente.tel },
          tipo: cambio ? "cambio" : "devolucion",
          items: [{ id: it.id, nombre: it.nombre, color: it.color, talla: it.talla, cant: 1, precio: it.precio, tallaNueva: cambio ? otra : "" }],
          motivo: cambio ? "Me quedó pequeña." : "No era lo que esperaba.",
          estado: i === 0 ? "pendiente" : "completada",
          reembolso: cambio ? 0 : it.precio,
          t: ahora() - (i === 0 ? 1 : 9) * 864e5,
          eventos: [{ e: "pendiente", t: ahora() - (i === 0 ? 1 : 9) * 864e5, quien: "Cliente" }].concat(i === 0 ? [] : [{ e: "completada", t: ahora() - 7 * 864e5, quien: "Dueño" }])
        });
      });
      S.seqDev = 12;
    }
    if (!S.usuarios) S.usuarios = [
      { id: "u1", nombre: "Dueño", rol: "dueno", pin: "1111", activo: true },
      { id: "u2", nombre: "Ventas", rol: "ventas", pin: "2222", activo: true },
      { id: "u3", nombre: "Bodega", rol: "bodega", pin: "3333", activo: true }
    ];
    if (!S.bitacora) S.bitacora = [];
    if (!S.ajustes.recoger) {
      S.ajustes.recoger = { direccion: "Diagonal 6, 12-42, zona 10, Ciudad de Guatemala", horario: "Lunes a sábado, de 9:00 a 18:00", tarjeta: true };
      S.ajustes.contra = { ...(S.ajustes.contra || {}), zonas: [...new Set([...((S.ajustes.contra || {}).zonas || []), "tienda"])] };
    }
    S.contenido = { ...copia(CONTENIDO), ...(S.contenido || {}) };
    S.mensajes = { ...copia(MENSAJES), ...(S.mensajes || {}) };
    for (const m of S.movimientos) if (!m.tipo) m.tipo = "ajuste";
    for (const p of S.pedidos) if (p.envio && typeof p.envio === "object") { p.despacho = { ...p.envio, ...(p.despacho || {}) }; p.envio = 0; }
  }

  function quienSoy() {
    try { const u = JSON.parse(sessionStorage.getItem("cumbre.usuario")); if (u && u.nombre) return u.nombre; } catch (e) {}
    return "CUMBRE";
  }
  function anotar(accion, detalle = "", quien) {
    S.bitacora = S.bitacora || [];
    S.bitacora.unshift({ t: ahora(), quien: quien || quienSoy(), accion, detalle: String(detalle || "").slice(0, 300) });
    S.bitacora = S.bitacora.slice(0, 600);
  }
  function registrar(accion, detalle) {
    S = leer() || S;
    anotar(accion, detalle);
    escribir(true, { tipo: "bitacora" });
  }
  function lista(col) { return S[col] || []; }
  function guardarEn(col, obj, accion) {
    S = leer() || S;
    S[col] = S[col] || [];
    if (!obj.id) obj.id = col.slice(0, 2) + Date.now().toString(36);
    const i = S[col].findIndex(x => x.id === obj.id);
    if (i >= 0) S[col][i] = obj; else S[col].unshift(obj);
    if (accion) anotar(accion, obj.nombre || obj.concepto || obj.id);
    escribir(true, { tipo: col, id: obj.id });
    return obj;
  }
  function quitarDe(col, id, accion) {
    S = leer() || S;
    const x = (S[col] || []).find(o => o.id === id);
    S[col] = (S[col] || []).filter(o => o.id !== id);
    if (accion && x) anotar(accion, x.nombre || x.concepto || x.id);
    escribir(true, { tipo: col, id });
  }
  function moverStock(id, k, cant, tipo, ref, nota) {
    const p = producto(id);
    if (!p) return null;
    const antes = p.stock[k] || 0;
    p.stock[k] = Math.max(0, antes + Math.round(cant));
    if (p.apartado[k] == null) p.apartado[k] = 0;
    const m = { t: ahora(), id, nombre: p.nombre, k, antes, despues: p.stock[k], tipo, motivo: nota || "", ref: ref || "", quien: quienSoy() };
    S.movimientos.unshift(m);
    S.movimientos = S.movimientos.slice(0, 1500);
    return m;
  }
  function mover({ id, k, cant, tipo = "ajuste", ref = "", nota = "" }) {
    S = leer() || S;
    const m = moverStock(id, k, cant, tipo, ref, nota);
    if (m) { anotar("Movió inventario", `${m.nombre} ${k.replace("|", " ")}: ${m.antes} → ${m.despues}`); escribir(true, { tipo: "stock", id }); }
    return m;
  }
  function recibirCompra(idCompra, recibidos, nota) {
    S = leer() || S;
    const c = (S.compras || []).find(x => x.id === idCompra);
    if (!c) return null;
    c.lineas.forEach((l, i) => {
      const n = Math.max(0, Math.round(recibidos[i] || 0));
      if (!n) return;
      l.recibido = (l.recibido || 0) + n;
      const p = producto(l.id);
      if (p && l.costo) {
        const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
        p.costo = Math.round(((p.costo || l.costo) * total + l.costo * n) / Math.max(1, total + n) * 100) / 100;
      }
      moverStock(l.id, llave(l.color, l.talla), n, "compra", c.id, nota || "");
    });
    c.estado = c.lineas.every(l => (l.recibido || 0) >= l.cant) ? "recibida" : c.lineas.some(l => l.recibido) ? "parcial" : c.estado;
    if (c.estado === "recibida") c.recibida = ahora();
    anotar("Recibió mercadería", c.id);
    escribir(true, { tipo: "compras", id: c.id });
    return c;
  }
  function nuevaCompra(c) {
    S = leer() || S;
    S.seqCompra = (S.seqCompra || 100) + 1;
    const oc = { id: "OC-" + S.seqCompra, t: ahora(), estado: c.estado || "borrador", pagada: false, nota: "", quien: quienSoy(), ...c };
    oc.lineas = (oc.lineas || []).map(l => ({ recibido: 0, ...l }));
    S.compras = S.compras || [];
    S.compras.unshift(oc);
    anotar("Creó orden de compra", oc.id);
    escribir(true, { tipo: "compras", id: oc.id });
    return oc;
  }
  function actualizarPedido(codigo, cambios, accion) {
    S = leer() || S;
    const p = pedido(codigo);
    if (!p) return null;
    for (const [k, v] of Object.entries(cambios)) {
      if (v && typeof v === "object" && !Array.isArray(v) && p[k] && typeof p[k] === "object") p[k] = { ...p[k], ...v };
      else p[k] = v;
    }
    if (accion) anotar(accion, codigo);
    escribir(true, { tipo: "pedido", codigo });
    return p;
  }
  function pedirDevolucion({ codigo, tel, tipo, items, motivo }) {
    S = leer() || S;
    const p = buscarPedido(codigo, tel);
    if (!p || p.estado !== "entregado") return { error: "Solo se puede pedir con un pedido entregado." };
    const ent = [...p.eventos].reverse().find(e => e.e === "entregado");
    if (ent && ahora() - ent.t > 15 * 864e5) return { error: "Ya pasaron los 15 días para cambios." };
    S.devoluciones = S.devoluciones || [];
    if (S.devoluciones.some(d => d.codigo === p.codigo && (d.estado === "pendiente" || d.estado === "aprobada"))) return { error: "Ya tienes una solicitud abierta para este pedido." };
    S.seqDev = Math.max(S.seqDev || 10, ...S.devoluciones.map(x => parseInt(String(x.id).replace(/\D/g, ""), 10) || 0)) + 1;
    const d = {
      id: "DV-" + S.seqDev, codigo: p.codigo, cliente: { nombre: p.cliente.nombre, tel: p.cliente.tel }, tipo,
      items: items.map(i => { const it = p.items.find(x => x.id === i.id && x.color === i.color && x.talla === i.talla) || p.items[0]; return { id: it.id, nombre: it.nombre, color: it.color, talla: it.talla, cant: Math.min(it.cant, i.cant || 1), precio: it.precio, tallaNueva: i.tallaNueva || "" }; }),
      motivo: String(motivo || "").slice(0, 400), estado: "pendiente", reembolso: 0, t: ahora(), eventos: [{ e: "pendiente", t: ahora(), quien: "Cliente" }]
    };
    if (tipo === "devolucion") d.reembolso = d.items.reduce((a, i) => a + i.precio * i.cant, 0);
    S.devoluciones.unshift(d);
    escribir(true, { tipo: "devolucion-nueva", id: d.id, codigo: p.codigo });
    return { devolucion: d };
  }
  function devolucionesDe(codigo) { return (S.devoluciones || []).filter(d => d.codigo === codigo); }
  function resolverDevolucion(id, estado, extra = {}) {
    S = leer() || S;
    const d = (S.devoluciones || []).find(x => x.id === id);
    if (!d) return null;
    if (estado === "completada" && d.estado !== "completada") {
      for (const i of d.items) {
        moverStock(i.id, llave(i.color, i.talla), i.cant, d.tipo === "cambio" ? "cambio" : "devolucion", d.id, d.tipo === "cambio" ? "Regresó para cambio" : "Devolución del cliente");
        if (d.tipo === "cambio" && i.tallaNueva) moverStock(i.id, llave(i.color, i.tallaNueva), -i.cant, "cambio", d.id, "Salió en cambio de talla");
      }
    }
    if (extra.reembolso != null) d.reembolso = extra.reembolso;
    d.estado = estado;
    d.eventos.push({ e: estado, t: ahora(), quien: quienSoy(), nota: extra.nota || "" });
    anotar(estado === "rechazada" ? "Rechazó solicitud" : estado === "aprobada" ? "Aprobó solicitud" : "Cerró solicitud", d.id);
    escribir(true, { tipo: "devoluciones", id });
    return d;
  }
  function guardarContenido(c) {
    S = leer() || S;
    S.contenido = { ...S.contenido, ...c };
    anotar("Cambió el contenido de la tienda");
    escribir(true, { tipo: "contenido" });
  }
  function guardarMensajes(m) {
    S = leer() || S;
    S.mensajes = { ...S.mensajes, ...m };
    anotar("Cambió las plantillas de mensajes");
    escribir(true, { tipo: "mensajes" });
  }
  function textoMensaje(clave, p, extra = {}) {
    const plantilla = (S.mensajes || {})[clave] || "";
    const enlace = location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?pedido=" + seguimiento(p);
    const venc = new Date(vence(p)).toLocaleString("es-GT", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const datos = { nombre: p.cliente.nombre.split(" ")[0], codigo: p.codigo, total: Q(p.total), guia: p.guia || "por confirmar", enlace, horas: S.ajustes.apartadoHoras, vence: venc, ...extra };
    return plantilla.replace(/\{(\w+)\}/g, (m, k) => datos[k] != null ? String(datos[k]) : m);
  }
  function verificarPin(id, pin) {
    const u = (S.usuarios || []).find(x => x.id === id && x.activo);
    return u && String(u.pin) === String(pin) ? u : null;
  }

  const LLAVE_AN = "cumbre.analitica";
  let sesionAn = null;
  function leerAn() { try { return JSON.parse(localStorage.getItem(LLAVE_AN)) || []; } catch (e) { return []; } }
  function evento(tipo, datos = {}) {
    try {
      if (!sesionAn) { sesionAn = sessionStorage.getItem("cumbre.ses") || Date.now().toString(36) + Math.random().toString(36).slice(2, 6); sessionStorage.setItem("cumbre.ses", sesionAn); }
      const l = leerAn();
      l.push({ t: ahora(), tipo, s: sesionAn, ...datos });
      localStorage.setItem(LLAVE_AN, JSON.stringify(l.slice(-4000)));
    } catch (e) {}
  }
  function sembrarAnalitica(r) {
    if (localStorage.getItem(LLAVE_AN)) return;
    const l = [];
    const busq = ["calcetas", "guantes", "cinturon", "botella", "tenis", "short", "licra", "rodillera", "banda", "toalla", "mochila"];
    const secciones = ["portada", "categorias", "tienda", "kit", "consulta"];
    for (let i = 0; i < 260; i++) {
      const s = "d" + i.toString(36);
      const t0 = ahora() - Math.floor(r() * 30) * 864e5 - Math.floor(r() * 86400) * 1000;
      l.push({ t: t0, tipo: "visita", s, origen: ["instagram", "directo", "whatsapp", "google"][Math.floor(r() * 4)] });
      const nv = 1 + Math.floor(r() * 4);
      for (let k = 0; k < nv; k++) { const p = S.productos[Math.floor(r() * S.productos.length)]; l.push({ t: t0 + k * 30000, tipo: "ver", s, id: p.id }); }
      if (r() < 0.3) { const q = busq[Math.floor(r() * busq.length)]; l.push({ t: t0 + 9000, tipo: "buscar", s, q, n: ["tenis", "short", "licra", "rodillera", "mochila"].includes(q) ? 0 : 1 + Math.floor(r() * 4) }); }
      const agrega = r() < 0.42;
      if (agrega) { const p = S.productos[Math.floor(r() * S.productos.length)]; l.push({ t: t0 + 60000, tipo: "agregar", s, id: p.id }); }
      const paga = agrega && r() < 0.55;
      if (paga) l.push({ t: t0 + 120000, tipo: "pago", s });
      if (paga && r() < 0.62) l.push({ t: t0 + 300000, tipo: "compra", s });
      else if (agrega) { const p = S.productos[Math.floor(r() * S.productos.length)]; l.push({ t: t0 + 200000, tipo: "abandono", s, total: p.precio * (1 + Math.floor(r() * 2)), piezas: 1 + Math.floor(r() * 3), ids: [p.id] }); }
      l.push({ t: t0 + 310000, tipo: "salida", s, donde: secciones[Math.min(secciones.length - 1, Math.floor(r() * r() * secciones.length * 1.6))] });
    }
    l.sort((a, b) => a.t - b.t);
    try { localStorage.setItem(LLAVE_AN, JSON.stringify(l)); } catch (e) {}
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
    get proveedores() { return S.proveedores || []; },
    get compras() { return S.compras || []; },
    get gastos() { return S.gastos || []; },
    get cierres() { return S.cierres || []; },
    get devoluciones() { return S.devoluciones || []; },
    get usuarios() { return S.usuarios || []; },
    get bitacora() { return S.bitacora || []; },
    get contenido() { return S.contenido; },
    get mensajes() { return S.mensajes; },
    get analitica() { return leerAn(); },
    categorias: D.categorias, estados: D.estados, guia: D.tallasGuia, kitIds: D.kit,
    on, producto, precioDe, disponible, totalDisponible, llave, calcular, pedir, pedido, buscarPedido, seguimiento, porSeguimiento, pedidosDeTel,
    adjuntarComprobante, cambiarEstado, guardarProducto, nuevoId, ajustarStock, guardarCupon, quitarCupon,
    guardarAjustes, restablecer, vence, agregarResena, resenaEstado, resenasDe, promedio, contraPermitida: z => contraPermitida(S.ajustes, z), fmt, Q, estadoN, estadoCorto, hexDe, waUrl, esc,
    lista, guardarEn, quitarDe, anotar, registrar, mover, recibirCompra, nuevaCompra, actualizarPedido, pedirDevolucion, devolucionesDe, resolverDevolucion, guardarContenido, guardarMensajes, textoMensaje, verificarPin, evento, quienSoy, recargar: () => { S = leer() || S; }
  };
})();
