(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const EMOJIS_CATEGORIA = Object.freeze({
    'Bordados y Artesanía': '🧵',
    'Café y Gastronomía': '☕',
    'Historia y Cultura': '🏛️'
  });

  const estado = {
    categoria: 'Todos',
    soloAbiertos: false,
    ordenarPorRating: true,
    busqueda: ''
  };

  let debounceTimer = null;

  function normalizar(texto) {
    if (RVC.negocios && typeof RVC.negocios.normalizarTexto === 'function') {
      return RVC.negocios.normalizarTexto(texto);
    }
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function obtenerFotoLugar(lugar) {
    if (RVC.config && typeof RVC.config.obtenerFotoLocal === 'function') {
      return RVC.config.obtenerFotoLocal(lugar);
    }
    return 'assets/img/cartago.jpg';
  }

  function crearFallbackFoto(categoria) {
    const dom = RVC.dom;
    const box = dom.crearElemento('div', {
      className: 'rvc-rec-img-fallback',
      attrs: { 'aria-hidden': 'true' }
    });
    box.appendChild(
      dom.crearElemento('span', {
        text: EMOJIS_CATEGORIA[categoria] || '🌿'
      })
    );
    return box;
  }

  function obtenerRating(lugar) {
    if (RVC.calificaciones && typeof RVC.calificaciones.obtenerResumen === 'function') {
      return RVC.calificaciones.obtenerResumen(lugar);
    }
    return { promedio: 0, totalVotos: 0, miVoto: null, tieneCalificacion: false };
  }

  function crearTarjetaRecomendado(lugar, posicionTop) {
    const dom = RVC.dom;
    const rating = obtenerRating(lugar);
    const card = dom.crearElemento('article', { className: 'rvc-rec-card' });

    // Contenedor de foto con fallback seguro
    const mediaWrap = dom.crearElemento('div', { className: 'rvc-rec-media' });
    const img = dom.crearElemento('img', {
      className: 'rvc-rec-img',
      attrs: {
        src: obtenerFotoLugar(lugar),
        alt: lugar.nombre,
        loading: 'lazy',
        referrerpolicy: 'no-referrer'
      }
    });
    img.addEventListener('error', function () {
      if (mediaWrap.contains(img)) {
        mediaWrap.replaceChild(crearFallbackFoto(lugar.categoria), img);
      }
    });
    mediaWrap.appendChild(img);

    if (posicionTop && posicionTop <= 3) {
      mediaWrap.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-rec-badge-top',
          text: '#' + posicionTop + ' Mejor calificado'
        })
      );
    }

    if (lugar.esPropio || lugar.esManual) {
      mediaWrap.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-rec-badge-nuevo',
          text: 'Nuevo'
        })
      );
    }

    card.appendChild(mediaWrap);

    const body = dom.crearElemento('div', { className: 'rvc-rec-body' });

    const topMeta = dom.crearElemento('div', { className: 'd-flex flex-wrap align-items-center gap-1 mb-2' });
    topMeta.appendChild(
      dom.crearElemento('span', {
        className: 'badge-categoria',
        text: lugar.categoria || 'Comercio local'
      })
    );
    if (lugar.municipioNombre || lugar.municipio) {
      topMeta.appendChild(
        dom.crearElemento('span', {
          className: 'badge-municipio',
          text: lugar.municipioNombre || lugar.municipio
        })
      );
    }
    if (rating.tieneCalificacion) {
      topMeta.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-rating-pill',
          text: '★ ' + rating.promedio.toFixed(1) + ' (' + rating.totalVotos + ')'
        })
      );
    }
    if (RVC.horariosEstado && typeof RVC.horariosEstado.evaluarEstadoHorario === 'function') {
      const est = RVC.horariosEstado.evaluarEstadoHorario(lugar);
      if (est.conocido) {
        topMeta.appendChild(
          dom.crearElemento('span', {
            className: est.abierto ? 'rvc-badge-abierto' : 'rvc-badge-cerrado',
            text: est.etiqueta,
            attrs: { title: est.detalle || lugar.horario }
          })
        );
      }
    }
    body.appendChild(topMeta);

    body.appendChild(
      dom.crearElemento('h3', {
        className: 'rvc-rec-title',
        text: lugar.nombre
      })
    );

    const descTexto =
      lugar.descripcion ||
      lugar.menu ||
      'Emprendimiento y punto de interés en ' + (lugar.barrio || 'el Norte del Valle') + '.';
    body.appendChild(
      dom.crearElemento('p', {
        className: 'rvc-rec-desc',
        text: descTexto
      })
    );

    if (rating.miVoto && rating.miVoto.comentario) {
      body.appendChild(
        dom.crearElemento('p', {
          className: 'rvc-mi-resena mb-2',
          text: 'Tu opinión (' + rating.miVoto.estrellas + '★): «' + rating.miVoto.comentario + '»'
        })
      );
    }

    const meta = dom.crearElemento('div', { className: 'rvc-rec-meta' });
    meta.appendChild(dom.crearElemento('span', { text: 'Barrio: ' + (lugar.barrio || 'Centro') }));
    meta.appendChild(dom.crearElemento('span', { text: 'Desde ' + dom.formatearCOP(lugar.precio) }));
    meta.appendChild(dom.crearElemento('span', { text: dom.formatearDuracion(lugar.duracion) }));
    meta.appendChild(dom.crearElemento('span', { text: lugar.horario || 'Por confirmar' }));
    body.appendChild(meta);

    const footer = dom.crearElemento('div', { className: 'rvc-rec-footer d-flex gap-2' });

    const btnCalificar = dom.crearElemento('button', {
      className: 'btn btn-sm rvc-btn-calificar flex-shrink-0',
      text: rating.miVoto ? 'Tu nota: ' + rating.miVoto.estrellas + '★' : 'Calificar ★',
      attrs: {
        type: 'button',
        'aria-label': 'Calificar ' + lugar.nombre
      }
    });
    btnCalificar.addEventListener('click', function () {
      if (RVC.calificarModal && typeof RVC.calificarModal.abrir === 'function') {
        RVC.calificarModal.abrir(lugar);
      }
    });
    footer.appendChild(btnCalificar);

    const urlWa = dom.construirUrlWhatsapp(lugar.whatsapp, lugar.nombre);
    if (urlWa) {
      footer.appendChild(
        dom.crearElemento('a', {
          className: 'btn btn-sm rvc-btn-whatsapp flex-grow-1',
          text: 'WhatsApp',
          attrs: {
            href: urlWa,
            target: '_blank',
            rel: 'noopener noreferrer'
          }
        })
      );
    }
    body.appendChild(footer);

    card.appendChild(body);
    return card;
  }

  function obtenerLugaresOrdenados() {
    const municipioEl = document.getElementById('filtroMunicipioNegocios');
    const municipio = municipioEl ? municipioEl.value : 'todos';

    let lista = [];
    if (RVC.storage && typeof RVC.storage.obtenerDirectorioNegocios === 'function') {
      lista = RVC.storage.obtenerDirectorioNegocios(municipio).negocios;
    } else if (typeof global.obtenerLugares === 'function') {
      lista = global.obtenerLugares(municipio);
    }

    if (
      estado.ordenarPorRating &&
      RVC.calificaciones &&
      typeof RVC.calificaciones.compararPorCalificacion === 'function'
    ) {
      return lista.slice().sort(RVC.calificaciones.compararPorCalificacion);
    }

    return lista.slice().sort(function (a, b) {
      const propioA = a.esPropio || a.esManual ? 1 : 0;
      const propioB = b.esPropio || b.esManual ? 1 : 0;
      if (propioA !== propioB) return propioA - propioB;
      const descA = a.descripcion ? 1 : 0;
      const descB = b.descripcion ? 1 : 0;
      return descB - descA;
    });
  }

  function renderizarBannerTop(contenedor, lugaresBase) {
    const box = contenedor.querySelector('#rvcRecTop');
    if (!box || !RVC.dom || !RVC.calificaciones) return;

    const dom = RVC.dom;
    dom.limpiarContenedor(box);

    const top = RVC.calificaciones.obtenerTopMunicipio(lugaresBase, 3);
    if (!top.length) return;

    const municipioEl = document.getElementById('filtroMunicipioNegocios');
    const munVal = municipioEl ? municipioEl.value : 'todos';
    const munNombre =
      munVal === 'todos'
        ? 'el Norte del Valle'
        : RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
          ? RVC.config.obtenerMunicipioConfig(munVal).nombre
          : munVal;

    const banner = dom.crearElemento('div', { className: 'rvc-top-banner mb-3' });
    banner.appendChild(
      dom.crearElemento('div', {
        className: 'rvc-top-header mb-2',
        text: 'Top mejor calificados en ' + munNombre
      })
    );

    const fila = dom.crearElemento('div', { className: 'rvc-top-lista' });
    top.forEach(function (lugar, idx) {
      const res = RVC.calificaciones.obtenerResumen(lugar);
      const item = dom.crearElemento('div', { className: 'rvc-top-item' });

      item.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-top-rank',
          text: '#' + (idx + 1)
        })
      );

      const info = dom.crearElemento('div', { className: 'rvc-top-info' });
      info.appendChild(
        dom.crearElemento('strong', {
          className: 'd-block text-truncate',
          text: lugar.nombre
        })
      );
      info.appendChild(
        dom.crearElemento('span', {
          className: 'small text-muted',
          text:
            '★ ' +
            res.promedio.toFixed(1) +
            ' (' +
            res.totalVotos +
            ') · ' +
            (lugar.municipioNombre || lugar.municipio || '')
        })
      );
      item.appendChild(info);

      const btn = dom.crearElemento('button', {
        className: 'btn btn-sm rvc-btn-calificar',
        text: res.miVoto ? res.miVoto.estrellas + '★' : 'Calificar',
        attrs: { type: 'button' }
      });
      btn.addEventListener('click', function () {
        if (RVC.calificarModal) RVC.calificarModal.abrir(lugar);
      });
      item.appendChild(btn);

      fila.appendChild(item);
    });

    banner.appendChild(fila);
    box.appendChild(banner);
  }

  function asegurarEstructura(contenedor) {
    if (contenedor.querySelector('.rvc-rec-root')) return;
    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const root = dom.crearElemento('div', { className: 'rvc-rec-root' });

    const topBox = dom.crearElemento('div', { attrs: { id: 'rvcRecTop' } });
    root.appendChild(topBox);

    const controls = dom.crearElemento('div', { className: 'rvc-rec-controls mb-3' });

    const chips = dom.crearElemento('div', {
      className: 'rvc-rec-chips',
      attrs: { id: 'rvcRecChips' }
    });
    const categorias = [
      'Todos',
      'Bordados y Artesanía',
      'Café y Gastronomía',
      'Historia y Cultura'
    ];
    categorias.forEach(function (cat) {
      const btn = dom.crearElemento('button', {
        className: 'rvc-rec-chip' + (estado.categoria === cat ? ' is-active' : ''),
        text: cat,
        attrs: { type: 'button' },
        dataset: { cat: cat }
      });
      chips.appendChild(btn);
    });

    const btnTop = dom.crearElemento('button', {
      className: 'rvc-rec-chip' + (estado.ordenarPorRating ? ' is-active' : ''),
      text: 'Mejor calificados ★',
      attrs: { type: 'button', 'aria-pressed': estado.ordenarPorRating ? 'true' : 'false' },
      dataset: { filtroRating: '1' }
    });
    chips.appendChild(btnTop);

    const btnAbiertos = dom.crearElemento('button', {
      className: 'rvc-rec-chip rvc-rec-chip-abierto' + (estado.soloAbiertos ? ' is-active' : ''),
      text: 'Abiertos ahora',
      attrs: { type: 'button', 'aria-pressed': estado.soloAbiertos ? 'true' : 'false' },
      dataset: { filtroAbiertos: '1' }
    });
    chips.appendChild(btnAbiertos);
    controls.appendChild(chips);

    const searchInput = dom.crearElemento('input', {
      className: 'form-control form-control-sm rvc-rec-search',
      attrs: {
        type: 'search',
        id: 'rvcRecBuscar',
        placeholder: 'Buscar en recomendados…',
        'aria-label': 'Buscar sitios recomendados'
      }
    });
    controls.appendChild(searchInput);

    root.appendChild(controls);

    const grid = dom.crearElemento('div', {
      className: 'rvc-rec-grid',
      attrs: { id: 'rvcRecGrid' }
    });
    root.appendChild(grid);

    contenedor.appendChild(root);

    chips.addEventListener('click', function (event) {
      const btnRating = event.target.closest('button[data-filtro-rating]');
      if (btnRating) {
        estado.ordenarPorRating = !estado.ordenarPorRating;
        btnRating.classList.toggle('is-active', estado.ordenarPorRating);
        btnRating.setAttribute('aria-pressed', estado.ordenarPorRating ? 'true' : 'false');
        renderizarGrid(contenedor);
        return;
      }
      const btnAbierto = event.target.closest('button[data-filtro-abiertos]');
      if (btnAbierto) {
        estado.soloAbiertos = !estado.soloAbiertos;
        btnAbierto.classList.toggle('is-active', estado.soloAbiertos);
        btnAbierto.setAttribute('aria-pressed', estado.soloAbiertos ? 'true' : 'false');
        renderizarGrid(contenedor);
        return;
      }
      const btn = event.target.closest('button[data-cat]');
      if (!btn) return;
      estado.categoria = btn.dataset.cat;
      chips.querySelectorAll('button[data-cat]').forEach(function (c) {
        c.classList.toggle('is-active', c.dataset.cat === estado.categoria);
      });
      renderizarGrid(contenedor);
    });

    searchInput.addEventListener('input', function () {
      if (debounceTimer) global.clearTimeout(debounceTimer);
      debounceTimer = global.setTimeout(function () {
        estado.busqueda = searchInput.value;
        renderizarGrid(contenedor);
      }, 200);
    });
  }

  function renderizarGrid(contenedor) {
    const dom = RVC.dom;
    const grid = contenedor.querySelector('#rvcRecGrid');
    if (!grid || !dom) return;

    const ordenadosBase = obtenerLugaresOrdenados();
    renderizarBannerTop(contenedor, ordenadosBase);

    const topIds = new Map();
    if (RVC.calificaciones && typeof RVC.calificaciones.obtenerTopMunicipio === 'function') {
      RVC.calificaciones.obtenerTopMunicipio(ordenadosBase, 3).forEach(function (l, i) {
        if (l && l.id) topIds.set(String(l.id), i + 1);
      });
    }

    dom.limpiarContenedor(grid);
    const query = normalizar(estado.busqueda);

    const filtrados = ordenadosBase.filter(function (lugar) {
      if (estado.categoria !== 'Todos' && lugar.categoria !== estado.categoria) {
        return false;
      }
      if (
        estado.soloAbiertos &&
        RVC.horariosEstado &&
        typeof RVC.horariosEstado.evaluarEstadoHorario === 'function'
      ) {
        const est = RVC.horariosEstado.evaluarEstadoHorario(lugar);
        if (est.conocido && !est.abierto) return false;
      }
      if (query) {
        const texto = normalizar(
          [lugar.nombre, lugar.barrio, lugar.categoria, lugar.descripcion].join(' ')
        );
        if (texto.indexOf(query) === -1) return false;
      }
      return true;
    });

    if (!filtrados.length) {
      const vacio = dom.crearElemento('div', { className: 'rvc-grid-empty rvc-rec-empty' });
      vacio.appendChild(
        dom.crearElemento('p', {
          className: 'fw-semibold mb-0',
          text: 'No encontramos lugares recomendados con ese filtro.'
        })
      );
      grid.appendChild(vacio);
      return;
    }

    const fragmento = document.createDocumentFragment();
    filtrados.forEach(function (lugar) {
      const posTop = lugar.id ? topIds.get(String(lugar.id)) : null;
      fragmento.appendChild(crearTarjetaRecomendado(lugar, posTop));
    });
    grid.appendChild(fragmento);
  }

  function renderRecomendados() {
    const contenedor = document.getElementById('listaRecomendados');
    if (!contenedor || !RVC.dom) return;
    asegurarEstructura(contenedor);
    renderizarGrid(contenedor);
  }

  function init() {
    const contenedor = document.getElementById('listaRecomendados');
    if (!contenedor) return;

    renderRecomendados();

    const filtroMunicipio = document.getElementById('filtroMunicipioNegocios');
    if (filtroMunicipio) {
      filtroMunicipio.addEventListener('change', renderRecomendados);
    }

    global.addEventListener('rvc:negocios-actualizados', renderRecomendados);
    global.addEventListener('rvc:calificaciones-actualizadas', renderRecomendados);
  }

  RVC.recomendados = Object.freeze({
    init: init,
    render: renderRecomendados
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
