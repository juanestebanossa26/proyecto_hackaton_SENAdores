(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function claveRutas() {
    return (RVC.config && RVC.config.RUTAS_STORAGE_KEY) || 'rutasGuardadasRVC';
  }

  function claveProgreso() {
    return (RVC.config && RVC.config.PROGRESO_STORAGE_KEY) || 'progresoRutasRVC';
  }

  function limiteRutas() {
    return (RVC.config && RVC.config.LIMITES && RVC.config.LIMITES.maxRutasGuardadas) || 30;
  }

  function esRutaValida(ruta) {
    return (
      Boolean(ruta) &&
      typeof ruta === 'object' &&
      typeof ruta.id === 'string' &&
      ruta.id.trim().length > 0 &&
      Array.isArray(ruta.paradas) &&
      ruta.paradas.length > 0
    );
  }

  function leerRutasGuardadas() {
    try {
      const raw = global.localStorage.getItem(claveRutas());
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(esRutaValida);
    } catch (_error) {
      return [];
    }
  }

  function persistirRutas(lista) {
    try {
      global.localStorage.setItem(claveRutas(), JSON.stringify(lista));
      return { ok: true };
    } catch (_error) {
      return {
        ok: false,
        error: 'No se pudo guardar la ruta en el almacenamiento local.'
      };
    }
  }

  function leerMapaProgreso() {
    try {
      const raw = global.localStorage.getItem(claveProgreso());
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_error) {
      return {};
    }
  }

  function persistirMapaProgreso(mapa) {
    try {
      global.localStorage.setItem(claveProgreso(), JSON.stringify(mapa));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function obtenerCompletadas(rutaId) {
    if (!rutaId) return [];
    const mapa = leerMapaProgreso();
    const lista = mapa[String(rutaId)];
    if (Array.isArray(lista)) {
      return lista.map(String);
    }
    // Respaldo: buscar si la ruta guardada ya trae completadas
    const guardada = leerRutasGuardadas().find(function (r) {
      return r.id === rutaId;
    });
    return guardada && Array.isArray(guardada.completadas)
      ? guardada.completadas.map(String)
      : [];
  }

  function guardarCompletadas(rutaId, idsCompletadas) {
    if (!rutaId) return [];
    const unicos = Array.from(
      new Set((Array.isArray(idsCompletadas) ? idsCompletadas : []).map(String))
    );

    const mapa = leerMapaProgreso();
    mapa[String(rutaId)] = unicos;
    persistirMapaProgreso(mapa);

    // Sincronizar si esta ruta también está en rutas guardadas
    const rutas = leerRutasGuardadas();
    let cambio = false;
    const actualizadas = rutas.map(function (r) {
      if (r.id === rutaId) {
        cambio = true;
        return Object.assign({}, r, { completadas: unicos });
      }
      return r;
    });
    if (cambio) {
      persistirRutas(actualizadas);
    }

    return unicos;
  }

  function alternarParadaCompletada(rutaId, paradaId) {
    const actuales = obtenerCompletadas(rutaId);
    const idStr = String(paradaId || '');
    if (!idStr) return actuales;

    const existe = actuales.indexOf(idStr) !== -1;
    const siguientes = existe
      ? actuales.filter(function (id) {
          return id !== idStr;
        })
      : actuales.concat([idStr]);

    return guardarCompletadas(rutaId, siguientes);
  }

  function guardarRuta(ruta) {
    if (!esRutaValida(ruta)) {
      return { ok: false, error: 'La ruta no tiene paradas válidas para guardar.' };
    }

    const completadas = obtenerCompletadas(ruta.id);
    const registro = Object.assign({}, ruta, {
      completadas: completadas.length ? completadas : Array.isArray(ruta.completadas) ? ruta.completadas : [],
      guardadaEn: ruta.guardadaEn || new Date().toISOString()
    });

    const actuales = leerRutasGuardadas();
    const indiceExistente = actuales.findIndex(function (r) {
      return r.id === registro.id;
    });

    let lista;
    let actualizada = false;
    if (indiceExistente !== -1) {
      actualizada = true;
      lista = actuales.slice();
      lista[indiceExistente] = registro;
    } else {
      lista = [registro].concat(actuales).slice(0, limiteRutas());
    }

    const res = persistirRutas(lista);
    if (!res.ok) return res;

    guardarCompletadas(registro.id, registro.completadas);

    return {
      ok: true,
      ruta: registro,
      actualizada: actualizada,
      total: lista.length
    };
  }

  function obtenerRutaPorId(rutaId) {
    const rutas = leerRutasGuardadas();
    const encontrada = rutas.find(function (r) {
      return r.id === String(rutaId || '');
    });
    if (!encontrada) return null;
    return Object.assign({}, encontrada, {
      completadas: obtenerCompletadas(encontrada.id)
    });
  }

  function eliminarRutaGuardada(rutaId) {
    const idObjetivo = String(rutaId || '');
    const actuales = leerRutasGuardadas();
    let eliminada = null;

    const restantes = actuales.filter(function (r) {
      if (r.id === idObjetivo && !eliminada) {
        eliminada = r;
        return false;
      }
      return true;
    });

    if (!eliminada) {
      return { ok: false, eliminada: null };
    }

    const res = persistirRutas(restantes);
    if (!res.ok) return { ok: false, error: res.error, eliminada: null };

    const mapa = leerMapaProgreso();
    if (Object.prototype.hasOwnProperty.call(mapa, idObjetivo)) {
      delete mapa[idObjetivo];
      persistirMapaProgreso(mapa);
    }

    return { ok: true, eliminada: eliminada, total: restantes.length };
  }

  RVC.rutasStorage = Object.freeze({
    leerRutasGuardadas: leerRutasGuardadas,
    guardarRuta: guardarRuta,
    obtenerRutaPorId: obtenerRutaPorId,
    eliminarRutaGuardada: eliminarRutaGuardada,
    obtenerCompletadas: obtenerCompletadas,
    guardarCompletadas: guardarCompletadas,
    alternarParadaCompletada: alternarParadaCompletada
  });
})(window);
