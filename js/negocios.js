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
  // ==== UI ====
  // ==== INIT ====
  window.NegociosCartago = API;
})();
