"use strict";
window.CMB_DATOS = (() => {
  const F = id => "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=900&h=900&q=80";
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
    oliva: { n: "Oliva", hex: "#5c6440" },
    verde: { n: "Verde", hex: "#5d7f68" },
    azul: { n: "Azul", hex: "#3c6fd1" },
    arena: { n: "Arena", hex: "#d8c7a8" },
    naranja: { n: "Naranja", hex: "#e8742a" },
    coral: { n: "Coral", hex: "#d8574e" }
  };

  const categorias = [
    { id: "running", nombre: "Running", frase: "Kilómetros sin distracciones", foto: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1100&h=1300&q=80" },
    { id: "gym", nombre: "Gym", frase: "Fuerza que se nota", foto: "https://images.unsplash.com/photo-1693214674451-2111f7690877?auto=format&fit=crop&w=900&h=700&q=80" },
    { id: "calcetas", nombre: "Calcetas", frase: "Donde empieza cada paso", foto: "https://images.unsplash.com/photo-1631024724206-6ccc65ab31bd?auto=format&fit=crop&w=900&h=700&q=80" },
    { id: "accesorios", nombre: "Accesorios", frase: "Lo que falta en tu maleta", foto: "https://images.unsplash.com/photo-1638183130424-873c491cca1b?auto=format&fit=crop&w=900&h=700&q=80" }
  ];

  const productos = [
    { id: "p01", nombre: "Cinturón Pulse", cat: "running", marca: "CUMBRE", precio: 110, foto: F("1562728549-cc469ddf0965"), colores: [C.azul, C.negro, C.rosa], tallas: ["S-M", "L-XL"], desc: "Bolsa a la cintura que no rebota. Cabe un teléfono de 6.7 pulgadas, llaves y un gel.", nuevo: true, vendidos: 64 },
    { id: "p02", nombre: "Botella Summit 750 ml", cat: "accesorios", marca: "CUMBRE", precio: 175, foto: F("1602143407151-7111542de6e8"), colores: [C.verde, C.negro, C.rosa], tallas: ["Única"], desc: "Acero de doble pared: 24 horas fría y 12 caliente. Tapa de rosca que no gotea en la maleta.", vendidos: 91 },
    { id: "p03", nombre: "Lentes Vector", cat: "accesorios", marca: "Multimarca", precio: 180, antes: 220, foto: F("1708799366365-a24608103bed"), colores: [C.negro, C.blanco], tallas: ["Única"], desc: "Lente envolvente con protección UV400. 27 gramos: te olvidas de que los llevas.", vendidos: 38 },
    { id: "p04", nombre: "Gorra Trail Air", cat: "running", marca: "CUMBRE", precio: 120, foto: F("1521369909029-2afed882baee"), colores: [C.gris, C.noche, C.rosa], tallas: ["Ajustable"], desc: "Algodón lavado que seca rápido. Visera curva y correa para ajustarla a tu medida.", vendidos: 27 },
    { id: "p05", nombre: "Colchoneta Flex", cat: "gym", marca: "Multimarca", precio: 210, foto: F("1763004871583-4183d64096b1"), colores: [C.coral, C.oliva, C.noche], tallas: ["Única"], desc: "6 mm de grosor y superficie que no resbala. Se enrolla y viene con correa para cargarla.", vendidos: 55 },
    { id: "p06", nombre: "Banda Loop", cat: "gym", marca: "CUMBRE", precio: 85, foto: F("1552226351-1ac7863af926"), colores: [{ n: "Media", hex: "#d9473f" }, { n: "Ligera", hex: "#a6cdf5" }, { n: "Fuerte", hex: "#1b2340" }], tallas: ["Única"], desc: "Banda de tela para glúteos, movilidad y calentamiento. El color indica la resistencia.", vendidos: 120 },
    { id: "p07", nombre: "Guantes Grip Pro", cat: "gym", marca: "CUMBRE", precio: 125, foto: F("1557127972-1c446ea89ea5"), colores: [C.negro, C.gris], tallas: ["S", "M", "L", "XL"], desc: "Palma acolchada y muñequera de velcro. Agarre firme sin callos.", nuevo: true, vendidos: 73 },
    { id: "p08", nombre: "Mancuerna hexagonal", cat: "gym", marca: "Multimarca", precio: 120, foto: F("1638536532686-d610adfc8e5c"), colores: [C.negro], tallas: ["5 lb", "10 lb", "15 lb", "20 lb"], precioTalla: { "10 lb": 165, "15 lb": 210, "20 lb": 255 }, desc: "Cabeza hexagonal que no rueda y mango moleteado. Precio por unidad.", vendidos: 44 },
    { id: "p09", nombre: "Pesa rusa", cat: "gym", marca: "CUMBRE", precio: 245, foto: F("1710814824560-943273e8577e"), colores: [C.naranja, C.negro], tallas: ["8 kg", "12 kg", "16 kg"], precioTalla: { "12 kg": 325, "16 kg": 410 }, desc: "Hierro fundido con base plana y asa amplia para swings a dos manos.", vendidos: 31 },
    { id: "p10", nombre: "Cuerda Speed", cat: "gym", marca: "CUMBRE", precio: 95, foto: F("1516876345887-6dd74f80787a"), colores: [C.naranja, C.negro], tallas: ["Única"], desc: "Cable recubierto y mangos ligeros. Se ajusta a tu altura en un minuto.", vendidos: 48 },
    { id: "p11", nombre: "Rodillo Recovery", cat: "gym", marca: "Multimarca", precio: 160, antes: 190, foto: F("1591741535585-9c4f52b3f13f"), colores: [C.gris, C.negro, C.lila], tallas: ["Única"], desc: "Espuma firme con relieve para soltar piernas y espalda después de entrenar.", vendidos: 36 },
    { id: "p12", nombre: "Shaker 600 ml", cat: "accesorios", marca: "CUMBRE", precio: 60, foto: F("1642539088032-41a1fb000bc5"), colores: [C.rosa, C.negro, C.tiza], tallas: ["Única"], desc: "Mezcla sin grumos. Tapa de rosca que no se abre en la maleta.", vendidos: 82 },
    { id: "p13", nombre: "Calcetas WRELS Performance", cat: "calcetas", marca: "WRELS", precio: 95, foto: F("1639753249870-ca3b0c380fd3"), colores: [C.negro, C.blanco, C.marino], tallas: ["S", "M", "L"], desc: "Compresión ligera en el arco y talón reforzado. Para entrenamiento y running de distancia.", vendidos: 140 },
    { id: "p14", nombre: "Calcetas Comfort (3 pares)", cat: "calcetas", marca: "Multimarca", precio: 165, foto: F("1597843797221-e34b4a320b97"), colores: [C.arena, C.blanco, C.gris], tallas: ["S", "M", "L"], desc: "Media caña con malla respirable en el empeine. Tres pares del mismo color.", nuevo: true, vendidos: 77 },
    { id: "p15", nombre: "Calcetas Training", cat: "calcetas", marca: "Multimarca", precio: 70, foto: F("1765140916290-ba96c6edf83a"), colores: [C.blanco, C.negro, C.gris], tallas: ["S", "M", "L"], desc: "Algodón peinado con planta acolchada. Para el gimnasio y el día a día.", vendidos: 66 },
    { id: "p16", nombre: "Toalla Dry", cat: "accesorios", marca: "CUMBRE", precio: 90, foto: F("1662386392771-07d5109da175"), colores: [C.blanco, C.gris, C.rosa], tallas: ["Única"], desc: "Algodón suave que seca rápido. Tamaño de gimnasio, cabe en cualquier maleta.", vendidos: 40 }
  ];

  const tallasGuia = [
    ["Calcetas", "S", "35 a 38"], ["Calcetas", "M", "39 a 42"], ["Calcetas", "L", "43 a 46"],
    ["Guantes", "S", "17 a 19 cm"], ["Guantes", "M", "19 a 21 cm"], ["Guantes", "L", "21 a 23 cm"], ["Guantes", "XL", "23 a 25 cm"],
    ["Cinturón", "S-M", "65 a 85 cm"], ["Cinturón", "L-XL", "85 a 110 cm"]
  ];

  const kit = [{ id: "p02", color: "Verde" }, { id: "p07", color: "Negro", talla: "M" }, { id: "p13", color: "Negro", talla: "M" }, { id: "p01", color: "Azul", talla: "S-M" }, { id: "p03", color: "Negro" }, { id: "p06", color: "Media" }];

  const ajustes = {
    tienda: "CUMBRE",
    whatsapp: "50200000000",
    instagram: "cumbre.gt",
    banco: { banco: "Banco Industrial", tipo: "Monetaria", numero: "000-000000-0", nombre: "CUMBRE, S.A." },
    envioGratis: 400,
    kitPct: 10,
    kitMin: 3,
    apartadoHoras: 48,
    oferta: { activo: true, texto: "Kit −10 % y envío gratis desde Q 400", hasta: (f => new Date(f - f.getTimezoneOffset() * 6e4).toISOString().slice(0, 16))(new Date(Date.now() + (2 * 24 + 6) * 36e5)) },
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

  const portada = "https://images.unsplash.com/photo-1538805060514-97d9cc17730c";

  return { portada, colores: C, categorias, productos, tallasGuia, kit, ajustes, cupones, estados };
})();
