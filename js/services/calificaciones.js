(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function claveStorage() {
    return (RVC.config && RVC.config.CALIFICACIONES_STORAGE_KEY) || 'calificacionesRVC';
  }

  function leerMapaVotos() {
    try {
      const raw = global.localStorage.getItem(claveStorage());
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_error) {
      return {};
    }
  }

  function persistirMapaVotos(mapa) {
    try {
      global.localStorage.setItem(claveStorage(), JSON.stringify(mapa));
      return { ok: true };
    } catch (_error) {
      return { ok: false, error: 'No se pudo guardar la calificación en este navegador.' };
    }
  }

  function sanitizarComentario(texto) {
    return String(texto || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
  }

  function obtenerMiVoto(lugarId) {
    const id = String(lugarId || '').trim();
    if (!id) return null;
    const mapa = leerMapaVotos();
    const voto = mapa[id];
    if (!voto || typeof voto !== 'object') return null;
    const estrellas = Number(voto.estrellas);
    if (!Number.isFinite(estrellas) || estrellas < 1 || estrellas > 5) return null;
    return {
      estrellas: Math.round(estrellas),
      comentario: sanitizarComentario(voto.comentario),
      actualizadoEn: voto.actualizadoEn || ''
    };
  }

  function obtenerResumen(lugar) {
    if (!lugar) {
      return { promedio: 0, totalVotos: 0, miVoto: null, tieneCalificacion: false };
    }

    const baseRating = Number(lugar.ratingBase);
    const baseVotos = Number(lugar.votosBase);
    const tieneBase =
      Number.isFinite(baseRating) &&
      baseRating > 0 &&
      Number.isFinite(baseVotos) &&
      baseVotos > 0;

    const miVoto = obtenerMiVoto(lugar.id);
    const sumaBase = tieneBase ? baseRating * baseVotos : 0;
    const countBase = tieneBase ? Math.round(baseVotos) : 0;
    const totalVotos = countBase + (miVoto ? 1 : 0);

    if (totalVotos === 0) {
      return {
        promedio: 0,
        totalVotos: 0,
        miVoto: null,
        tieneCalificacion: false
      };
    }

    const sumaTotal = sumaBase + (miVoto ? miVoto.estrellas : 0);
    const promedio = Number((sumaTotal / totalVotos).toFixed(1));

    return {
      promedio: promedio,
      totalVotos: totalVotos,
      miVoto: miVoto,
      tieneCalificacion: true
    };
  }

  function guardarCalificacion(lugarId, estrellas, comentario) {
    const id = String(lugarId || '').trim();
    const num = Math.round(Number(estrellas));
    if (!id || !Number.isFinite(num) || num < 1 || num > 5) {
      return { ok: false, error: 'Selecciona entre 1 y 5 estrellas.' };
    }

    const mapa = leerMapaVotos();
    const registro = {
      estrellas: num,
      comentario: sanitizarComentario(comentario),
      actualizadoEn: new Date().toISOString()
    };
    mapa[id] = registro;

    const res = persistirMapaVotos(mapa);
    if (!res.ok) return res;

    global.dispatchEvent(
      new CustomEvent('rvc:calificaciones-actualizadas', {
        detail: { lugarId: id, voto: registro }
      })
    );

    return { ok: true, lugarId: id, voto: registro };
  }

  function compararPorCalificacion(a, b) {
    const ra = obtenerResumen(a);
    const rb = obtenerResumen(b);
    if (rb.promedio !== ra.promedio) return rb.promedio - ra.promedio;
    return rb.totalVotos - ra.totalVotos;
  }

  function obtenerTopMunicipio(lugares, limite) {
    const max = Number(limite) || 3;
    return (Array.isArray(lugares) ? lugares : [])
      .filter(function (l) {
        return obtenerResumen(l).tieneCalificacion;
      })
      .slice()
      .sort(compararPorCalificacion)
      .slice(0, max);
  }

  RVC.calificaciones = Object.freeze({
    obtenerMiVoto: obtenerMiVoto,
    obtenerResumen: obtenerResumen,
    guardarCalificacion: guardarCalificacion,
    compararPorCalificacion: compararPorCalificacion,
    obtenerTopMunicipio: obtenerTopMunicipio
  });
})(window);
