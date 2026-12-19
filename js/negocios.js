(function () {
  "use strict";

  // ==== CONSTANTES ====
  const STORAGE_KEY = "negociosCartago";
  const CENTRO = { lat: 4.7464, lng: -75.9117 };
  const RADIO = 0.008;
  const CATEGORIAS = ["Bordados y Artesanía", "Café y Gastronomía", "Historia y Cultura"];
  const API = {};

  // ==== UTILIDADES ====
  function leerNegocios() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return [];
      const datos = JSON.parse(raw);
      if (!Array.isArray(datos)) {
        try { localStorage.setItem(STORAGE_KEY, "[]"); } catch (_) {}
        return [];
      }
      return datos;
    } catch (_) {
      try { localStorage.setItem(STORAGE_KEY, "[]"); } catch (_) {}
      return [];
    }
  }

  function guardarNegocios(arr) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
      return true;
    } catch (_) {
      return false;
    }
  }

  function escapeHTML(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizarCategoria(valor) {
    if (typeof valor !== "string") return null;
    const limpiar = (s) =>
      s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
    const buscado = limpiar(valor);
    return CATEGORIAS.find((cat) => limpiar(cat) === buscado) || null;
  }

  function normalizarTelefono(valor) {
    if (valor === null || valor === undefined) return null;
    const limpio = String(valor).replace(/[\s\-()+]/g, "");
    if (/^3\d{9}$/.test(limpio)) return "57" + limpio;
    if (/^573\d{9}$/.test(limpio)) return limpio;
    return null;
  }

  function coordenadasAleatorias() {
    return {
      lat: Number((CENTRO.lat + (Math.random() * 2 - 1) * RADIO).toFixed(6)),
      lng: Number((CENTRO.lng + (Math.random() * 2 - 1) * RADIO).toFixed(6))
    };
  }

  Object.assign(API, { leerNegocios, guardarNegocios, escapeHTML, normalizarCategoria, normalizarTelefono, coordenadasAleatorias });

  // ==== VALIDACION Y CREACION ====
  const $ = (id) => document.getElementById(id);

  function validarFormulario() {
    const errores = [];

    const leerCampo = (id) => {
      const el = $(id);
      if (!el) {
        console.warn(`Campo no encontrado en el DOM: #${id}`);
        return { el: null, valor: null };
      }
      return { el, valor: String(el.value ?? "").trim() };
    };

    const marcar = (el, valido, mensaje) => {
      if (el) el.classList.toggle("is-invalid", !valido);
      if (!valido) errores.push(mensaje);
    };

    const cNombre = leerCampo("negNombre");
    const nombreValido = cNombre.el !== null && cNombre.valor.length >= 3 && cNombre.valor.length <= 60;
    marcar(cNombre.el, nombreValido, "El nombre debe tener entre 3 y 60 caracteres");

    const cCategoria = leerCampo("negCategoria");
    const categoria = cCategoria.el !== null ? normalizarCategoria(cCategoria.valor) : null;
    marcar(cCategoria.el, categoria !== null, `La categoría debe ser una de: ${CATEGORIAS.join(", ")}`);

    const cBarrio = leerCampo("negBarrio");
    const barrioValido = cBarrio.el !== null && cBarrio.valor.length >= 2 && cBarrio.valor.length <= 40;
    marcar(cBarrio.el, barrioValido, "El barrio debe tener entre 2 y 40 caracteres");

    const cPrecio = leerCampo("negPrecio");
    const precio = cPrecio.el !== null && cPrecio.valor !== "" ? Number(cPrecio.valor) : NaN;
    const precioValido = Number.isFinite(precio) && Number.isInteger(precio) && precio >= 0 && precio <= 1000000;
    marcar(cPrecio.el, precioValido, "El precio debe ser un número entero entre 0 y 1000000");

    const cDuracion = leerCampo("negDuracion");
    const duracion = cDuracion.el !== null && cDuracion.valor !== "" ? Number(cDuracion.valor) : NaN;
    const duracionValida = Number.isFinite(duracion) && Number.isInteger(duracion) && duracion >= 15 && duracion <= 480;
    marcar(cDuracion.el, duracionValida, "La duración debe ser un número entero entre 15 y 480 minutos");

    const cHorario = leerCampo("negHorario");
    const horarioValido = cHorario.el !== null && cHorario.valor.length >= 1 && cHorario.valor.length <= 60;
    marcar(cHorario.el, horarioValido, "El horario es obligatorio y debe tener máximo 60 caracteres");

    const cWhatsapp = leerCampo("negWhatsapp");
    const telefono = cWhatsapp.el !== null ? normalizarTelefono(cWhatsapp.valor) : null;
    marcar(cWhatsapp.el, telefono !== null, "El teléfono debe ser un número colombiano válido de 10 dígitos (o con prefijo 57)");

    const ok = errores.length === 0;
    return {
      ok,
      errores,
      datos: ok
        ? {
            nombre: cNombre.valor,
            categoria,
            barrio: cBarrio.valor,
            precio,
            duracion,
            horario: cHorario.valor,
            telefono
          }
        : null
    };
  }

  function crearNegocio(datos) {
    const { lat, lng } = coordenadasAleatorias();
    return {
      id: "neg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      nombre: datos.nombre,
      categoria: datos.categoria,
      barrio: datos.barrio,
      precio: datos.precio,
      duracion: datos.duracion,
      horario: datos.horario,
      telefono: datos.telefono,
      descripcion: `Negocio local de ${datos.categoria} en ${datos.barrio}, Cartago. Apoya la economía del barrio.`,
      lat,
      lng,
      origen: "usuario"
    };
  }

  Object.assign(API, { validarFormulario, crearNegocio });

  // ==== UI ====
  // ==== INIT ====
  window.NegociosCartago = API;
})();
