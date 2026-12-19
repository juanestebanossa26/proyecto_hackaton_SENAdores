(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  let mapa = null;
  let marcador = null;

  function obtenerCfgMunicipio(municipioId) {
    if (RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function') {
      return RVC.config.obtenerMunicipioConfig(municipioId || 'Cartago');
    }
    return { id: 'Cartago', nombre: 'Cartago', lat: 4.7464, lng: -75.9117, zoom: 14 };
  }

  function actualizarTextoEstado(texto, activo) {
    const el = document.getElementById('textoCoordsNegocio');
    if (!el) return;
    el.textContent = texto;
    el.classList.toggle('is-activo', Boolean(activo));
  }

  function guardarCoordenadasEnInputs(lat, lng, etiqueta) {
    const inputLat = document.getElementById('negLat');
    const inputLng = document.getElementById('negLng');
    if (inputLat) inputLat.value = Number(lat).toFixed(6);
    if (inputLng) inputLng.value = Number(lng).toFixed(6);

    actualizarTextoEstado(
      (etiqueta || 'Ubicación exacta fijada') +
        ': ' +
        Number(lat).toFixed(5) +
        ', ' +
        Number(lng).toFixed(5),
      true
    );
  }

  function limpiarPin(municipioId) {
    const inputLat = document.getElementById('negLat');
    const inputLng = document.getElementById('negLng');
    if (inputLat) inputLat.value = '';
    if (inputLng) inputLng.value = '';

    if (marcador && mapa) {
      mapa.removeLayer(marcador);
      marcador = null;
    }

    const cfg = obtenerCfgMunicipio(municipioId);
    actualizarTextoEstado(
      'Toca el mapa para fijar la puerta exacta de tu negocio en ' +
        cfg.nombre +
        ' (o se asignará una ubicación cercana al centro).',
      false
    );
  }

  function colocarPin(lat, lng, etiqueta) {
    const instancia = asegurarMapa();
    if (!instancia || typeof global.L === 'undefined') return;

    const punto = [Number(lat), Number(lng)];

    if (!marcador) {
      marcador = global.L.marker(punto, { draggable: true }).addTo(instancia);
      marcador.on('dragend', function () {
        const pos = marcador.getLatLng();
        if (pos) {
          guardarCoordenadasEnInputs(pos.lat, pos.lng, 'Ubicación ajustada en mapa');
        }
      });
    } else {
      marcador.setLatLng(punto);
    }

    instancia.setView(punto, Math.max(instancia.getZoom(), 16), { animate: true });
    guardarCoordenadasEnInputs(lat, lng, etiqueta || 'Ubicación exacta fijada');
  }

  function asegurarMapa(municipioId) {
    const contenedor = document.getElementById('mapaRegistroNegocio');
    if (!contenedor || typeof global.L === 'undefined') {
      return null;
    }

    const selectMun = document.getElementById('negMunicipio');
    const cfg = obtenerCfgMunicipio(municipioId || (selectMun && selectMun.value));

    if (!mapa) {
      mapa = global.L.map(contenedor, {
        scrollWheelZoom: false
      }).setView([cfg.lat, cfg.lng], cfg.zoom || 15);

      global.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(mapa);

      mapa.on('click', function (ev) {
        if (ev && ev.latlng) {
          colocarPin(ev.latlng.lat, ev.latlng.lng, 'Ubicación fijada en mapa');
        }
      });
    }

    return mapa;
  }

  function centrarEnMunicipio(municipioId) {
    const instancia = asegurarMapa(municipioId);
    if (!instancia) return;
    const cfg = obtenerCfgMunicipio(municipioId);
    instancia.setView([cfg.lat, cfg.lng], cfg.zoom || 15, { animate: true });
  }

  function redimensionar() {
    if (!mapa) {
      asegurarMapa();
    }
    if (!mapa) return;
    global.setTimeout(function () {
      if (mapa) mapa.invalidateSize();
    }, 140);
  }

  function reiniciar(municipioId) {
    const selectMun = document.getElementById('negMunicipio');
    const mun = municipioId || (selectMun && selectMun.value) || 'Cartago';
    limpiarPin(mun);
    if (mapa) {
      centrarEnMunicipio(mun);
    }
  }

  function manejarGPSLocal() {
    if (!RVC.navegacion || typeof RVC.navegacion.obtenerUbicacionActual !== 'function') {
      return;
    }
    const btn = document.getElementById('btnUbicacionNegocio');
    if (btn) btn.disabled = true;
    actualizarTextoEstado('Obteniendo ubicación GPS de tu local…', false);

    RVC.navegacion.obtenerUbicacionActual().then(function (res) {
      if (btn) btn.disabled = false;
      if (!res.ok) {
        actualizarTextoEstado(res.error || 'No se pudo leer el GPS. Toca el mapa para elegir.', false);
        return;
      }
      colocarPin(res.ubicacion.lat, res.ubicacion.lng, 'Ubicación GPS del local');
    });
  }

  function init() {
    const contenedor = document.getElementById('mapaRegistroNegocio');
    if (!contenedor) return;

    const selectMun = document.getElementById('negMunicipio');
    const btnGps = document.getElementById('btnUbicacionNegocio');
    const btnLimpiar = document.getElementById('btnLimpiarPinNegocio');

    if (selectMun) {
      selectMun.addEventListener('change', function () {
        limpiarPin(selectMun.value);
        centrarEnMunicipio(selectMun.value);
      });
    }

    if (btnGps) {
      btnGps.addEventListener('click', manejarGPSLocal);
    }

    if (btnLimpiar) {
      btnLimpiar.addEventListener('click', function () {
        limpiarPin(selectMun ? selectMun.value : 'Cartago');
      });
    }

    global.addEventListener('rvc:vista-cambiada', function (event) {
      if (event && event.detail && event.detail.vista === '#negocios') {
        redimensionar();
      }
    });

    limpiarPin(selectMun ? selectMun.value : 'Cartago');
  }

  RVC.mapaRegistro = Object.freeze({
    init: init,
    colocarPin: colocarPin,
    reiniciar: reiniciar,
    redimensionar: redimensionar
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
