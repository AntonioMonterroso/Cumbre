const P = window.PANEL;
const { $, $$, ico, esc, Q, aviso, preguntar, sinAcentos, img } = P;

const ORIGINAL = {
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
const CLAVES = Object.keys(ORIGINAL);
const LIM = { rotan: [1, 6], fotos: [1, 10], franja1: [1, 8], franja2: [1, 8], destacados: [0, 4] };
const LARGO = { antetitulo: 60, linea1: 26, linea2: 26, linea3: 26, rotan: 14, bajada: 220, franja1: 32, franja2: 32, catTitulo: 50, catTexto: 220, frase: 60, anuncio: 90 };
const LLAVE = "cumbre.cn.borrador";

const copia = o => JSON.parse(JSON.stringify(o));
const fotoUrl = (id, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=${w}`;
const idDe = t => {
  t = String(t || "").trim();
  const m = t.match(/photo-(\d{6,}-[0-9a-f]{6,})/i);
  if (m) return m[1];
  return /^\d{6,}-[0-9a-f]{6,}$/i.test(t) ? t : "";
};
const urlCat = t => {
  t = String(t || "").trim();
  if (!t) return "";
  const id = idDe(t);
  if (id) return fotoUrl(id, 1100);
  return /^https:\/\/\S+$/.test(t) ? t : "";
};
const posDe = p => { const m = String(p || "").match(/(-?[\d.]+)%\s+(-?[\d.]+)%/); return m ? [Number(m[1]), Number(m[2])] : [50, 50]; };
const limitar = n => Math.max(0, Math.min(100, Math.round(n)));

function actual() {
  const c = CMB.contenido || {};
  const o = {};
  for (const k of CLAVES) o[k] = copia(c[k] ?? ORIGINAL[k]);
  for (const k of ["rotan", "fotos", "franja1", "franja2", "destacados"]) if (!Array.isArray(o[k])) o[k] = copia(ORIGINAL[k]);
  if (!o.categorias || typeof o.categorias !== "object") o.categorias = {};
  o.anuncio = { activo: !!(o.anuncio && o.anuncio.activo), texto: String((o.anuncio && o.anuncio.texto) || "") };
  o.fotos = o.fotos.filter(f => f && f.id).map(f => ({ id: f.id, pos: f.pos || "50% 50%" }));
  return o;
}

const guardado = P.leer(LLAVE, null);
let borrador = guardado && guardado.b ? guardado.b : null;
let base = guardado && guardado.base ? guardado.base : "";
let destQ = "";
let rotI = 0;
let reloj = null;
let vistaEl = null;

const sucio = () => !!borrador && JSON.stringify(borrador) !== base;
function tomar() { borrador = actual(); base = JSON.stringify(borrador); P.guardar(LLAVE, null); }
function recordar() { P.guardar(LLAVE, sucio() ? { b: borrador, base } : null); }

function poner(k, v) {
  const b = borrador;
  const partes = k.split(".");
  if (partes[0] === "cat") {
    const [, id, campo] = partes;
    const o = { ...(b.categorias[id] || {}) };
    if (v === "" || v == null) delete o[campo]; else o[campo] = v;
    if (Object.keys(o).length) b.categorias[id] = o; else delete b.categorias[id];
    return;
  }
  if (partes[0] === "anuncio") { b.anuncio[partes[1]] = v; return; }
  if (partes.length === 2 && Array.isArray(b[partes[0]])) { b[partes[0]][Number(partes[1])] = v; return; }
  b[k] = v;
}

function lista(nombre, ph) {
  const arr = borrador[nombre];
  const [min, max] = LIM[nombre];
  return `<ol class="cn-lista" data-lista="${nombre}">${arr.map((v, i) => `<li class="cn-fila">
      <span class="cn-num" aria-hidden="true">${i + 1}</span>
      <input class="entrada-texto" data-k="${nombre}.${i}" value="${esc(v)}" maxlength="${LARGO[nombre]}" placeholder="${esc(ph)}" aria-label="${esc(ph)} ${i + 1}">
      <span class="cn-flechas">
        <button type="button" class="btn-icono" data-a="sube" data-i="${i}" title="Subir" aria-label="Subir ${i + 1}" ${i === 0 ? "disabled" : ""}>${ico("flecha-arriba")}</button>
        <button type="button" class="btn-icono" data-a="baja" data-i="${i}" title="Bajar" aria-label="Bajar ${i + 1}" ${i === arr.length - 1 ? "disabled" : ""}>${ico("flecha-abajo")}</button>
        <button type="button" class="btn-icono" data-a="quita" data-i="${i}" title="${arr.length <= min ? `Debe quedar al menos ${min}` : "Quitar"}" aria-label="Quitar ${i + 1}" ${arr.length <= min ? "disabled" : ""}>${ico("basura")}</button>
      </span>
    </li>`).join("")}</ol>
    <button type="button" class="btn claro chico" data-lista="${nombre}" data-a="mas" ${arr.length >= max ? "disabled" : ""} title="${arr.length >= max ? `Máximo ${max}` : "Agrega otra al final"}">${ico("mas")} Agregar</button>`;
}

function htmlTexto() {
  const b = borrador;
  const r = b.rotan;
  return `<span class="cn-prev-ante">${esc(b.antetitulo)}</span>
    <p class="cn-prev-tit"><span>${esc(b.linea1)}</span><span>${esc(b.linea2)}</span><span><em>${esc(b.linea3)}${b.linea3 ? " " : ""}<span class="cn-rot">${r.map((w, i) => `<span class="${i === rotI % r.length ? "actual" : ""}">${esc(w)}</span>`).join("")}</span></em></span></p>
    <p class="cn-prev-baj">${esc(b.bajada)}</p>`;
}
function htmlFotoPrev() {
  const f = borrador.fotos[0];
  return f ? `<img src="${fotoUrl(f.id, 800)}" alt="" style="object-position:${esc(f.pos)}" decoding="async">` : "";
}

function htmlPortada() {
  const b = borrador;
  return `<section class="tarjeta-p cn-tarjeta"><h2>Portada</h2>
    <div class="cn-portada">
      <div class="cn-campos">
        <div class="campo"><label for="cn-ante">Antetítulo</label><input class="entrada-texto" id="cn-ante" data-k="antetitulo" value="${esc(b.antetitulo)}" maxlength="${LARGO.antetitulo}"><span class="error"></span></div>
        <div class="rejilla-campos cn-lineas">
          <div class="campo"><label for="cn-l1">Línea 1</label><input class="entrada-texto" id="cn-l1" data-k="linea1" value="${esc(b.linea1)}" maxlength="${LARGO.linea1}"><span class="error"></span></div>
          <div class="campo"><label for="cn-l2">Línea 2</label><input class="entrada-texto" id="cn-l2" data-k="linea2" value="${esc(b.linea2)}" maxlength="${LARGO.linea2}"><span class="error"></span></div>
          <div class="campo todo"><label for="cn-l3">Línea 3 <span class="ayuda">(va en rosa; al final rotan las palabras de abajo)</span></label><input class="entrada-texto" id="cn-l3" data-k="linea3" value="${esc(b.linea3)}" maxlength="${LARGO.linea3}"><span class="error"></span></div>
        </div>
        <div class="campo" id="cn-c-rotan"><span>Palabras que rotan <span class="ayuda">(de 1 a 6, en este orden)</span></span>${lista("rotan", "Palabra")}<span class="error"></span></div>
        <div class="campo"><label for="cn-baj">Bajada</label><textarea class="entrada-texto" id="cn-baj" data-k="bajada" maxlength="${LARGO.bajada}" rows="3">${esc(b.bajada)}</textarea><span class="error"></span></div>
      </div>
      <div class="cn-prev-caja">
        <div class="cn-prev" aria-label="Vista previa de la portada">
          <div class="cn-prev-foto" id="cn-prev-foto">${htmlFotoPrev()}</div>
          <div class="cn-prev-txt" id="cn-prev-txt">${htmlTexto()}</div>
        </div>
        <small class="cn-nota">Vista previa en vivo. La tienda cambia cuando guardas.</small>
      </div>
    </div>
  </section>`;
}

function htmlFotos() {
  const f = borrador.fotos;
  const [min, max] = LIM.fotos;
  return `<section class="tarjeta-p cn-tarjeta" id="cn-c-fotos"><h2>Fotos de la portada</h2>
    <p class="cn-explica">Rotan en ese orden; la primera es la que se ve al abrir la tienda. Toca cada foto en el punto que debe quedar al centro cuando se recorta.</p>
    <div class="cn-fotos">${f.map((x, i) => { const [px, py] = posDe(x.pos); return `<div class="cn-foto">
      <button type="button" class="cn-foco" data-cn-foco="${i}" title="Toca el punto que debe quedar al centro" aria-label="Punto de enfoque de la foto ${i + 1}: ${px} % horizontal, ${py} % vertical. Las flechas del teclado lo mueven.">
        <img src="${fotoUrl(x.id, 480)}" alt="" decoding="async">
        <i class="cn-punto" style="left:${px}%;top:${py}%"></i>
      </button>
      <div class="cn-foto-pie">
        <span class="cn-mini" title="Así se recorta"><img src="${fotoUrl(x.id, 200)}" alt="" loading="lazy" decoding="async" style="object-position:${esc(x.pos)}"></span>
        <span class="cn-foto-dato"><b>Foto ${i + 1}${i === 0 ? " · al abrir" : ""}</b><small data-cn-pos="${i}">Centro ${px} % · ${py} %</small></span>
      </div>
      <div class="cn-flechas" data-lista="fotos">
        <button type="button" class="btn-icono" data-a="sube" data-i="${i}" title="Pasar antes" aria-label="Pasar la foto ${i + 1} antes" ${i === 0 ? "disabled" : ""}>${ico("flecha-arriba")}</button>
        <button type="button" class="btn-icono" data-a="baja" data-i="${i}" title="Pasar después" aria-label="Pasar la foto ${i + 1} después" ${i === f.length - 1 ? "disabled" : ""}>${ico("flecha-abajo")}</button>
        <button type="button" class="btn-icono" data-a="quita" data-i="${i}" title="${f.length <= min ? "Debe quedar al menos una foto" : "Quitar esta foto"}" aria-label="Quitar la foto ${i + 1}" ${f.length <= min ? "disabled" : ""}>${ico("basura")}</button>
      </div>
    </div>`; }).join("")}</div>
    <div class="cn-agregar">
      <div class="campo"><label for="cn-foto-nueva">Agregar foto <span class="ayuda">(enlace de images.unsplash.com o el id, como 1538805060514-97d9cc17730c)</span></label><input class="entrada-texto" id="cn-foto-nueva" data-k="foto-nueva" inputmode="url" autocomplete="off" placeholder="https://images.unsplash.com/photo-…" ${f.length >= max ? "disabled" : ""}><span class="error"></span></div>
      <button type="button" class="btn oscuro" data-a="foto-mas" ${f.length >= max ? "disabled" : ""} title="${f.length >= max ? `Máximo ${max} fotos` : "Agrega la foto al final de la lista"}">${ico("foto")} Agregar foto</button>
    </div>
  </section>`;
}

function htmlFranja() {
  return `<section class="tarjeta-p cn-tarjeta"><h2>Franja de letras grandes</h2>
    <p class="cn-explica">Dos filas que corren de lado a lado. Frases cortas se leen mejor.</p>
    <div class="cn-dos">
      <div class="campo" id="cn-c-franja1"><span>Fila de arriba</span>${lista("franja1", "Frase")}<span class="error"></span></div>
      <div class="campo" id="cn-c-franja2"><span>Fila de abajo <span class="ayuda">(letras huecas)</span></span>${lista("franja2", "Frase")}<span class="error"></span></div>
    </div>
  </section>`;
}

function fotoCat(c) {
  const o = borrador.categorias[c.id] || {};
  return urlCat(o.foto) || c.foto;
}
function htmlCats() {
  const b = borrador;
  return `<section class="tarjeta-p cn-tarjeta"><h2>Categorías</h2>
    <div class="rejilla-campos">
      <div class="campo"><label for="cn-cat-t">Título de la sección</label><input class="entrada-texto" id="cn-cat-t" data-k="catTitulo" value="${esc(b.catTitulo)}" maxlength="${LARGO.catTitulo}"><span class="error"></span></div>
      <div class="campo"><label for="cn-cat-x">Texto</label><input class="entrada-texto" id="cn-cat-x" data-k="catTexto" value="${esc(b.catTexto)}" maxlength="${LARGO.catTexto}"><span class="error"></span></div>
    </div>
    <div class="cn-cats">${CMB.categorias.map(c => { const o = b.categorias[c.id] || {}; return `<div class="cn-cat" data-cn-cat="${c.id}">
      <img src="${esc(img({ foto: fotoCat(c) }, null, 300))}" alt="" loading="lazy" decoding="async" data-cn-catimg="${c.id}">
      <div class="cn-cat-campos">
        <b>${esc(c.nombre)}</b>
        <div class="campo"><label for="cn-cf-${c.id}">Frase</label><input class="entrada-texto" id="cn-cf-${c.id}" data-k="cat.${c.id}.frase" value="${esc(o.frase || "")}" placeholder="${esc(c.frase)}" maxlength="${LARGO.frase}"></div>
        <div class="campo"><label for="cn-cu-${c.id}">Foto <span class="ayuda">(vacío = la original)</span></label><input class="entrada-texto" id="cn-cu-${c.id}" data-k="cat.${c.id}.foto" value="${esc(o.foto || "")}" placeholder="Enlace https o id de Unsplash" inputmode="url" autocomplete="off"><span class="error"></span></div>
      </div>
    </div>`; }).join("")}</div>
  </section>`;
}

function htmlElegidos() {
  const d = borrador.destacados;
  if (!d.length) return `<div class="nada cn-nada">Sin escoger: la tienda muestra los 3 más vendidos.</div>`;
  return `<ol class="cn-lista" data-lista="destacados">${d.map((id, i) => { const p = CMB.producto(id); return `<li class="cn-fila cn-elegido">
      <span class="cn-num" aria-hidden="true">${i + 1}</span>
      <span class="cn-prod"><img src="${esc(img(p, null, 120))}" alt=""><span><b>${esc(p ? p.nombre : "Producto borrado")}</b><small>${p ? Q(p.precio) + (p.activo ? "" : " · oculto en la tienda") : "Ya no existe"}</small></span></span>
      <span class="cn-flechas">
        <button type="button" class="btn-icono" data-a="sube" data-i="${i}" title="Subir" aria-label="Subir ${esc(p ? p.nombre : "")}" ${i === 0 ? "disabled" : ""}>${ico("flecha-arriba")}</button>
        <button type="button" class="btn-icono" data-a="baja" data-i="${i}" title="Bajar" aria-label="Bajar ${esc(p ? p.nombre : "")}" ${i === d.length - 1 ? "disabled" : ""}>${ico("flecha-abajo")}</button>
        <button type="button" class="btn-icono" data-a="quita" data-i="${i}" title="Quitar de destacados" aria-label="Quitar ${esc(p ? p.nombre : "")}">${ico("x")}</button>
      </span>
    </li>`; }).join("")}</ol>`;
}
function htmlProductos() {
  const d = borrador.destacados;
  const lleno = d.length >= LIM.destacados[1];
  const q = sinAcentos(destQ);
  const l = CMB.productos.filter(p => p.activo && (!q || sinAcentos(p.nombre + " " + p.marca + " " + P.catN(p.cat)).includes(q)));
  if (!l.length) return `<div class="nada">Sin resultados.</div>`;
  return l.map(p => { const ya = d.includes(p.id); return `<button type="button" class="cn-opcion" data-cn-prod="${p.id}" aria-pressed="${ya}" ${!ya && lleno ? "disabled" : ""} title="${ya ? "Quitar de destacados" : lleno ? "Ya hay 4. Quita uno para cambiarlo." : "Agregar a destacados"}">
      <img src="${esc(img(p, null, 120))}" alt="" loading="lazy" decoding="async">
      <span><b>${esc(p.nombre)}</b><small>${esc(P.catN(p.cat))} · ${Q(p.precio)}</small></span>
      <span class="cn-marca">${ya ? ico("check") : ico("mas")}</span>
    </button>`; }).join("");
}
function htmlDest() {
  return `<section class="tarjeta-p cn-tarjeta"><h2 class="con-acc">Destacados de la portada <span class="cn-cuenta" id="cn-dest-n">${borrador.destacados.length} de 4</span></h2>
    <div class="cn-dest">
      <div class="campo"><span>Así aparecen</span><div id="cn-elegidos">${htmlElegidos()}</div></div>
      <div class="campo"><label for="cn-dest-q">Escoge hasta 4</label><div class="con-icono">${ico("buscar")}<input class="entrada-texto" id="cn-dest-q" data-k="dest-q" type="search" placeholder="Nombre, marca o categoría" value="${esc(destQ)}" autocomplete="off"></div>
        <div class="cn-opciones" id="cn-opciones">${htmlProductos()}</div></div>
    </div>
  </section>`;
}

function htmlAnuncio() {
  const a = borrador.anuncio;
  return `<section class="tarjeta-p cn-tarjeta" id="cn-c-anuncio"><h2>Anuncio arriba de la tienda</h2>
    <label class="casilla"><input type="checkbox" data-k="anuncio.activo" ${a.activo ? "checked" : ""}> Mostrar el anuncio</label>
    <div class="campo"><label for="cn-an">Texto <span class="ayuda">(máximo ${LARGO.anuncio} letras)</span></label><input class="entrada-texto" id="cn-an" data-k="anuncio.texto" value="${esc(a.texto)}" maxlength="${LARGO.anuncio}" placeholder="Ej.: Envío gratis desde Q 350.00 este fin de semana"><span class="cn-contador" id="cn-an-n">${a.texto.length} / ${LARGO.anuncio}</span><span class="error"></span></div>
    <div class="cn-anuncio ${a.activo ? "" : "apagado"}" id="cn-an-prev" aria-hidden="true">${a.activo ? esc(a.texto || "Escribe el texto del anuncio") : "Anuncio apagado"}</div>
  </section>`;
}

function pintarVista() {
  const t = $("#cn-prev-txt");
  if (t) t.innerHTML = htmlTexto();
}
function pintarFotoPrev() {
  const f = $("#cn-prev-foto");
  if (f) f.innerHTML = htmlFotoPrev();
}
function estadoBarra() {
  const s = sucio();
  const b = $("#cn-barra");
  if (!b) return;
  b.classList.toggle("sucia", s);
  $("#cn-estado").textContent = s ? "Tienes cambios sin guardar" : "Todo está guardado";
  $("#cn-guardar").disabled = !s;
  $("#cn-descartar").disabled = !s;
}
function pintarAnuncio() {
  const a = borrador.anuncio;
  const n = $("#cn-an-n");
  if (n) n.textContent = `${a.texto.length} / ${LARGO.anuncio}`;
  const p = $("#cn-an-prev");
  if (p) { p.classList.toggle("apagado", !a.activo); p.textContent = a.activo ? (a.texto || "Escribe el texto del anuncio") : "Anuncio apagado"; }
}
function pintarDest() {
  const e = $("#cn-elegidos");
  if (e) e.innerHTML = htmlElegidos();
  const o = $("#cn-opciones");
  if (o) o.innerHTML = htmlProductos();
  const n = $("#cn-dest-n");
  if (n) n.textContent = `${borrador.destacados.length} de 4`;
}

function rotar() {
  const r = $(".cn-rot");
  if (!r) { clearInterval(reloj); reloj = null; return; }
  const ps = $$("span", r);
  if (ps.length < 2) return;
  const vieja = ps[rotI % ps.length];
  rotI = (rotI + 1) % ps.length;
  const nueva = ps[rotI];
  vieja.classList.remove("actual");
  vieja.classList.add("sale");
  nueva.classList.add("actual");
  setTimeout(() => vieja.classList.remove("sale"), 300);
}
function arrancar() { if (!reloj) reloj = setInterval(rotar, 2400); }

function pintarC() {
  const el = vistaEl;
  if (!el) return;
  const a = document.activeElement;
  const k = a && el.contains(a) && a.dataset ? a.dataset.k : null;
  let sel = null;
  try { sel = k && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null; } catch (e) {}
  el.classList.toggle("cn-quieto", !!el.querySelector("#cn-barra"));
  el.innerHTML = `
    <div class="herr cn-herr">
      <p>Edita los textos y las fotos de la tienda sin tocar código. Nada cambia en la tienda hasta que guardas.</p>
      <div class="cn-acciones">
        <a class="btn claro" href="index.html" target="_blank" rel="noopener" title="Abre la tienda en otra pestaña. Lo que no hayas guardado todavía no se ve ahí.">${ico("tienda")} Ver en la tienda</a>
        <button type="button" class="btn claro cn-peligro" data-a="original" title="Regresa todos los textos, fotos, destacados y el anuncio a como venían">Volver a lo original</button>
      </div>
    </div>
    ${htmlPortada()}
    ${htmlFotos()}
    <div class="cn-dos-tarjetas">${htmlFranja()}${htmlAnuncio()}</div>
    ${htmlCats()}
    ${htmlDest()}
    <div class="cn-barra" id="cn-barra" role="region" aria-label="Guardar cambios del contenido">
      <span class="cn-estado"><i aria-hidden="true"></i><span id="cn-estado" aria-live="polite"></span></span>
      <span class="cn-barra-btns">
        <button type="button" class="btn claro" id="cn-descartar" data-a="descartar" title="Deja todo como está guardado ahora">Descartar</button>
        <button type="button" class="btn oscuro" id="cn-guardar" data-a="guardar" title="Guarda y la tienda lo muestra de una vez">${ico("check")} Guardar cambios</button>
      </span>
    </div>`;
  if (k) {
    const n = el.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (n) { n.focus({ preventScroll: true }); if (sel) try { n.setSelectionRange(sel[0], sel[1]); } catch (e) {} }
  }
  el.oninput = alEscribir;
  el.onchange = alEscribir;
  el.onclick = alTocar;
  el.onkeydown = alTecla;
  estadoBarra();
  arrancar();
}

function alEscribir(e) {
  const t = e.target;
  const k = t.dataset && t.dataset.k;
  if (!k) return;
  if (k === "dest-q") { destQ = t.value; const o = $("#cn-opciones"); if (o) o.innerHTML = htmlProductos(); return; }
  if (k === "foto-nueva") { if (e.type === "input") marcar(t, ""); return; }
  const v = t.type === "checkbox" ? t.checked : t.value;
  poner(k, v);
  const c = t.closest(".campo");
  if (c && c.classList.contains("mal")) marcar(t, "");
  if (k.startsWith("cat.") && k.endsWith(".foto")) {
    const id = k.split(".")[1];
    const cat = CMB.categorias.find(x => x.id === id);
    const im = $(`[data-cn-catimg="${CSS.escape(id)}"]`);
    if (cat && im) { const u = img({ foto: fotoCat(cat) }, null, 300); if (im.getAttribute("src") !== u) im.src = u; }
  }
  if (k.startsWith("anuncio")) pintarAnuncio();
  if (k.startsWith("rotan.") && e.type === "input") rotI = Number(k.split(".")[1]);
  pintarVista();
  estadoBarra();
  recordar();
}

function marcar(input, msg) {
  const c = input && input.closest(".campo");
  if (!c) return !msg;
  c.classList.toggle("mal", !!msg);
  const er = $(":scope > .error", c);
  if (er) er.textContent = msg || "";
  return !msg;
}

function moverEn(arr, i, d) {
  const j = i + d;
  if (j < 0 || j >= arr.length) return false;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return true;
}

function cambiar() { estadoBarra(); recordar(); }

async function agregarFoto() {
  const inp = $("#cn-foto-nueva");
  const id = idDe(inp.value);
  if (!id) { marcar(inp, "No encuentro el id. Pega el enlace que empieza con https://images.unsplash.com/photo-… o solo el id."); inp.focus(); return; }
  if (borrador.fotos.some(f => f.id === id)) { marcar(inp, "Esa foto ya está en la lista."); inp.focus(); return; }
  const btn = $('[data-a="foto-mas"]');
  btn.disabled = true;
  const ok = await new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = fotoUrl(id, 200); setTimeout(() => r(null), 9000); });
  btn.disabled = false;
  if (ok === false) { marcar(inp, "Esa foto no se pudo abrir. Revisa el enlace."); return; }
  borrador.fotos.push({ id, pos: "50% 50%" });
  inp.value = "";
  cambiar();
  pintarC();
  aviso("Foto agregada al final. Toca la foto para escoger su centro.");
}

function enfocar(i, x, y) {
  const f = borrador.fotos[i];
  if (!f) return;
  f.pos = `${limitar(x)}% ${limitar(y)}%`;
  const [px, py] = posDe(f.pos);
  const b = $(`[data-cn-foco="${i}"]`);
  if (b) {
    const pt = $(".cn-punto", b);
    pt.style.left = px + "%";
    pt.style.top = py + "%";
    pt.classList.remove("toca");
    void pt.offsetWidth;
    pt.classList.add("toca");
    b.setAttribute("aria-label", `Punto de enfoque de la foto ${i + 1}: ${px} % horizontal, ${py} % vertical. Las flechas del teclado lo mueven.`);
    const mini = $(".cn-mini img", b.closest(".cn-foto"));
    if (mini) mini.style.objectPosition = f.pos;
  }
  const s = $(`[data-cn-pos="${i}"]`);
  if (s) s.textContent = `Centro ${px} % · ${py} %`;
  if (i === 0) { const im = $("#cn-prev-foto img"); if (im) im.style.objectPosition = f.pos; }
  cambiar();
}

function validar() {
  const b = borrador;
  const errores = [];
  const fijar = (sel, msg) => { const n = typeof sel === "string" ? $(sel) : sel; if (n) marcar(n, msg); if (msg) errores.push([n, msg]); };
  $$("#vista .campo.mal").forEach(c => { c.classList.remove("mal"); const er = $(":scope > .error", c); if (er) er.textContent = ""; });
  const lim = s => String(s || "").trim();
  fijar("#cn-l1", lim(b.linea1) ? "" : "Escribe la primera línea.");
  fijar("#cn-l2", lim(b.linea2) ? "" : "Escribe la segunda línea.");
  fijar("#cn-l3", lim(b.linea3) ? "" : "Escribe la tercera línea.");
  const grupo = (id, arr, msg) => { const c = $(id); if (!c) return; const er = $(":scope > .error", c); const mal = !arr.some(x => lim(x)); c.classList.toggle("mal", mal); if (er) er.textContent = mal ? msg : ""; if (mal) errores.push([c, msg]); };
  grupo("#cn-c-rotan", b.rotan, "Deja al menos una palabra.");
  grupo("#cn-c-franja1", b.franja1, "Deja al menos una frase.");
  grupo("#cn-c-franja2", b.franja2, "Deja al menos una frase.");
  fijar("#cn-cat-t", lim(b.catTitulo) ? "" : "Escribe el título de la sección.");
  fijar("#cn-an", b.anuncio.activo && !lim(b.anuncio.texto) ? "Escribe el texto o apaga el anuncio." : "");
  for (const c of CMB.categorias) {
    const o = b.categorias[c.id] || {};
    fijar(`#cn-cu-${c.id}`, o.foto && !urlCat(o.foto) ? "Pega un enlace que empiece con https:// o un id de Unsplash." : "");
  }
  if (!b.fotos.length) errores.push([$("#cn-c-fotos"), "Deja al menos una foto."]);
  return errores;
}

function limpio() {
  const b = borrador;
  const t = s => String(s || "").trim();
  const cats = {};
  for (const c of CMB.categorias) {
    const o = b.categorias[c.id] || {};
    const r = {};
    const fr = t(o.frase);
    if (fr && fr !== c.frase) r.frase = fr;
    const fo = urlCat(o.foto);
    if (fo && fo !== c.foto) r.foto = fo;
    if (Object.keys(r).length) cats[c.id] = r;
  }
  return {
    antetitulo: t(b.antetitulo),
    linea1: t(b.linea1),
    linea2: t(b.linea2),
    linea3: t(b.linea3),
    rotan: b.rotan.map(t).filter(Boolean),
    bajada: t(b.bajada),
    fotos: b.fotos.map(f => ({ id: f.id, pos: f.pos || "50% 50%" })),
    franja1: b.franja1.map(t).filter(Boolean),
    franja2: b.franja2.map(t).filter(Boolean),
    catTitulo: t(b.catTitulo),
    catTexto: t(b.catTexto),
    categorias: cats,
    destacados: b.destacados.filter(id => CMB.producto(id)).slice(0, 4),
    anuncio: { activo: !!b.anuncio.activo, texto: t(b.anuncio.texto).slice(0, LARGO.anuncio) }
  };
}

function guardarTodo() {
  const err = validar();
  if (err.length) {
    const [n, msg] = err[0];
    aviso(esc(msg), { tipo: "mal" });
    if (n) { n.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); const f = n.matches("input, textarea") ? n : $("input", n); if (f) f.focus({ preventScroll: true }); }
    return;
  }
  const c = limpio();
  borrador = copia(c);
  base = JSON.stringify(borrador);
  P.guardar(LLAVE, null);
  CMB.guardarContenido(c);
  tomar();
  pintarC();
  aviso("Contenido guardado. La tienda ya lo muestra.", { accion: "Ver tienda", fn: () => open("index.html", "_blank", "noopener") });
}

async function volverOriginal() {
  const r = await preguntar({ titulo: "Volver a lo original", texto: "Los textos, las fotos, las categorías, los destacados y el anuncio regresan a como venían, y se guarda de una vez. Lo que no hayas guardado se pierde.", aceptar: "Volver a lo original", peligro: true });
  if (!r) return;
  const antes = actual();
  borrador = copia(ORIGINAL);
  base = JSON.stringify(borrador);
  P.guardar(LLAVE, null);
  CMB.guardarContenido(copia(ORIGINAL));
  tomar();
  pintarC();
  aviso("La tienda volvió a sus textos y fotos originales.", { accion: "Deshacer", ms: 8000, fn: () => { borrador = copia(antes); base = JSON.stringify(borrador); CMB.guardarContenido(copia(antes)); tomar(); if ($("#cn-barra")) pintarC(); aviso("Listo, quedó como antes."); } });
}

function alTocar(e) {
  const foco = e.target.closest("[data-cn-foco]");
  if (foco) {
    if (e.detail === 0) return;
    const im = $("img", foco).getBoundingClientRect();
    if (!im.width || !im.height) return;
    enfocar(Number(foco.dataset.cnFoco), (e.clientX - im.left) / im.width * 100, (e.clientY - im.top) / im.height * 100);
    return;
  }
  const pr = e.target.closest("[data-cn-prod]");
  if (pr) {
    const id = pr.dataset.cnProd;
    const d = borrador.destacados;
    const i = d.indexOf(id);
    if (i >= 0) d.splice(i, 1); else if (d.length < LIM.destacados[1]) d.push(id);
    pintarDest();
    const nb = $(`[data-cn-prod="${CSS.escape(id)}"]`);
    if (nb && !nb.disabled) nb.focus({ preventScroll: true });
    cambiar();
    return;
  }
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled) return;
  const a = b.dataset.a;
  if (a === "guardar") return guardarTodo();
  if (a === "descartar") { tomar(); pintarC(); aviso("Cambios descartados."); return; }
  if (a === "original") return volverOriginal();
  if (a === "foto-mas") return agregarFoto();
  const ln = b.closest("[data-lista]");
  if (!ln) return;
  const nombre = ln.dataset.lista;
  const arr = borrador[nombre];
  const i = Number(b.dataset.i);
  const [min, max] = LIM[nombre];
  let cambio = false;
  if (a === "mas" && arr.length < max) { arr.push(""); cambio = true; }
  if (a === "sube") cambio = moverEn(arr, i, -1);
  if (a === "baja") cambio = moverEn(arr, i, 1);
  if (a === "quita" && arr.length > min) { arr.splice(i, 1); cambio = true; }
  if (!cambio) return;
  if (nombre === "rotan") rotI = 0;
  cambiar();
  if (nombre === "destacados") { pintarDest(); return; }
  pintarC();
  if (a === "mas") { const n = $(`[data-k="${nombre}.${arr.length - 1}"]`); if (n) n.focus(); }
  else {
    const j = a === "sube" ? i - 1 : a === "baja" ? i + 1 : Math.min(i, arr.length - 1);
    const sel = nombre === "fotos" ? `[data-lista="fotos"] [data-a="${a}"][data-i="${j}"]` : `[data-lista="${nombre}"] [data-a="${a}"][data-i="${j}"]`;
    const n = $(sel) && !$(sel).disabled ? $(sel) : $(nombre === "fotos" ? `[data-cn-foco="${Math.max(0, j)}"]` : `[data-k="${nombre}.${Math.max(0, j)}"]`);
    if (n) n.focus({ preventScroll: true });
  }
}

function alTecla(e) {
  const foco = e.target.closest && e.target.closest("[data-cn-foco]");
  if (foco) {
    const paso = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
    if (!paso) return;
    e.preventDefault();
    const i = Number(foco.dataset.cnFoco);
    const [x, y] = posDe(borrador.fotos[i].pos);
    enfocar(i, x + paso[0], y + paso[1]);
    return;
  }
  if (e.target.id === "cn-foto-nueva" && e.key === "Enter") { e.preventDefault(); agregarFoto(); }
}

P.VISTAS.contenido = el => {
  vistaEl = el;
  if (!borrador || !sucio()) tomar();
  pintarC();
};
