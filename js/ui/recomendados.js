(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const FOTOS_CATEGORIA = Object.freeze({
    'Bordados y Artesanía':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Backstitch_hand_embroidery.jpg?width=600',
    'Café y Gastronomía':
      'https://commons.wikimedia.org/wiki/Special:FilePath/A_small_cup_of_coffee.JPG?width=600',
    'Historia y Cultura':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Casa_del_Virrey._Cartago,_Valle,_Colombia.JPG?width=600'
  });

  const EMOJIS_CATEGORIA = Object.freeze({
    'Bordados y Artesanía': '🧵',
    'Café y Gastronomía': '☕',
    'Historia y Cultura': '🏛️'
  });

  const estado = {
    categoria: 'Todos',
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
    if (lugar && lugar.menuArchivoData && /^data:image\//i.test(lugar.menuArchivoData)) {
      return lugar.menuArchivoData;
    }
    if (lugar && lugar.foto && /^(https:\/\/|data:image\/)/i.test(lugar.foto)) {
      return lugar.foto;
    }
    return FOTOS_CATEGORIA[lugar && lugar.categoria] || FOTOS_CATEGORIA['Historia y Cultura'];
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

  function crearTarjetaRecomendado(lugar) {
    const dom = RVC.dom;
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

    const topMeta = dom.crearElemento('div', { className: 'd-flex flex-wrap gap-1 mb-2' });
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
      'Emprendimiento y punto de interés en ' + (lugar.barrio || 'Cartago') + '.';
    body.appendChild(
      dom.crearElemento('p', {
        className: 'rvc-rec-desc',
        text: descTexto
      })
    );

    const meta = dom.crearElemento('div', { className: 'rvc-rec-meta' });
    meta.appendChild(dom.crearElemento('span', { text: 'Barrio: ' + (lugar.barrio || 'Centro') }));
    meta.appendChild(dom.crearElemento('span', { text: 'Desde ' + dom.formatearCOP(lugar.precio) }));
    meta.appendChild(dom.crearElemento('span', { text: dom.formatearDuracion(lugar.duracion) }));
    meta.appendChild(dom.crearElemento('span', { text: lugar.horario || 'Por confirmar' }));
    body.appendChild(meta);

    const footer = dom.crearElemento('div', { className: 'rvc-rec-footer' });
    const urlWa = dom.construirUrlWhatsapp(lugar.whatsapp, lugar.nombre);
    if (urlWa) {
      footer.appendChild(
        dom.crearElemento('a', {
          className: 'btn btn-sm rvc-btn-whatsapp w-100',
          text: 'Preguntar por WhatsApp',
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

    // Primero lugares base completos (con descripción), luego los inscritos
    return lista.slice().sort(function (a, b) {
      const propioA = a.esPropio || a.esManual ? 1 : 0;
      const propioB = b.esPropio || b.esManual ? 1 : 0;
      if (propioA !== propioB) return propioA - propioB;
      const descA = a.descripcion ? 1 : 0;
      const descB = b.descripcion ? 1 : 0;
      return descB - descA;
    });
  }

  function asegurarEstructura(contenedor) {
    if (contenedor.querySelector('.rvc-rec-root')) return;
    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const root = dom.crearElemento('div', { className: 'rvc-rec-root' });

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
      const btn = event.target.closest('button[data-cat]');
      if (!btn) return;
      estado.categoria = btn.dataset.cat;
      chips.querySelectorAll('.rvc-rec-chip').forEach(function (c) {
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

    dom.limpiarContenedor(grid);
    const query = normalizar(estado.busqueda);

    const filtrados = obtenerLugaresOrdenados().filter(function (lugar) {
      if (estado.categoria !== 'Todos' && lugar.categoria !== estado.categoria) {
        return false;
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
      fragmento.appendChild(crearTarjetaRecomendado(lugar));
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
