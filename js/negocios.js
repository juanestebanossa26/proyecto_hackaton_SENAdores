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
  let alertaEl = null;
  let alertaTimer = null;

  function mostrarMensaje(tipo, texto) {
    const contenedor = $("alertaNegocio");
    const lista = $("listaNegocios");
    const usaContenedor = Boolean(contenedor);

    if (!usaContenedor && (!lista || !lista.parentNode)) {
      console.warn("Contenedor no encontrado en el DOM: #alertaNegocio ni #listaNegocios");
      return;
    }

    clearTimeout(alertaTimer);

    const enDestino =
      alertaEl &&
      alertaEl.isConnected &&
      (usaContenedor
        ? alertaEl.parentNode === contenedor && contenedor.childNodes.length === 1
        : alertaEl.parentNode === lista.parentNode && alertaEl.nextElementSibling === lista);

    if (!enDestino) {
      if (alertaEl && alertaEl.parentNode) {
        alertaEl.parentNode.removeChild(alertaEl);
      }
      alertaEl = document.createElement("div");
      alertaEl.setAttribute("role", "alert");
      if (usaContenedor) {
        contenedor.textContent = "";
        contenedor.appendChild(alertaEl);
      } else {
        lista.parentNode.insertBefore(alertaEl, lista);
      }
    }

    const claseTipo = tipo === "exito" ? "alert-success" : "alert-danger";
    alertaEl.className = "alert mb-3 " + claseTipo;
    alertaEl.textContent = texto;

    const elActual = alertaEl;
    alertaTimer = setTimeout(function () {
      alertaTimer = null;
      if (alertaEl === elActual && elActual.isConnected) {
        elActual.classList.add("d-none");
      }
    }, 4000);
  }

  function renderLista() {
    const lista = $("listaNegocios");
    if (!lista) {
      console.warn("Contenedor no encontrado en el DOM: #listaNegocios");
      return;
    }

    const usuarios = leerNegocios();
    const base = typeof lugaresBase !== "undefined" && Array.isArray(lugaresBase) ? lugaresBase : [];
    const partes = [];

    if (usuarios.length === 0) {
      partes.push(
        '<div class="alert alert-light border text-muted mb-3">Aún no has inscrito negocios. ¡Sé el primero!</div>'
      );
    }

    const renderTarjeta = (item, esBase) => {
      const nombreRaw = String(item && item.nombre != null ? item.nombre : "");
      const nombre = escapeHTML(nombreRaw);
      const categoria = escapeHTML(item && item.categoria != null ? item.categoria : "");
      const barrio = escapeHTML(item && item.barrio != null ? item.barrio : "");
      const precioNum = Number(item && item.precio != null ? item.precio : 0);
      const precio = escapeHTML((Number.isFinite(precioNum) ? precioNum : 0).toLocaleString("es-CO") + " COP");
      const duracion = escapeHTML(item && item.duracion != null ? item.duracion : "");
      const horario = escapeHTML(item && item.horario != null ? item.horario : "");
      const telefono = escapeHTML(item && item.telefono != null ? item.telefono : "");
      const textoWa = escapeHTML(encodeURIComponent("Hola, quiero preguntar por " + nombreRaw));
      const insignia = esBase
        ? '<span class="badge bg-secondary">Base</span>'
        : '<span class="badge bg-success">Agregado por ti</span>';
      const btnEliminar =
        !esBase && item && item.origen === "usuario"
          ? ` <button type="button" class="btn btn-outline-danger btn-sm btn-eliminar-negocio" data-id="${escapeHTML(item.id != null ? item.id : "")}">Eliminar</button>`
          : "";

      return (
        `<div class="card mb-3">` +
          `<div class="card-body">` +
            `<div class="d-flex justify-content-between align-items-start gap-2 mb-2">` +
              `<h5 class="card-title h6 mb-0">${nombre}</h5>` +
              insignia +
            `</div>` +
            `<p class="card-text small mb-1">${categoria} · ${barrio}</p>` +
            `<p class="card-text small mb-1">${precio} · ${duracion} min</p>` +
            `<p class="card-text small text-muted mb-2">${horario}</p>` +
            `<div class="d-flex flex-wrap gap-2">` +
              `<a class="btn btn-success btn-sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${telefono}?text=${textoWa}">Probar WhatsApp</a>` +
              btnEliminar +
            `</div>` +
          `</div>` +
        `</div>`
      );
    };

    usuarios.forEach((item) => partes.push(renderTarjeta(item, false)));
    base.forEach((item) => partes.push(renderTarjeta(item, true)));

    lista.innerHTML = partes.join("");
  }

  function eliminarNegocio(id) {
    const actuales = leerNegocios();
    const filtrados = actuales.filter((n) => !(n && n.origen === "usuario" && n.id === id));
    if (filtrados.length === actuales.length) return;
    guardarNegocios(filtrados);
    renderLista();
  }

  Object.assign(API, { mostrarMensaje, renderLista, eliminarNegocio });

  // ==== INIT ====
  const INPUT_IDS = [
    "negNombre",
    "negCategoria",
    "negBarrio",
    "negPrecio",
    "negDuracion",
    "negHorario",
    "negWhatsapp"
  ];

  function guardarDesdeFormulario() {
    const { ok, errores, datos } = validarFormulario();
    if (!ok) {
      mostrarMensaje("error", errores.join(" · "));
      return;
    }

    const norm = (s) => String(s == null ? "" : s).trim().replace(/\s+/g, " ").toLowerCase();
    const actuales = leerNegocios();
    const duplicado = actuales.some(
      (n) => n && norm(n.nombre) === norm(datos.nombre) && norm(n.barrio) === norm(datos.barrio)
    );
    if (duplicado) {
      mostrarMensaje("error", "Ese negocio ya está inscrito");
      return;
    }

    actuales.push(crearNegocio(datos));
    if (!guardarNegocios(actuales)) {
      mostrarMensaje("error", "No se pudo guardar en este navegador");
      return;
    }

    mostrarMensaje("exito", `¡${datos.nombre} fue inscrito y ya entra en las rutas de IA!`);
    INPUT_IDS.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.value = "";
      el.classList.remove("is-invalid");
    });
    renderLista();
    document.dispatchEvent(new CustomEvent("negocios:actualizados"));
  }

  function iniciar() {
    if (window.__negociosInit) return;
    window.__negociosInit = true;

    const btnGuardar = $("btnGuardarNegocio");
    if (btnGuardar) {
      btnGuardar.addEventListener("click", (event) => {
        event.preventDefault();
        guardarDesdeFormulario();
      });
    } else {
      console.warn("Botón no encontrado en el DOM: #btnGuardarNegocio");
    }

    const lista = $("listaNegocios");
    if (lista) {
      lista.addEventListener("click", (event) => {
        const btn = event.target && event.target.closest ? event.target.closest(".btn-eliminar-negocio") : null;
        if (!btn) return;
        eliminarNegocio(btn.getAttribute("data-id"));
      });
    }

    INPUT_IDS.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => {
        el.classList.remove("is-invalid");
      });
    });

    renderLista();
  }

  Object.assign(API, { guardarDesdeFormulario, iniciar });

  window.NegociosCartago = API;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
