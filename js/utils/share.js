(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function bytesABase64Url(bytes) {
    let binario = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binario += String.fromCharCode(bytes[i]);
    }
    return global
      .btoa(binario)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  function base64UrlABytes(texto) {
    const limpio = String(texto || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = limpio.length % 4 === 0 ? '' : '='.repeat(4 - (limpio.length % 4));
    const binario = global.atob(limpio + pad);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i += 1) {
      bytes[i] = binario.charCodeAt(i);
    }
    return bytes;
  }

  function codificarPayload(objeto) {
    const json = JSON.stringify(objeto);
    if (typeof TextEncoder !== 'undefined') {
      return bytesABase64Url(new TextEncoder().encode(json));
    }
    return global.btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  function decodificarPayload(cadena) {
    if (!cadena || typeof cadena !== 'string' || cadena.length > 12000) {
      return null;
    }
    try {
      let json;
      if (typeof TextDecoder !== 'undefined') {
        json = new TextDecoder().decode(base64UrlABytes(cadena));
      } else {
        const limpio = cadena.replace(/-/g, '+').replace(/_/g, '/');
        const pad = limpio.length % 4 === 0 ? '' : '='.repeat(4 - (limpio.length % 4));
        json = decodeURIComponent(escape(global.atob(limpio + pad)));
      }
      const parsed = JSON.parse(json);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (_error) {
      return null;
    }
  }

  function limpiarTextoCorto(valor, max) {
    return String(valor || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);
  }

  /**
   * Serializa de forma compacta una ruta para reconstruirla desde un enlace #ruta=...
   */
  function construirEnlaceCompartible(ruta) {
    if (!ruta || !Array.isArray(ruta.paradas) || !ruta.paradas.length) {
      return null;
    }

    const payload = {
      v: 1,
      m: limpiarTextoCorto(ruta.municipio || 'Cartago', 30),
      t: limpiarTextoCorto(ruta.titulo || 'Ruta compartida', 90),
      p: ruta.paradas.slice(0, 12).map(function (parada) {
        return {
          i: limpiarTextoCorto(parada.id, 48),
          n: limpiarTextoCorto(parada.nombre, 80),
          c: limpiarTextoCorto(parada.categoria, 50),
          b: limpiarTextoCorto(parada.barrio, 50),
          pr: Number(parada.precio) || 0,
          d: Number(parada.duracion) || 45,
          h: limpiarTextoCorto(parada.horaInicio || '', 12),
          hr: limpiarTextoCorto(parada.horario || '', 60),
          w: limpiarTextoCorto(parada.whatsapp || '', 20),
          la: Number(parada.lat),
          ln: Number(parada.lng),
          mo: limpiarTextoCorto(parada.motivo || '', 140)
        };
      })
    };

    const token = codificarPayload(payload);
    const base =
      global.location && global.location.href
        ? global.location.href.split('#')[0]
        : '';

    return base + '#ruta=' + token;
  }

  /**
   * Lee y valida una ruta desde window.location.hash si contiene #ruta=...
   */
  function leerRutaDesdeUrl() {
    const hash = (global.location && global.location.hash) || '';
    if (!hash || hash.indexOf('#ruta=') !== 0) {
      return null;
    }

    const token = hash.slice('#ruta='.length).trim();
    const data = decodificarPayload(token);
    if (!data || !Array.isArray(data.p) || data.p.length === 0) {
      return null;
    }

    const municipioCfg =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(data.m)
        : { id: 'Cartago', nombre: 'Cartago', lat: 4.7464, lng: -75.9117 };

    const paradas = data.p
      .slice(0, 12)
      .map(function (item, idx) {
        const nombre = limpiarTextoCorto(item && item.n, 80);
        if (!nombre) return null;
        const lat = Number(item.la);
        const lng = Number(item.ln);
        return {
          id: limpiarTextoCorto(item.i, 48) || 'compartida-' + (idx + 1),
          municipio: municipioCfg.id,
          nombre: nombre,
          categoria: limpiarTextoCorto(item.c, 50) || 'Comercio local',
          barrio: limpiarTextoCorto(item.b, 50) || municipioCfg.nombre,
          precio: Number.isFinite(Number(item.pr)) && Number(item.pr) >= 0 ? Math.round(Number(item.pr)) : 0,
          duracion: Number.isFinite(Number(item.d)) && Number(item.d) > 0 ? Math.round(Number(item.d)) : 45,
          horaInicio: limpiarTextoCorto(item.h, 12) || '',
          horario: limpiarTextoCorto(item.hr, 60) || 'Horario por confirmar',
          whatsapp: String(item.w || '').replace(/\D/g, '').slice(0, 15),
          lat: Number.isFinite(lat) ? lat : municipioCfg.lat,
          lng: Number.isFinite(lng) ? lng : municipioCfg.lng,
          motivo: limpiarTextoCorto(item.mo, 140) || 'Parada recomendada en la ruta compartida.'
        };
      })
      .filter(Boolean);

    if (!paradas.length) {
      return null;
    }

    // Hash determinista FNV-1a sobre todo el token para evitar colisiones de ID entre rutas compartidas
    let hash1 = 2166136261;
    let hash2 = 2166136261;
    for (let i = 0; i < token.length; i += 1) {
      const code = token.charCodeAt(i);
      hash1 = Math.imul(hash1 ^ code, 16777619) >>> 0;
      hash2 = Math.imul(hash2 ^ (code + i), 16777619) >>> 0;
    }
    const idHash = hash1.toString(36) + hash2.toString(36);

    return {
      id: 'ruta-compartida-' + idHash,
      titulo: limpiarTextoCorto(data.t, 90) || 'Ruta compartida en ' + municipioCfg.nombre,
      municipio: municipioCfg.id,
      municipioNombre: municipioCfg.nombre,
      paradas: paradas,
      esCompartida: true
    };
  }

  function construirTextoWhatsApp(ruta, enlace) {
    const dom = RVC.dom;
    const municipioNombre = ruta.municipioNombre || ruta.municipio || 'Cartago';
    const lineas = [
      'Hola! Te comparto mi recorrido en Ruta Viva (' + municipioNombre + '):',
      ''
    ];

    let totalCosto = 0;
    ruta.paradas.forEach(function (parada, idx) {
      const precio = Number(parada.precio) || 0;
      totalCosto += precio;
      const hora = parada.horaInicio ? '[' + parada.horaInicio + '] ' : '';
      const costoTxt = dom ? dom.formatearCOP(precio) : '$' + precio;
      lineas.push(
        idx + 1 + '. ' + hora + parada.nombre + ' (' + parada.barrio + ' · ' + costoTxt + ')'
      );
    });

    lineas.push('');
    lineas.push(
      'Inversión local estimada: ' +
        (dom ? dom.formatearCOP(totalCosto) : '$' + totalCosto + ' COP')
    );

    if (enlace && /^https?:\/\//i.test(enlace)) {
      lineas.push('');
      lineas.push('Abre el mapa y el checklist aquí:');
      lineas.push(enlace);
    }

    return lineas.join('\n');
  }

  function construirUrlCompartirWhatsApp(ruta) {
    const enlace = construirEnlaceCompartible(ruta);
    const texto = construirTextoWhatsApp(ruta, enlace);
    return 'https://wa.me/?text=' + encodeURIComponent(texto);
  }

  function copiarTextoSeguro(texto) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(texto).then(
        function () {
          return true;
        },
        function () {
          return copiarConTextarea(texto);
        }
      );
    }
    return Promise.resolve(copiarConTextarea(texto));
  }

  function copiarConTextarea(texto) {
    try {
      const area = document.createElement('textarea');
      area.value = texto;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return Boolean(ok);
    } catch (_error) {
      return false;
    }
  }

  function compartirNativoOCopiar(ruta) {
    const enlace = construirEnlaceCompartible(ruta);
    if (!enlace) {
      return Promise.resolve({ ok: false, metodo: 'ninguno' });
    }

    const texto = construirTextoWhatsApp(ruta, enlace);

    if (
      global.navigator &&
      typeof global.navigator.share === 'function' &&
      /^https?:\/\//i.test(enlace)
    ) {
      return global.navigator
        .share({
          title: ruta.titulo || 'Ruta Viva',
          text: texto,
          url: enlace
        })
        .then(function () {
          return { ok: true, metodo: 'nativo', enlace: enlace };
        })
        .catch(function (err) {
          if (err && err.name === 'AbortError') {
            return { ok: false, cancelado: true, metodo: 'nativo' };
          }
          return copiarTextoSeguro(enlace).then(function (ok) {
            return { ok: ok, metodo: 'portapapeles', enlace: enlace };
          });
        });
    }

    return copiarTextoSeguro(enlace).then(function (ok) {
      return { ok: ok, metodo: 'portapapeles', enlace: enlace };
    });
  }

  RVC.share = Object.freeze({
    construirEnlaceCompartible: construirEnlaceCompartible,
    leerRutaDesdeUrl: leerRutaDesdeUrl,
    construirTextoWhatsApp: construirTextoWhatsApp,
    construirUrlCompartirWhatsApp: construirUrlCompartirWhatsApp,
    compartirNativoOCopiar: compartirNativoOCopiar
  });
})(window);
