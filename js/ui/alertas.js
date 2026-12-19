(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});
  const temporizadores = new WeakMap();

  function limpiarAlerta(contenedor) {
    if (!contenedor) return;
    const timerAnterior = temporizadores.get(contenedor);
    if (timerAnterior) {
      global.clearTimeout(timerAnterior);
      temporizadores.delete(contenedor);
    }
    if (RVC.dom) {
      RVC.dom.limpiarContenedor(contenedor);
    } else {
      contenedor.textContent = '';
    }
  }

  function mostrarAlerta(contenedor, opciones) {
    if (!contenedor) return;
    const opts = opciones || {};
    const tipo = opts.tipo || 'info';
    const titulo = opts.titulo || '';
    const mensaje = opts.mensaje || '';
    const detalles = Array.isArray(opts.detalles) ? opts.detalles : [];
    const autoCerrarMs =
      opts.autoCerrarMs !== undefined
        ? opts.autoCerrarMs
        : tipo === 'success' && RVC.config
          ? RVC.config.ALERTA_AUTO_CIERRE_MS
          : 0;

    limpiarAlerta(contenedor);

    const crear = RVC.dom
      ? RVC.dom.crearElemento
      : function (tag, o) {
          const el = document.createElement(tag);
          if (o && o.className) el.className = o.className;
          if (o && o.text) el.textContent = o.text;
          return el;
        };

    const alerta = crear('div', {
      className: 'alert alert-' + tipo + ' alert-dismissible fade show rvc-alert mb-0',
      attrs: { role: 'alert' }
    });

    if (titulo) {
      const strong = crear('strong', { className: 'd-block mb-1', text: titulo });
      alerta.appendChild(strong);
    }

    if (mensaje) {
      const p = crear('p', { className: detalles.length ? 'mb-1' : 'mb-0', text: mensaje });
      alerta.appendChild(p);
    }

    if (detalles.length > 0) {
      const lista = crear('ul', { className: 'mb-0 ps-3 small' });
      detalles.forEach(function (item) {
        lista.appendChild(crear('li', { text: item }));
      });
      alerta.appendChild(lista);
    }

    const btnCerrar = crear('button', {
      className: 'btn-close',
      attrs: {
        type: 'button',
        'aria-label': 'Cerrar aviso'
      }
    });
    btnCerrar.addEventListener('click', function () {
      limpiarAlerta(contenedor);
    });
    alerta.appendChild(btnCerrar);

    contenedor.appendChild(alerta);

    if (autoCerrarMs > 0) {
      const idTimer = global.setTimeout(function () {
        limpiarAlerta(contenedor);
      }, autoCerrarMs);
      temporizadores.set(contenedor, idTimer);
    }
  }

  RVC.alertas = Object.freeze({
    mostrarAlerta: mostrarAlerta,
    limpiarAlerta: limpiarAlerta
  });
})(window);
