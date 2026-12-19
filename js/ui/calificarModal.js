(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const ETIQUETAS_ESTRELLAS = Object.freeze({
    1: '1 estrella · Por mejorar',
    2: '2 estrellas · Regular',
    3: '3 estrellas · Bueno',
    4: '4 estrellas · Muy bueno',
    5: '5 estrellas · Excelente'
  });

  let sitioActual = null;
  let estrellasSeleccionadas = 0;

  function obtenerUI() {
    return {
      modal: document.getElementById('modalCalificarSitio'),
      nombre: document.getElementById('modalCalificarNombre'),
      subtitulo: document.getElementById('modalCalificarSubtitulo'),
      estrellasBox: document.getElementById('modalCalificarEstrellas'),
      etiqueta: document.getElementById('modalCalificarEtiqueta'),
      comentario: document.getElementById('inputComentarioCalificacion'),
      error: document.getElementById('modalCalificarError'),
      btnGuardar: document.getElementById('btnGuardarCalificacion')
    };
  }

  function pintarEstrellas(ui, cantidad) {
    if (!ui.estrellasBox) return;
    ui.estrellasBox.querySelectorAll('button[data-star]').forEach(function (btn) {
      const val = Number(btn.dataset.star);
      const activa = val <= cantidad;
      btn.classList.toggle('is-active', activa);
      btn.setAttribute('aria-checked', val === cantidad ? 'true' : 'false');
    });
    if (ui.etiqueta) {
      ui.etiqueta.textContent =
        ETIQUETAS_ESTRELLAS[cantidad] || 'Toca una estrella para calificar';
    }
  }

  function mostrarError(ui, texto) {
    if (!ui.error) return;
    ui.error.textContent = texto || '';
    ui.error.classList.toggle('d-none', !texto);
  }

  function abrirModal(lugar) {
    if (!lugar || !lugar.id) return;
    const ui = obtenerUI();
    if (!ui.modal) return;

    sitioActual = lugar;
    const votoPrevio =
      RVC.calificaciones && typeof RVC.calificaciones.obtenerMiVoto === 'function'
        ? RVC.calificaciones.obtenerMiVoto(lugar.id)
        : null;

    estrellasSeleccionadas = votoPrevio ? votoPrevio.estrellas : 0;

    if (ui.nombre) ui.nombre.textContent = lugar.nombre || 'Sitio local';
    if (ui.subtitulo) {
      const mun = lugar.municipioNombre || lugar.municipio || '';
      ui.subtitulo.textContent =
        (lugar.categoria || 'Comercio local') + (mun ? ' · ' + mun : '');
    }
    if (ui.comentario) {
      ui.comentario.value = votoPrevio ? votoPrevio.comentario : '';
    }
    if (ui.btnGuardar) {
      ui.btnGuardar.textContent = votoPrevio ? 'Actualizar calificación' : 'Guardar calificación';
    }

    mostrarError(ui, '');
    pintarEstrellas(ui, estrellasSeleccionadas);

    if (global.bootstrap && global.bootstrap.Modal) {
      global.bootstrap.Modal.getOrCreateInstance(ui.modal).show();
    }
  }

  function guardarDesdeModal() {
    const ui = obtenerUI();
    if (!sitioActual || !RVC.calificaciones) return;

    if (estrellasSeleccionadas < 1 || estrellasSeleccionadas > 5) {
      mostrarError(ui, 'Elige de 1 a 5 estrellas antes de guardar.');
      return;
    }

    const res = RVC.calificaciones.guardarCalificacion(
      sitioActual.id,
      estrellasSeleccionadas,
      ui.comentario ? ui.comentario.value : ''
    );

    if (!res.ok) {
      mostrarError(ui, res.error || 'No se pudo guardar la calificación.');
      return;
    }

    if (ui.modal && global.bootstrap && global.bootstrap.Modal) {
      const inst = global.bootstrap.Modal.getInstance(ui.modal);
      if (inst) inst.hide();
    }
    sitioActual = null;
  }

  function init() {
    const ui = obtenerUI();
    if (!ui.modal) return;

    if (ui.estrellasBox) {
      ui.estrellasBox.addEventListener('click', function (event) {
        const btn = event.target.closest('button[data-star]');
        if (!btn) return;
        estrellasSeleccionadas = Number(btn.dataset.star) || 0;
        mostrarError(ui, '');
        pintarEstrellas(ui, estrellasSeleccionadas);
      });
    }

    if (ui.btnGuardar) {
      ui.btnGuardar.addEventListener('click', guardarDesdeModal);
    }
  }

  RVC.calificarModal = Object.freeze({
    init: init,
    abrir: abrirModal
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
