(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  let mapaInstancia = null;
  let capaRuta = null;
  let capaUsuario = null;
  let capaPasoActivo = null;
  let seleccionOrigenActiva = false;
  let callbackSeleccionOrigen = null;

  function asegurarMapa(municipioId) {
    const contenedor = document.getElementById('mapaRuta');
    if (!contenedor || typeof global.L === 'undefined') {
      return null;
    }

    const cfg =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioId)
        : { lat: 4.7464, lng: -75.9117, zoom: 14 };

    if (!mapaInstancia) {
      mapaInstancia = global.L.map(contenedor, {
        scrollWheelZoom: false
      }).setView([cfg.lat, cfg.lng], cfg.zoom || 14);

      global.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(mapaInstancia);

      capaRuta = global.L.layerGroup().addTo(mapaInstancia);
      capaUsuario = global.L.layerGroup().addTo(mapaInstancia);
      capaPasoActivo = global.L.layerGroup().addTo(mapaInstancia);

      mapaInstancia.on('click', function (ev) {
        if (!seleccionOrigenActiva || !ev || !ev.latlng) return;
        const cb = callbackSeleccionOrigen;
        cancelarSeleccionOrigen();
        if (typeof cb === 'function') {
          cb({
            lat: Number(ev.latlng.lat.toFixed(6)),
            lng: Number(ev.latlng.lng.toFixed(6)),
            tipo: 'manual',
            etiqueta: 'Punto elegido en el mapa'
          });
        }
      });
    }

    return mapaInstancia;
  }

  function limpiarRuta() {
    if (capaRuta) capaRuta.clearLayers();
    if (capaPasoActivo) capaPasoActivo.clearLayers();
  }

  function centrarEnMunicipio(municipioId) {
    const mapa = asegurarMapa(municipioId);
    if (!mapa) return;

    const cfg =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioId)
        : { lat: 4.7464, lng: -75.9117, zoom: 14 };

    mapa.setView([cfg.lat, cfg.lng], cfg.zoom || 14, { animate: true });
  }

  function mostrarOrigenUsuario(origen) {
    const mapa = asegurarMapa();
    if (!mapa || !capaUsuario || typeof global.L === 'undefined') return;

    capaUsuario.clearLayers();
    if (
      !origen ||
      !Number.isFinite(Number(origen.lat)) ||
      !Number.isFinite(Number(origen.lng))
    ) {
      return;
    }

    const iconoUsuario = global.L.divIcon({
      className: 'rvc-div-icon',
      html: '<div class="marker-usuario" title="Tu ubicación"></div>',
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });

    const popup = RVC.dom
      ? RVC.dom.crearElemento('strong', { text: origen.etiqueta || 'Tu ubicación' })
      : 'Tu ubicación';

    global.L.marker([Number(origen.lat), Number(origen.lng)], {
      icon: iconoUsuario,
      zIndexOffset: 500
    })
      .bindPopup(popup)
      .addTo(capaUsuario);
  }

  function activarSeleccionOrigen(callback) {
    const mapa = asegurarMapa();
    const contenedor = document.getElementById('mapaRuta');
    if (!mapa || !contenedor) return false;

    seleccionOrigenActiva = true;
    callbackSeleccionOrigen = callback;
    contenedor.classList.add('mapa-seleccion-origen');
    return true;
  }

  function cancelarSeleccionOrigen() {
    seleccionOrigenActiva = false;
    callbackSeleccionOrigen = null;
    const contenedor = document.getElementById('mapaRuta');
    if (contenedor) {
      contenedor.classList.remove('mapa-seleccion-origen');
    }
  }

  const FOTOS_POPUP_SITIO = Object.freeze({
    'cat-casa-virrey':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Casa_del_Virrey._Cartago,_Valle,_Colombia.JPG?width=400',
    'cat-catedral-carmen':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Catedral_de_Cartago.JPG?width=400',
    'cat-iglesia-guadalupe':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Iglesia_de_Nuestra_Se%C3%B1ora_de_Guadalupe_1.JPG?width=400'
  });

  const FOTOS_POPUP_CATEGORIA = Object.freeze({
    'Bordados y Artesanía':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Backstitch_hand_embroidery.jpg?width=400',
    'Café y Gastronomía':
      'https://commons.wikimedia.org/wiki/Special:FilePath/A_small_cup_of_coffee.JPG?width=400',
    'Historia y Cultura':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Casa_del_Virrey._Cartago,_Valle,_Colombia.JPG?width=400'
  });

  const EMOJIS_POPUP = Object.freeze({
    'Bordados y Artesanía': '🧵',
    'Café y Gastronomía': '☕',
    'Historia y Cultura': '🏛️'
  });

  function obtenerFotoParada(parada) {
    if (parada && parada.menuArchivoData && /^data:image\//i.test(parada.menuArchivoData)) {
      return parada.menuArchivoData;
    }
    if (parada && parada.foto && /^(https:\/\/|data:image\/)/i.test(parada.foto)) {
      return parada.foto;
    }
    if (parada && parada.id && FOTOS_POPUP_SITIO[parada.id]) {
      return FOTOS_POPUP_SITIO[parada.id];
    }
    return (
      FOTOS_POPUP_CATEGORIA[parada && parada.categoria] ||
      FOTOS_POPUP_CATEGORIA['Historia y Cultura']
    );
  }

  function crearContenidoPopup(parada, numero, origenUsuario, modoTransporte) {
    const dom = RVC.dom;
    const box = dom.crearElemento('div', { className: 'rvc-popup' });

    const media = dom.crearElemento('div', { className: 'rvc-popup-media mb-2' });
    const img = dom.crearElemento('img', {
      className: 'rvc-popup-img',
      attrs: {
        src: obtenerFotoParada(parada),
        alt: parada.nombre,
        loading: 'lazy',
        referrerpolicy: 'no-referrer'
      }
    });
    img.addEventListener('error', function () {
      if (media.contains(img)) {
        const fb = dom.crearElemento('div', {
          className: 'rvc-popup-img-fallback',
          text: EMOJIS_POPUP[parada.categoria] || '🌿',
          attrs: { 'aria-hidden': 'true' }
        });
        media.replaceChild(fb, img);
      }
    });
    media.appendChild(img);
    box.appendChild(media);

    box.appendChild(
      dom.crearElemento('strong', {
        className: 'd-block mb-1 rvc-popup-title',
        text: numero + '. ' + parada.nombre
      })
    );
    box.appendChild(
      dom.crearElemento('div', {
        className: 'small text-muted mb-1',
        text: parada.categoria + ' · ' + parada.barrio
      })
    );
    box.appendChild(
      dom.crearElemento('div', {
        className: 'small fw-semibold mb-1',
        text: dom.formatearCOP(parada.precio) + ' · ' + dom.formatearDuracion(parada.duracion)
      })
    );

    const acciones = dom.crearElemento('div', { className: 'd-flex flex-wrap gap-2 mt-1' });

    if (RVC.navegacion) {
      const urlGmaps = RVC.navegacion.construirUrlGoogleMapsParada(
        origenUsuario,
        parada,
        modoTransporte
      );
      if (urlGmaps) {
        acciones.appendChild(
          dom.crearElemento('a', {
            className: 'small fw-semibold',
            text: 'Cómo llegar',
            attrs: {
              href: urlGmaps,
              target: '_blank',
              rel: 'noopener noreferrer'
            }
          })
        );
      }
    }

    const urlWa = dom.construirUrlWhatsapp(parada.whatsapp, parada.nombre);
    if (urlWa) {
      acciones.appendChild(
        dom.crearElemento('a', {
          className: 'small fw-semibold text-success',
          text: 'WhatsApp',
          attrs: {
            href: urlWa,
            target: '_blank',
            rel: 'noopener noreferrer'
          }
        })
      );
    }

    if (acciones.childNodes.length) {
      box.appendChild(acciones);
    }

    return box;
  }

  function dibujarRuta(ruta, opciones) {
    if (!ruta || !Array.isArray(ruta.paradas) || !ruta.paradas.length) {
      return;
    }

    const opts = opciones || {};
    const origenUsuario = opts.origenUsuario || null;
    const indicaciones = opts.indicaciones || null;
    const modoTransporte = opts.modoTransporte || 'foot';

    const mapa = asegurarMapa(ruta.municipio);
    if (!mapa || !capaRuta || typeof global.L === 'undefined') {
      return;
    }

    capaRuta.clearLayers();
    if (capaPasoActivo) capaPasoActivo.clearLayers();

    mostrarOrigenUsuario(origenUsuario);

    const todosLosPuntos = [];

    if (
      origenUsuario &&
      Number.isFinite(Number(origenUsuario.lat)) &&
      Number.isFinite(Number(origenUsuario.lng))
    ) {
      todosLosPuntos.push([Number(origenUsuario.lat), Number(origenUsuario.lng)]);
    }

    // Dibujar trazado calle por calle si hay indicaciones OSRM, o línea directa de respaldo
    if (indicaciones && Array.isArray(indicaciones.tramos) && indicaciones.tramos.length) {
      indicaciones.tramos.forEach(function (tramo) {
        if (!Array.isArray(tramo.coordenadas) || tramo.coordenadas.length < 2) return;
        const estilo = tramo.esAcercamiento
          ? {
              color: '#1D6FE2',
              weight: 4,
              opacity: 0.9,
              dashArray: '8 8'
            }
          : {
              color: '#2F6B4F',
              weight: 5,
              opacity: 0.9
            };

        global.L.polyline(tramo.coordenadas, estilo).addTo(capaRuta);
        tramo.coordenadas.forEach(function (c) {
          todosLosPuntos.push(c);
        });
      });
    } else {
      const puntosParadas = [];
      ruta.paradas.forEach(function (p) {
        if (Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) {
          puntosParadas.push([Number(p.lat), Number(p.lng)]);
        }
      });
      if (puntosParadas.length > 1) {
        global.L.polyline(puntosParadas, {
          color: '#2F6B4F',
          weight: 4,
          opacity: 0.85,
          dashArray: '8 8'
        }).addTo(capaRuta);
      }
    }

    // Dibujar marcadores numerados de cada parada
    ruta.paradas.forEach(function (parada, idx) {
      const lat = Number(parada.lat);
      const lng = Number(parada.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const punto = [lat, lng];
      todosLosPuntos.push(punto);

      const numero = idx + 1;
      const icono = global.L.divIcon({
        className: 'rvc-div-icon',
        html: '<div class="marker-num">' + numero + '</div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marcador = global.L.marker(punto, { icon: icono });
      marcador.bindPopup(crearContenidoPopup(parada, numero, origenUsuario, modoTransporte), {
        maxWidth: 260,
        minWidth: 215
      });
      marcador.addTo(capaRuta);
    });

    if (todosLosPuntos.length === 1) {
      mapa.setView(todosLosPuntos[0], 16);
    } else if (todosLosPuntos.length > 1) {
      mapa.fitBounds(todosLosPuntos, { padding: [36, 36], maxZoom: 16 });
    }

    redimensionarMapa();
  }

  function enfocarPaso(lat, lng, texto) {
    if (!mapaInstancia || !capaPasoActivo || typeof global.L === 'undefined') return;
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;

    capaPasoActivo.clearLayers();
    const punto = [Number(lat), Number(lng)];

    const icono = global.L.divIcon({
      className: 'rvc-div-icon',
      html: '<div class="marker-paso"></div>',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    const popup = RVC.dom
      ? RVC.dom.crearElemento('span', { className: 'small fw-semibold', text: texto })
      : texto;

    const marcador = global.L.marker(punto, { icon: icono, zIndexOffset: 600 })
      .bindPopup(popup)
      .addTo(capaPasoActivo);

    mapaInstancia.setView(punto, Math.max(mapaInstancia.getZoom(), 16), { animate: true });
    marcador.openPopup();
  }

  function redimensionarMapa() {
    if (!mapaInstancia) return;
    global.setTimeout(function () {
      if (mapaInstancia) {
        mapaInstancia.invalidateSize();
      }
    }, 120);
  }

  global.addEventListener('rvc:vista-cambiada', function (event) {
    if (event && event.detail && event.detail.vista === '#generador') {
      redimensionarMapa();
    }
  });

  RVC.mapa = Object.freeze({
    asegurarMapa: asegurarMapa,
    centrarEnMunicipio: centrarEnMunicipio,
    limpiarRuta: limpiarRuta,
    mostrarOrigenUsuario: mostrarOrigenUsuario,
    activarSeleccionOrigen: activarSeleccionOrigen,
    cancelarSeleccionOrigen: cancelarSeleccionOrigen,
    dibujarRuta: dibujarRuta,
    enfocarPaso: enfocarPaso,
    redimensionarMapa: redimensionarMapa
  });
})(window);
