"use strict";
window.CMB_DATOS = (() => {
  const C = {
    negro: { n: "Negro", hex: "#1a1b1e" },
    tiza: { n: "Tiza", hex: "#e6e1d6" },
    rosa: { n: "Rosa", hex: "#f4a3c4" },
    lila: { n: "Lila", hex: "#b7b2f0" },
    cielo: { n: "Cielo", hex: "#a6cdf5" },
    noche: { n: "Noche", hex: "#1b2340" },
    gris: { n: "Gris", hex: "#878c94" },
    blanco: { n: "Blanco", hex: "#f2f2ef" },
    marino: { n: "Marino", hex: "#1f2a44" },
    rojo: { n: "Rojo", hex: "#c8322b" },
    oliva: { n: "Oliva", hex: "#5c6440" }
  };

  const categorias = [
    { id: "running", nombre: "Running", frase: "Kilómetros sin distracciones", modelo: "cinturon" },
    { id: "gym", nombre: "Gym", frase: "Fuerza que se nota", modelo: "pesa" },
    { id: "calcetas", nombre: "Calcetas", frase: "Donde empieza cada paso", modelo: "calceta" },
    { id: "accesorios", nombre: "Accesorios", frase: "Lo que falta en tu maleta", modelo: "botella" }
  ];

  const productos = [
    { id: "p01", nombre: "Cinturón Pulse", cat: "running", marca: "CUMBRE", precio: 110, modelo: "cinturon", colores: [C.negro, C.rosa, C.gris], tallas: ["S-M", "L-XL"], desc: "Bolsa elástica que no rebota. Cabe un teléfono de 6.7 pulgadas, llaves y un gel. Cierre reflectivo para correr de noche.", nuevo: true, vendidos: 64 },
    { id: "p02", nombre: "Botella Summit 750 ml", cat: "accesorios", marca: "CUMBRE", precio: 175, modelo: "botella", colores: [C.negro, C.tiza, C.rosa], tallas: ["Única"], desc: "Acero de doble pared: 24 horas fría y 12 caliente. Tapa con asa que no gotea en la maleta.", vendidos: 91 },
    { id: "p03", nombre: "Lentes Vector", cat: "accesorios", marca: "Multimarca", precio: 180, antes: 220, modelo: "lentes", colores: [C.negro, C.blanco], tallas: ["Única"], desc: "Lente envolvente con protección UV400 y acabado espejo. 27 gramos: te olvidas de que los llevas.", vendidos: 38 },
    { id: "p04", nombre: "Gorra Trail Air", cat: "running", marca: "CUMBRE", precio: 120, modelo: "gorra", colores: [C.noche, C.lila, C.rosa], tallas: ["Ajustable"], desc: "Tela perforada que seca en minutos. Visera flexible que se guarda doblada sin perder la forma.", vendidos: 27 },
    { id: "p05", nombre: "Muñequeras Sweat (par)", cat: "running", marca: "Multimarca", precio: 45, modelo: "munequera", colores: [C.negro, C.blanco, C.rosa], tallas: ["Única"], desc: "Algodón grueso con elástico. Detiene el sudor antes de que llegue a tus manos.", vendidos: 55 },
    { id: "p06", nombre: "Banda Loop", cat: "gym", marca: "CUMBRE", precio: 85, modelo: "banda", colores: [{ n: "Ligera", hex: "#a6cdf5" }, { n: "Media", hex: "#f4a3c4" }, { n: "Fuerte", hex: "#1b2340" }], tallas: ["Única"], desc: "Látex de una sola pieza para glúteos, movilidad y calentamiento. El color indica la resistencia.", vendidos: 120 },
    { id: "p07", nombre: "Guantes Grip Pro", cat: "gym", marca: "CUMBRE", precio: 125, modelo: "guante", colores: [C.negro, C.gris], tallas: ["S", "M", "L", "XL"], desc: "Palma acolchada con silicona y muñequera de velcro. Agarre firme sin callos.", nuevo: true, vendidos: 73 },
    { id: "p08", nombre: "Mancuerna hexagonal", cat: "gym", marca: "Multimarca", precio: 120, modelo: "mancuerna", colores: [C.negro], tallas: ["5 lb", "10 lb", "15 lb", "20 lb"], precioTalla: { "10 lb": 165, "15 lb": 210, "20 lb": 255 }, desc: "Cabeza hexagonal que no rueda y mango moleteado. Precio por unidad.", vendidos: 44 },
    { id: "p09", nombre: "Pesa rusa", cat: "gym", marca: "CUMBRE", precio: 245, modelo: "pesa", colores: [C.negro, C.rosa], tallas: ["8 kg", "12 kg", "16 kg"], precioTalla: { "12 kg": 325, "16 kg": 410 }, desc: "Hierro fundido con base plana y asa amplia para swings a dos manos.", vendidos: 31 },
    { id: "p10", nombre: "Cuerda Speed", cat: "gym", marca: "CUMBRE", precio: 95, modelo: "cuerda", colores: [C.negro, C.rosa], tallas: ["Única"], desc: "Cable de acero recubierto y rodamientos en los mangos. Se ajusta a tu altura en un minuto.", vendidos: 48 },
    { id: "p11", nombre: "Rodillo Recovery", cat: "gym", marca: "Multimarca", precio: 160, antes: 190, modelo: "rodillo", colores: [C.negro, C.lila, C.cielo], tallas: ["Única"], desc: "Espuma firme con relieve para soltar piernas y espalda después de entrenar.", vendidos: 36 },
    { id: "p12", nombre: "Shaker 600 ml", cat: "accesorios", marca: "CUMBRE", precio: 60, modelo: "shaker", colores: [C.negro, C.tiza, C.rosa], tallas: ["Única"], desc: "Mezcla sin grumos con su esfera de acero. Tapa de rosca que no se abre en la maleta.", vendidos: 82 },
    { id: "p13", nombre: "Calcetas WRELS Performance", cat: "calcetas", marca: "WRELS", precio: 95, modelo: "calceta", forma: "larga", colores: [C.negro, C.blanco, C.marino], tallas: ["S", "M", "L"], desc: "Compresión ligera en el arco y talón reforzado. Para entrenamiento y running de distancia.", vendidos: 140 },
    { id: "p14", nombre: "Calcetas Comfort (3 pares)", cat: "calcetas", marca: "Multimarca", precio: 165, modelo: "calceta", forma: "tobillera", colores: [C.blanco, C.negro, C.gris], tallas: ["S", "M", "L"], desc: "Tobilleras con malla respirable en el empeine. Tres pares del mismo color.", nuevo: true, vendidos: 77 },
    { id: "p15", nombre: "Calcetas Training", cat: "calcetas", marca: "Multimarca", precio: 70, modelo: "calceta", forma: "media", colores: [C.gris, C.negro, C.rojo], tallas: ["S", "M", "L"], desc: "Algodón peinado con planta acolchada. Para el gimnasio y el día a día.", vendidos: 66 },
    { id: "p16", nombre: "Toalla Dry", cat: "accesorios", marca: "CUMBRE", precio: 90, modelo: "toalla", colores: [C.gris, C.rosa, C.cielo], tallas: ["Única"], desc: "Microfibra que absorbe el triple de su peso y seca en una hora. Viene con su bolsa.", vendidos: 40 }
  ];

  const tallasGuia = [
    ["Calcetas", "S", "35 a 38"], ["Calcetas", "M", "39 a 42"], ["Calcetas", "L", "43 a 46"],
    ["Guantes", "S", "17 a 19 cm"], ["Guantes", "M", "19 a 21 cm"], ["Guantes", "L", "21 a 23 cm"], ["Guantes", "XL", "23 a 25 cm"],
    ["Cinturón", "S-M", "65 a 85 cm"], ["Cinturón", "L-XL", "85 a 110 cm"]
  ];

  const kit = [{ id: "p02", color: "Rosa" }, { id: "p07", color: "Negro", talla: "M" }, { id: "p13", color: "Blanco", talla: "M" }, { id: "p01", color: "Negro", talla: "S-M" }, { id: "p03", color: "Blanco" }, { id: "p06", color: "Media" }];

  const ajustes = {
    tienda: "CUMBRE",
    whatsapp: "50200000000",
    instagram: "cumbre.gt",
    banco: { banco: "Banco Industrial", tipo: "Monetaria", numero: "000-000000-0", nombre: "CUMBRE, S.A." },
    envioGratis: 400,
    kitPct: 10,
    kitMin: 3,
    apartadoHoras: 48,
    metaMes: 15000,
    contra: { activo: true, zonas: ["capital", "depto"], recargo: 10 },
    zonas: [
      { id: "capital", nombre: "Ciudad de Guatemala", precio: 25, dias: "1 día hábil" },
      { id: "depto", nombre: "Resto del departamento de Guatemala", precio: 30, dias: "1 a 2 días hábiles" },
      { id: "pais", nombre: "Resto del país", precio: 40, dias: "2 a 4 días hábiles" },
      { id: "tienda", nombre: "Recoger en tienda", precio: 0, dias: "El mismo día" }
    ]
  };

  const cupones = [
    { codigo: "CUMBRE10", tipo: "pct", valor: 10, minimo: 200, vence: "2027-03-31", usosMax: 200, usos: 18, activo: true },
    { codigo: "BIENVENIDO", tipo: "monto", valor: 25, minimo: 150, vence: "2027-12-31", usosMax: 0, usos: 41, activo: true },
    { codigo: "CIMA2026", tipo: "pct", valor: 15, minimo: 300, vence: "2026-10-31", usosMax: 100, usos: 100, activo: false }
  ];

  const estados = [
    { id: "recibido", n: "Esperando pago", corto: "Esperando pago" },
    { id: "revision", n: "Pago en revisión", corto: "En revisión" },
    { id: "pagado", n: "Pago aprobado", corto: "Pagado" },
    { id: "preparando", n: "Preparando tu pedido", corto: "Preparando" },
    { id: "enviado", n: "En camino", corto: "Enviado" },
    { id: "entregado", n: "Entregado", corto: "Entregado" },
    { id: "cancelado", n: "Cancelado", corto: "Cancelado" },
    { id: "vencido", n: "Apartado vencido", corto: "Vencido" }
  ];

  return { colores: C, categorias, productos, tallasGuia, kit, ajustes, cupones, estados };
})();
