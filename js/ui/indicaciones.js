(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function mostrarCargando(contenedor) {
    if (!contenedor || !RVC.dom) return;
    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const box = dom.crearElemento('div', {
      className: 'rvc-indicaciones-box rvc-indicaciones-cargando mt-2'
    });
    box.appendChild(
      dom.crearElemento('span', {
        className: 'spinner-border spinner-border-sm rvc-spinner me-2',
        attrs: { role: 'status', 'aria-hidden': 'true' }
      })
    );
    box.appendChild(
      dom.crearElemento('span', {
        className: 'small fw-semibold',
        text: 'Calculando indicaciones calle por calle…'
      })
    );
    contenedor.appendChild(box);
  }

  function renderizarIndicaciones(contenedor, datos, opciones) {
    if (!contenedor || !RVC.dom || !RVC.navegacion) return;
    const dom = RVC.dom;
    const nav = RVC.navegacion;
    const opts = opciones || {};

    dom.limpiarContenedor(contenedor);

    if (!datos || !Array.isArray(datos.tramos) || !datos.tramos.length) {
      return;
    }

    const box = dom.crearElemento('div', { className: 'rvc-indicaciones-box mt-2' });

    // Encabezado resumen de navegación
    const header = dom.crearElemento('div', { className: 'rvc-indicaciones-header' });
    const info = dom.crearElemento('div');
    const modoTexto = datos.modo === 'driving' ? 'en vehículo' : 'a pie';

    info.appendChild(
      dom.crearElemento('h4', {
        className: 'h6 fw-bold mb-1 rvc-indicaciones-titulo',
        text: 'Indicaciones paso a paso (' + modoTexto + ')'
      })
    );

    const sub = dom.crearElemento('div', { className: 'rvc-indicaciones-meta' });
    sub.appendChild(
      dom.crearElemento('span', {
        className: 'rvc-indicacion-chip',
        text: 'Distancia: ' + nav.formatearDistancia(datos.distanciaTotalMetros)
      })
    );
    sub.appendChild(
      dom.crearElemento('span', {
        className: 'rvc-indicacion-chip',
        text: 'Traslado: ' + nav.formatearTiempoSegundos(datos.duracionTotalSeg)
      })
    );
    sub.appendChild(
      dom.crearElemento('span', {
        className: 'rvc-indicacion-chip rvc-indicacion-chip-suave',
        text: datos.fuente === 'osrm' ? 'Ruta por calles reales' : 'Guía directa estimada'
      })
    );
    info.appendChild(sub);
    header.appendChild(info);

    const urlGmaps = nav.construirUrlGoogleMapsRutaCompleta(
      opts.origenUsuario,
      opts.paradas,
      datos.modo
    );
    if (urlGmaps) {
      header.appendChild(
        dom.crearElemento('a', {
          className: 'btn btn-sm rvc-btn-verde',
          text: 'Abrir GPS en Google Maps',
          attrs: {
            href: urlGmaps,
            target: '_blank',
            rel: 'noopener noreferrer'
          }
        })
      );
    }

    box.appendChild(header);

    if (!opts.origenUsuario) {
      box.appendChild(
        dom.crearElemento('p', {
          className: 'small text-muted mb-2 mt-2',
          text: 'Tip: pulsa «Usar mi ubicación» o «Elegir punto en el mapa» arriba para ver cómo llegar desde donde estás hasta la primera parada.'
        })
      );
    }

    // Lista de tramos desplegables
    const listaTramos = dom.crearElemento('div', { className: 'rvc-tramos-lista mt-2' });

    datos.tramos.forEach(function (tramo, idx) {
      const details = dom.crearElemento('details', {
        className:
          'rvc-tramo' + (tramo.esAcercamiento ? ' rvc-tramo-acercamiento' : '')
      });
      if (idx === 0) {
        details.setAttribute('open', '');
      }

      const summary = dom.crearElemento('summary', { className: 'rvc-tramo-summary' });
      const tituloWrap = dom.crearElemento('div', { className: 'rvc-tramo-titulo-wrap' });

      if (tramo.esAcercamiento) {
        tituloWrap.appendChild(
          dom.crearElemento('span', {
            className: 'rvc-badge-llegada',
            text: 'Cómo llegar'
          })
        );
      }

      tituloWrap.appendChild(
        dom.crearElemento('span', {
          className: 'fw-semibold',
          text: tramo.desdeNombre + ' → ' + tramo.hastaNombre
        })
      );

      summary.appendChild(tituloWrap);
      summary.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-tramo-resumen-cifras',
          text:
            nav.formatearDistancia(tramo.distanciaMetros) +
            ' · ' +
            nav.formatearTiempoSegundos(tramo.duracionSeg)
        })
      );
      details.appendChild(summary);

      const ol = dom.crearElemento('ol', { className: 'rvc-pasos-lista' });
      (tramo.pasos || []).forEach(function (paso) {
        const li = dom.crearElemento('li', { className: 'rvc-paso-item' });
        const tieneCoord =
          typeof paso.lat === 'number' &&
          typeof paso.lng === 'number' &&
          Number.isFinite(paso.lat) &&
          Number.isFinite(paso.lng);

        const btn = dom.crearElemento('button', {
          className: 'rvc-paso-btn',
          attrs: {
            type: 'button',
            title: tieneCoord ? 'Ver este punto en el mapa' : ''
          },
          dataset: tieneCoord
            ? {
                pasoLat: paso.lat,
                pasoLng: paso.lng,
                pasoTexto: paso.instruccion
              }
            : {}
        });

        btn.appendChild(
          dom.crearElemento('span', {
            className: 'rvc-paso-icono',
            text: paso.icono || '↑',
            attrs: { 'aria-hidden': 'true' }
          })
        );

        const textoWrap = dom.crearElemento('span', { className: 'rvc-paso-texto' });
        textoWrap.appendChild(
          dom.crearElemento('span', {
            className: 'd-block',
            text: paso.instruccion
          })
        );

        if (paso.distanciaMetros > 0) {
          textoWrap.appendChild(
            dom.crearElemento('span', {
              className: 'rvc-paso-meta',
              text:
                nav.formatearDistancia(paso.distanciaMetros) +
                ' · ' +
                nav.formatearTiempoSegundos(paso.duracionSeg)
            })
          );
        }

        btn.appendChild(textoWrap);
        li.appendChild(btn);
        ol.appendChild(li);
      });

      details.appendChild(ol);
      listaTramos.appendChild(details);
    });

    box.appendChild(listaTramos);
    contenedor.appendChild(box);

    // Al hacer clic en un paso, enfocar ese giro en el mapa Leaflet
    contenedor.onclick = function (event) {
      const btn = event.target.closest('button[data-paso-lat]');
      if (!btn || !RVC.mapa) return;
      const lat = Number(btn.dataset.pasoLat);
      const lng = Number(btn.dataset.pasoLng);
      const texto = btn.dataset.pasoTexto || 'Indicación de la ruta';
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        RVC.mapa.enfocarPaso(lat, lng, texto);
      }
    };
  }

  RVC.indicaciones = Object.freeze({
    mostrarCargando: mostrarCargando,
    renderizarIndicaciones: renderizarIndicaciones
  });
})(window);
