(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function crearPanelProgreso(totalParadas, totalCompletadas) {
    const dom = RVC.dom;
    const porcentaje =
      totalParadas > 0 ? Math.round((totalCompletadas / totalParadas) * 100) : 0;

    const panel = dom.crearElemento('div', {
      className: 'rvc-checklist-panel mb-3',
      attrs: { id: 'progresoChecklist' }
    });

    const filaSuperior = dom.crearElemento('div', {
      className: 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2'
    });

    const titulo = dom.crearElemento('span', {
      className: 'fw-bold rvc-checklist-titulo',
      text: 'Checklist de tu recorrido'
    });

    const contador = dom.crearElemento('span', {
      className: 'rvc-checklist-badge',
      text:
        totalCompletadas +
        ' de ' +
        totalParadas +
        ' paradas completadas (' +
        porcentaje +
        '%)',
      attrs: { id: 'textoProgresoChecklist' }
    });

    filaSuperior.appendChild(titulo);
    filaSuperior.appendChild(contador);
    panel.appendChild(filaSuperior);

    const barraWrap = dom.crearElemento('div', {
      className: 'progress rvc-progress',
      attrs: {
        role: 'progressbar',
        'aria-label': 'Progreso de paradas completadas',
        'aria-valuenow': String(porcentaje),
        'aria-valuemin': '0',
        'aria-valuemax': '100'
      }
    });

    const barra = dom.crearElemento('div', {
      className: 'progress-bar rvc-progress-bar',
      attrs: { id: 'barraProgresoChecklist' }
    });
    barra.style.width = porcentaje + '%';

    barraWrap.appendChild(barra);
    panel.appendChild(barraWrap);

    const estadoMensaje = dom.crearElemento('p', {
      className: 'small mb-0 mt-2 rvc-checklist-nota',
      attrs: { id: 'notaProgresoChecklist' },
      text:
        porcentaje === 100
          ? '¡Felicidades! Completaste todas las paradas de esta ruta local.'
          : 'Marca cada parada a medida que la visites; tu progreso se guarda automáticamente.'
    });
    panel.appendChild(estadoMensaje);

    return panel;
  }

  function actualizarBarraUI(contenedor, totalParadas, completadas) {
    if (!contenedor) return;
    const totalHechas = completadas.length;
    const porcentaje =
      totalParadas > 0 ? Math.round((totalHechas / totalParadas) * 100) : 0;

    const texto = contenedor.querySelector('#textoProgresoChecklist');
    const barra = contenedor.querySelector('#barraProgresoChecklist');
    const barraWrap = contenedor.querySelector('.rvc-progress');
    const nota = contenedor.querySelector('#notaProgresoChecklist');

    if (texto) {
      texto.textContent =
        totalHechas +
        ' de ' +
        totalParadas +
        ' paradas completadas (' +
        porcentaje +
        '%)';
    }
    if (barra) {
      barra.style.width = porcentaje + '%';
    }
    if (barraWrap) {
      barraWrap.setAttribute('aria-valuenow', String(porcentaje));
    }
    if (nota) {
      nota.textContent =
        porcentaje === 100
          ? '¡Felicidades! Completaste todas las paradas de esta ruta local.'
          : 'Marca cada parada a medida que la visites; tu progreso se guarda automáticamente.';
    }
  }

  function crearControlCheckParada(parada, marcada) {
    const dom = RVC.dom;
    const wrap = dom.crearElemento('label', {
      className: 'rvc-parada-check'
    });

    const input = dom.crearElemento('input', {
      className: 'form-check-input',
      attrs: {
        type: 'checkbox',
        'aria-label': 'Marcar ' + parada.nombre + ' como visitada'
      },
      dataset: {
        paradaId: parada.id
      }
    });
    input.checked = Boolean(marcada);

    const texto = dom.crearElemento('span', {
      text: marcada ? 'Visitado' : 'Marcar como visitado'
    });

    wrap.appendChild(input);
    wrap.appendChild(texto);
    return wrap;
  }

  function conectarEventosChecklist(contenedor, ruta, onCambio) {
    if (!contenedor || !ruta || !RVC.rutasStorage) return;

    contenedor.onchange = function (event) {
      const checkbox = event.target;
      if (
        !checkbox ||
        checkbox.tagName !== 'INPUT' ||
        checkbox.type !== 'checkbox' ||
        !checkbox.dataset.paradaId
      ) {
        return;
      }

      const paradaId = checkbox.dataset.paradaId;
      const completadas = RVC.rutasStorage.alternarParadaCompletada(ruta.id, paradaId);
      const estaMarcada = completadas.indexOf(paradaId) !== -1;

      const card = checkbox.closest('.parada-card');
      if (card) {
        card.classList.toggle('parada-completada', estaMarcada);
      }

      const etiqueta = checkbox.parentNode && checkbox.parentNode.querySelector('span');
      if (etiqueta) {
        etiqueta.textContent = estaMarcada ? 'Visitado' : 'Marcar como visitado';
      }

      actualizarBarraUI(contenedor, ruta.paradas.length, completadas);

      if (typeof onCambio === 'function') {
        onCambio(completadas);
      }

      global.dispatchEvent(
        new CustomEvent('rvc:progreso-actualizado', {
          detail: {
            rutaId: ruta.id,
            completadas: completadas,
            total: ruta.paradas.length
          }
        })
      );
    };
  }

  RVC.checklist = Object.freeze({
    crearPanelProgreso: crearPanelProgreso,
    crearControlCheckParada: crearControlCheckParada,
    conectarEventosChecklist: conectarEventosChecklist,
    actualizarBarraUI: actualizarBarraUI
  });
})(window);
