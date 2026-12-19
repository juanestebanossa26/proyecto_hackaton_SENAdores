(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function obtenerClaveStorage() {
    return (RVC.config && RVC.config.STORAGE_KEY) || 'negociosCartago';
  }

  function obtenerMunicipioInfo(valor) {
    if (RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function') {
      return RVC.config.obtenerMunicipioConfig(valor);
    }
    return { id: 'Cartago', nombre: 'Cartago' };
  }

  function esObjetoNegocioValido(item) {
    return (
      Boolean(item) &&
      typeof item === 'object' &&
      !Array.isArray(item) &&
      typeof item.nombre === 'string' &&
      item.nombre.trim().length > 0
    );
  }

  function sanitizarUrlMedia(url) {
    const str = String(url || '').trim();
    if (!str) return '';
    if (/^https:\/\//i.test(str)) return str;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(str)) return str;
    if (/^data:application\/pdf;base64,/i.test(str)) return str;
    return '';
  }

  function normalizarRegistro(item, esManual) {
    const precio =
      item.precio !== undefined
        ? item.precio
        : item.precioPromedio !== undefined
          ? item.precioPromedio
          : item.precioEstimado;
    const duracion =
      item.duracion !== undefined
        ? item.duracion
        : item.duracionMin !== undefined
          ? item.duracionMin
          : item.duracionMinutos;
    const lat = Number(item.lat);
    const lng = Number(item.lng);
    const municipioCfg = obtenerMunicipioInfo(item.municipio || 'Cartago');

    return {
      id: item.id !== undefined && item.id !== null ? String(item.id) : '',
      municipio: municipioCfg.id,
      municipioNombre: municipioCfg.nombre,
      nombre: String(item.nombre || '').trim(),
      categoria: String(item.categoria || 'Comercio local').trim(),
      barrio: String(item.barrio || item.direccion || municipioCfg.nombre).trim(),
      precio: Number.isFinite(Number(precio)) ? Number(precio) : null,
      duracion: Number.isFinite(Number(duracion)) ? Number(duracion) : null,
      horario: String(item.horario || 'Horario por confirmar').trim(),
      whatsapp: String(item.whatsapp || item.telefono || '').trim(),
      descripcion: String(item.descripcion || '').trim(),
      foto: sanitizarUrlMedia(item.foto),
      menu: String(item.menu || '').trim(),
      menuArchivoNombre: String(item.menuArchivoNombre || '').trim(),
      menuArchivoData: sanitizarUrlMedia(item.menuArchivoData),
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
      esManual: Boolean(esManual || item.esPropio || item.manual),
      protegidoConPin: Boolean(item.pinHash && item.pinSalt)
    };
  }

  function leerNegociosLocales() {
    try {
      const raw = global.localStorage.getItem(obtenerClaveStorage());
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(esObjetoNegocioValido);
    } catch (_error) {
      return [];
    }
  }

  function persistirNegociosLocales(lista) {
    try {
      global.localStorage.setItem(obtenerClaveStorage(), JSON.stringify(lista));
      return { ok: true };
    } catch (_error) {
      return {
        ok: false,
        error: 'No se pudo guardar en el almacenamiento local (espacio lleno o bloqueado).'
      };
    }
  }

  function guardarNegocioLocal(negocio) {
    const actuales = leerNegociosLocales();
    const actualizados = actuales.concat([negocio]);
    const resultado = persistirNegociosLocales(actualizados);
    if (!resultado.ok) {
      return resultado;
    }
    return { ok: true, negocio: negocio, totalLocales: actualizados.length };
  }

  function eliminarNegocioLocal(idNegocio) {
    const idObjetivo = String(idNegocio || '');
    if (!idObjetivo) {
      return { ok: false, eliminado: null };
    }

    const actuales = leerNegociosLocales();
    let eliminado = null;
    const restantes = actuales.filter(function (item) {
      const coincide = String(item.id || '') === idObjetivo;
      if (coincide && !eliminado) {
        eliminado = item;
        return false;
      }
      return true;
    });

    if (!eliminado) {
      return { ok: false, eliminado: null };
    }

    const resultado = persistirNegociosLocales(restantes);
    if (!resultado.ok) {
      return { ok: false, error: resultado.error, eliminado: null };
    }

    return { ok: true, eliminado: eliminado, totalLocales: restantes.length };
  }

  function obtenerClaveDeduplicacion(item) {
    if (item.id !== undefined && item.id !== null && String(item.id).trim() !== '') {
      return 'id:' + String(item.id).trim();
    }
    return (
      'nb:' +
      String(item.nombre || '').trim().toLowerCase() +
      '|' +
      String(item.barrio || '').trim().toLowerCase()
    );
  }

  function obtenerDirectorioNegocios(municipioFiltro) {
    const locales = leerNegociosLocales();
    const idsLocales = new Set(
      locales
        .map(function (item) {
          return item.id !== undefined && item.id !== null ? String(item.id) : '';
        })
        .filter(Boolean)
    );

    let lugaresExternos = null;
    if (typeof global.obtenerLugares === 'function') {
      try {
        const respuesta = global.obtenerLugares();
        if (Array.isArray(respuesta)) {
          lugaresExternos = respuesta.filter(esObjetoNegocioValido);
        }
      } catch (_error) {
        lugaresExternos = null;
      }
    }

    const vistos = new Set();
    const combinados = [];

    locales
      .slice()
      .reverse()
      .forEach(function (item) {
        const clave = obtenerClaveDeduplicacion(item);
        if (!vistos.has(clave)) {
          vistos.add(clave);
          combinados.push(normalizarRegistro(item, true));
        }
      });

    if (Array.isArray(lugaresExternos)) {
      lugaresExternos.forEach(function (item) {
        const clave = obtenerClaveDeduplicacion(item);
        if (!vistos.has(clave)) {
          vistos.add(clave);
          const esManual = idsLocales.has(String(item.id || '')) || Boolean(item.esPropio);
          combinados.push(normalizarRegistro(item, esManual));
        }
      });
    }

    const filtrar =
      municipioFiltro && String(municipioFiltro).toLowerCase() !== 'todos';
    const objetivoId = filtrar ? obtenerMunicipioInfo(municipioFiltro).id : null;

    const filtrados = filtrar
      ? combinados.filter(function (item) {
          return item.municipio === objetivoId;
        })
      : combinados;

    const totalManuales = filtrados.filter(function (item) {
      return item.esManual;
    }).length;

    return {
      negocios: filtrados,
      total: filtrados.length,
      totalManuales: totalManuales
    };
  }

  function obtenerCredencialesNegocio(idNegocio) {
    const idObjetivo = String(idNegocio || '');
    if (!idObjetivo) return null;
    const locales = leerNegociosLocales();
    const encontrado = locales.find(function (item) {
      return String(item.id || '') === idObjetivo;
    });
    if (!encontrado) return null;
    return {
      id: String(encontrado.id),
      nombre: String(encontrado.nombre || '').trim(),
      pinSalt: typeof encontrado.pinSalt === 'string' ? encontrado.pinSalt : '',
      pinHash: typeof encontrado.pinHash === 'string' ? encontrado.pinHash : '',
      protegidoConPin: Boolean(encontrado.pinHash && encontrado.pinSalt)
    };
  }

  RVC.storage = Object.freeze({
    leerNegociosLocales: leerNegociosLocales,
    guardarNegocioLocal: guardarNegocioLocal,
    eliminarNegocioLocal: eliminarNegocioLocal,
    obtenerCredencialesNegocio: obtenerCredencialesNegocio,
    obtenerDirectorioNegocios: obtenerDirectorioNegocios
  });
})(window);
