(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function crearElemento(tag, opciones) {
    const el = document.createElement(tag);
    const opts = opciones || {};

    if (opts.className) {
      el.className = opts.className;
    }
    if (opts.text !== undefined && opts.text !== null) {
      el.textContent = String(opts.text);
    }
    if (opts.attrs && typeof opts.attrs === 'object') {
      Object.keys(opts.attrs).forEach(function (clave) {
        const valor = opts.attrs[clave];
        if (valor !== undefined && valor !== null) {
          el.setAttribute(clave, String(valor));
        }
      });
    }
    if (opts.dataset && typeof opts.dataset === 'object') {
      Object.keys(opts.dataset).forEach(function (clave) {
        if (opts.dataset[clave] !== undefined && opts.dataset[clave] !== null) {
          el.dataset[clave] = String(opts.dataset[clave]);
        }
      });
    }

    return el;
  }

  function limpiarContenedor(elemento) {
    if (!elemento) return;
    while (elemento.firstChild) {
      elemento.removeChild(elemento.firstChild);
    }
  }

  function formatearCOP(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num < 0) {
      return 'Precio por consultar';
    }
    if (num === 0) {
      return 'Entrada libre';
    }
    return '$' + Math.round(num).toLocaleString('es-CO') + ' COP';
  }

  function formatearDuracion(minutos) {
    const mins = Number(minutos);
    if (!Number.isFinite(mins) || mins <= 0) {
      return 'Duración flexible';
    }
    if (mins < 60) {
      return Math.round(mins) + ' min';
    }
    const horas = Math.floor(mins / 60);
    const resto = Math.round(mins % 60);
    return resto === 0 ? horas + ' h' : horas + ' h ' + resto + ' min';
  }

  function normalizarWhatsapp(valor) {
    const digitos = String(valor || '').replace(/\D/g, '');
    if (!digitos) return '';
    // Si ingresan un celular colombiano de 10 dígitos (ej. 3001234567), antepone indicativo 57
    if (digitos.length === 10 && digitos.charAt(0) === '3') {
      return '57' + digitos;
    }
    return digitos;
  }

  function construirUrlWhatsapp(telefono, nombreNegocio) {
    const digitos = normalizarWhatsapp(telefono);
    if (digitos.length < 7 || digitos.length > 15) {
      return null;
    }
    const nombreSeguro = String(nombreNegocio || 'tu negocio').trim();
    const mensaje =
      'Hola ' +
      nombreSeguro +
      ', te escribo desde Ruta Viva Cartago para confirmar información de visita.';
    return 'https://wa.me/' + digitos + '?text=' + encodeURIComponent(mensaje);
  }

  RVC.dom = Object.freeze({
    crearElemento: crearElemento,
    limpiarContenedor: limpiarContenedor,
    formatearCOP: formatearCOP,
    formatearDuracion: formatearDuracion,
    normalizarWhatsapp: normalizarWhatsapp,
    construirUrlWhatsapp: construirUrlWhatsapp
  });
})(window);
