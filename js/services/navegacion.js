(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const OSRM_BASE = 'https://router.project-osrm.org/route/v1/';
  const TIMEOUT_MS = 6500;

  function calcularDistanciaMetros(a, b) {
    const rad = Math.PI / 180;
    const dLat = (Number(b.lat) - Number(a.lat)) * rad;
    const dLng = (Number(b.lng) - Number(a.lng)) * rad;
    const lat1 = Number(a.lat) * rad;
    const lat2 = Number(b.lat) * rad;
    const h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
  }

  function calcularRumboCardinal(a, b) {
    const rad = Math.PI / 180;
    const lat1 = Number(a.lat) * rad;
    const lat2 = Number(b.lat) * rad;
    const dLng = (Number(b.lng) - Number(a.lng)) * rad;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    const rumbos = [
      'el norte',
      'el noreste',
      'el este',
      'el sureste',
      'el sur',
      'el suroeste',
      'el oeste',
      'el noroeste'
    ];
    return rumbos[Math.round(deg / 45) % 8];
  }

  function formatearDistancia(metros) {
    const m = Math.round(Number(metros) || 0);
    if (m >= 1000) {
      return (m / 1000).toFixed(1) + ' km';
    }
    return m + ' m';
  }

  function formatearTiempoSegundos(segundos) {
    const mins = Math.max(1, Math.round((Number(segundos) || 0) / 60));
    if (mins < 60) {
      return mins + ' min';
    }
    const h = Math.floor(mins / 60);
    const r = mins % 60;
    return r === 0 ? h + ' h' : h + ' h ' + r + ' min';
  }

  function traducirModificador(mod) {
    const mapa = {
      left: 'a la izquierda',
      right: 'a la derecha',
      'slight left': 'levemente a la izquierda',
      'slight right': 'levemente a la derecha',
      'sharp left': 'fuerte a la izquierda',
      'sharp right': 'fuerte a la derecha',
      uturn: 'en U',
      straight: 'de frente'
    };
    return mapa[mod] || '';
  }

  function iconoManiobra(tipo, mod) {
    if (tipo === 'depart') return '▶';
    if (tipo === 'arrive') return '★';
    if (tipo === 'roundabout' || tipo === 'rotary') return '↻';
    if (mod === 'left' || mod === 'sharp left') return '↰';
    if (mod === 'slight left') return '↖';
    if (mod === 'right' || mod === 'sharp right') return '↱';
    if (mod === 'slight right') return '↗';
    if (mod === 'uturn') return '↺';
    return '↑';
  }

  function traducirPasoOSRM(step, nombreDestino) {
    const maniobra = (step && step.maneuver) || {};
    const tipo = maniobra.type || 'continue';
    const mod = maniobra.modifier || '';
    const calle = String((step && step.name) || '').trim();
    const enCalle = calle ? ' por ' + calle : '';
    const haciaMod = traducirModificador(mod);

    let instruccion = '';

    if (tipo === 'depart') {
      instruccion =
        'Inicia el recorrido' +
        (haciaMod ? ' ' + haciaMod : '') +
        enCalle;
    } else if (tipo === 'arrive') {
      instruccion = 'Llegaste a ' + (nombreDestino || 'tu destino');
    } else if (tipo === 'turn' || tipo === 'end of road' || tipo === 'fork') {
      instruccion =
        'Gira ' +
        (haciaMod || 'siguiendo la vía') +
        (calle ? ' hacia ' + calle : '');
    } else if (tipo === 'roundabout' || tipo === 'rotary') {
      const salida = maniobra.exit ? 'toma la salida ' + maniobra.exit : 'sal';
      instruccion = 'En la glorieta, ' + salida + (calle ? ' hacia ' + calle : '');
    } else if (tipo === 'merge' || tipo === 'on ramp' || tipo === 'off ramp') {
      instruccion = 'Incorpórate' + (haciaMod ? ' ' + haciaMod : '') + enCalle;
    } else if (tipo === 'new name' || tipo === 'continue') {
      instruccion =
        'Continúa' +
        (haciaMod && mod !== 'straight' ? ' ' + haciaMod : ' derecho') +
        enCalle;
    } else {
      instruccion = 'Sigue' + (haciaMod ? ' ' + haciaMod : '') + enCalle;
    }

    const ubicacion = Array.isArray(maniobra.location) ? maniobra.location : null;
    return {
      icono: iconoManiobra(tipo, mod),
      instruccion: instruccion,
      distanciaMetros: Math.round(Number(step && step.distance) || 0),
      duracionSeg: Math.round(Number(step && step.duration) || 0),
      lat: ubicacion ? Number(ubicacion[1]) : null,
      lng: ubicacion ? Number(ubicacion[0]) : null
    };
  }

  function construirFallback(puntos, nombres, modo) {
    const velocidadMps = modo === 'driving' ? 8.5 : 1.25; // ~30 km/h urbano o 4.5 km/h caminando
    const tramos = [];
    let distanciaTotal = 0;
    let duracionTotal = 0;

    for (let i = 0; i < puntos.length - 1; i += 1) {
      const origen = puntos[i];
      const destino = puntos[i + 1];
      const dist = calcularDistanciaMetros(origen, destino);
      const durSeg = Math.max(60, Math.round(dist / velocidadMps));
      const rumbo = calcularRumboCardinal(origen, destino);

      distanciaTotal += dist;
      duracionTotal += durSeg;

      tramos.push({
        desdeNombre: nombres[i],
        hastaNombre: nombres[i + 1],
        esAcercamiento: Boolean(origen.esUsuario),
        distanciaMetros: dist,
        duracionSeg: durSeg,
        coordenadas: [
          [Number(origen.lat), Number(origen.lng)],
          [Number(destino.lat), Number(destino.lng)]
        ],
        pasos: [
          {
            icono: '▶',
            instruccion:
              (modo === 'driving' ? 'Conduce' : 'Camina') +
              ' hacia ' +
              rumbo +
              ' rumbo a ' +
              nombres[i + 1],
            distanciaMetros: dist,
            duracionSeg: durSeg,
            lat: Number(origen.lat),
            lng: Number(origen.lng)
          },
          {
            icono: '★',
            instruccion: 'Llegaste a ' + nombres[i + 1],
            distanciaMetros: 0,
            duracionSeg: 0,
            lat: Number(destino.lat),
            lng: Number(destino.lng)
          }
        ]
      });
    }

    return {
      fuente: 'estimado',
      modo: modo,
      distanciaTotalMetros: distanciaTotal,
      duracionTotalSeg: duracionTotal,
      tramos: tramos
    };
  }

  function calcularIndicacionesRuta(origenUsuario, paradas, modoSolicitado) {
    const modo = modoSolicitado === 'driving' ? 'driving' : 'foot';
    const listaParadas = Array.isArray(paradas) ? paradas : [];

    const puntos = [];
    const nombres = [];

    if (
      origenUsuario &&
      Number.isFinite(Number(origenUsuario.lat)) &&
      Number.isFinite(Number(origenUsuario.lng))
    ) {
      puntos.push({
        lat: Number(origenUsuario.lat),
        lng: Number(origenUsuario.lng),
        esUsuario: true
      });
      nombres.push(origenUsuario.etiqueta || 'Tu ubicación');
    }

    listaParadas.forEach(function (parada, idx) {
      if (Number.isFinite(Number(parada.lat)) && Number.isFinite(Number(parada.lng))) {
        puntos.push({
          lat: Number(parada.lat),
          lng: Number(parada.lng),
          esUsuario: false
        });
        nombres.push('Parada ' + (idx + 1) + ': ' + parada.nombre);
      }
    });

    if (puntos.length < 2) {
      return Promise.resolve({
        fuente: 'vacio',
        modo: modo,
        distanciaTotalMetros: 0,
        duracionTotalSeg: 0,
        tramos: []
      });
    }

    const fallback = construirFallback(puntos, nombres, modo);

    if (typeof global.fetch !== 'function') {
      return Promise.resolve(fallback);
    }

    const coordsParam = puntos
      .map(function (p) {
        return p.lng.toFixed(6) + ',' + p.lat.toFixed(6);
      })
      .join(';');

    const perfilOSRM = modo === 'driving' ? 'driving' : 'foot';
    const url =
      OSRM_BASE +
      perfilOSRM +
      '/' +
      coordsParam +
      '?overview=full&geometries=geojson&steps=true';

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller
      ? global.setTimeout(function () {
          controller.abort();
        }, TIMEOUT_MS)
      : null;

    return global
      .fetch(url, controller ? { signal: controller.signal } : undefined)
      .then(function (resp) {
        if (timer) global.clearTimeout(timer);
        if (!resp.ok) throw new Error('OSRM status ' + resp.status);
        return resp.json();
      })
      .then(function (data) {
        if (!data || data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes[0]) {
          return fallback;
        }

        const rutaOSRM = data.routes[0];
        const legs = Array.isArray(rutaOSRM.legs) ? rutaOSRM.legs : [];
        if (!legs.length) return fallback;

        const tramos = legs.map(function (leg, idx) {
          const pasosRaw = Array.isArray(leg.steps) ? leg.steps : [];
          const coordenadasTramo = [];

          pasosRaw.forEach(function (step) {
            const coords =
              step && step.geometry && Array.isArray(step.geometry.coordinates)
                ? step.geometry.coordinates
                : [];
            coords.forEach(function (par) {
              if (Array.isArray(par) && par.length >= 2) {
                coordenadasTramo.push([Number(par[1]), Number(par[0])]);
              }
            });
          });

          const pasos = pasosRaw.map(function (step) {
            return traducirPasoOSRM(step, nombres[idx + 1]);
          });

          return {
            desdeNombre: nombres[idx] || 'Inicio',
            hastaNombre: nombres[idx + 1] || 'Destino',
            esAcercamiento: Boolean(puntos[idx] && puntos[idx].esUsuario),
            distanciaMetros: Math.round(Number(leg.distance) || 0),
            duracionSeg: Math.round(Number(leg.duration) || 0),
            coordenadas:
              coordenadasTramo.length >= 2
                ? coordenadasTramo
                : [
                    [puntos[idx].lat, puntos[idx].lng],
                    [puntos[idx + 1].lat, puntos[idx + 1].lng]
                  ],
            pasos: pasos
          };
        });

        return {
          fuente: 'osrm',
          modo: modo,
          distanciaTotalMetros: Math.round(Number(rutaOSRM.distance) || 0),
          duracionTotalSeg: Math.round(Number(rutaOSRM.duration) || 0),
          tramos: tramos
        };
      })
      .catch(function () {
        if (timer) global.clearTimeout(timer);
        return fallback;
      });
  }

  function obtenerUbicacionActual() {
    return new Promise(function (resolve) {
      if (!global.navigator || !global.navigator.geolocation) {
        resolve({
          ok: false,
          error: 'Tu navegador no soporta geolocalización. Puedes elegir un punto tocando el mapa.'
        });
        return;
      }

      global.navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({
            ok: true,
            ubicacion: {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
              precision: Math.round(pos.coords.accuracy || 0),
              tipo: 'gps',
              etiqueta: 'Tu ubicación actual (GPS)'
            }
          });
        },
        function (err) {
          let mensaje = 'No pudimos obtener tu ubicación.';
          if (err && err.code === 1) {
            mensaje =
              'Permiso de ubicación denegado. Puedes usar «Elegir punto en el mapa» como punto de partida.';
          } else if (err && err.code === 3) {
            mensaje =
              'La señal GPS tardó demasiado. Intenta de nuevo o toca un punto en el mapa.';
          }
          resolve({ ok: false, error: mensaje });
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 60000
        }
      );
    });
  }

  function construirUrlGoogleMapsParada(origen, parada, modo) {
    if (!parada || !Number.isFinite(Number(parada.lat)) || !Number.isFinite(Number(parada.lng))) {
      return null;
    }
    const travel = modo === 'driving' ? 'driving' : 'walking';
    const dest = Number(parada.lat).toFixed(6) + ',' + Number(parada.lng).toFixed(6);
    let url = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest) + '&travelmode=' + travel;

    if (origen && Number.isFinite(Number(origen.lat)) && Number.isFinite(Number(origen.lng))) {
      const orig = Number(origen.lat).toFixed(6) + ',' + Number(origen.lng).toFixed(6);
      url += '&origin=' + encodeURIComponent(orig);
    }
    return url;
  }

  function construirUrlGoogleMapsRutaCompleta(origen, paradas, modo) {
    const validas = (Array.isArray(paradas) ? paradas : []).filter(function (p) {
      return Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng));
    });
    if (!validas.length) return null;

    const travel = modo === 'driving' ? 'driving' : 'walking';
    const destinoFinal = validas[validas.length - 1];
    const dest = Number(destinoFinal.lat).toFixed(6) + ',' + Number(destinoFinal.lng).toFixed(6);

    let url =
      'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(dest) +
      '&travelmode=' +
      travel;

    let intermedias = validas.slice(0, validas.length - 1);
    if (origen && Number.isFinite(Number(origen.lat)) && Number.isFinite(Number(origen.lng))) {
      url +=
        '&origin=' +
        encodeURIComponent(Number(origen.lat).toFixed(6) + ',' + Number(origen.lng).toFixed(6));
    } else if (intermedias.length > 0) {
      const primera = intermedias.shift();
      url +=
        '&origin=' +
        encodeURIComponent(Number(primera.lat).toFixed(6) + ',' + Number(primera.lng).toFixed(6));
    }

    if (intermedias.length > 0) {
      const wp = intermedias
        .map(function (p) {
          return Number(p.lat).toFixed(6) + ',' + Number(p.lng).toFixed(6);
        })
        .join('|');
      url += '&waypoints=' + encodeURIComponent(wp);
    }

    return url;
  }

  RVC.navegacion = Object.freeze({
    calcularIndicacionesRuta: calcularIndicacionesRuta,
    obtenerUbicacionActual: obtenerUbicacionActual,
    construirUrlGoogleMapsParada: construirUrlGoogleMapsParada,
    construirUrlGoogleMapsRutaCompleta: construirUrlGoogleMapsRutaCompleta,
    formatearDistancia: formatearDistancia,
    formatearTiempoSegundos: formatearTiempoSegundos,
    calcularDistanciaMetros: calcularDistanciaMetros
  });
})(window);
