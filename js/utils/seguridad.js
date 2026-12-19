(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const MAX_INTENTOS = 3;
  const BLOQUEO_MS = 30000;
  const intentosPorNegocio = Object.create(null);

  // Implementación compacta SHA-256 en JS puro como respaldo cuando crypto.subtle no existe (ej. file://)
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }

    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;

    let hash = [];
    const k = [];
    let primeCounter = 0;

    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate += 1) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        primeCounter += 1;
      }
    }

    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i += 1) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);

      for (let i = 0; i < 64; i += 1) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];

        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (let i = 0; i < 8; i += 1) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (let i = 0; i < 8; i += 1) {
      for (let j = 3; j + 1; j -= 1) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }

  function generarSalt() {
    const bytes = new Uint8Array(12);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return Array.prototype.map
      .call(bytes, function (b) {
        return b.toString(16).padStart(2, '0');
      })
      .join('');
  }

  function sha256Hex(texto) {
    const str = String(texto || '');
    if (
      global.crypto &&
      global.crypto.subtle &&
      typeof global.crypto.subtle.digest === 'function' &&
      typeof TextEncoder !== 'undefined'
    ) {
      const datos = new TextEncoder().encode(str);
      return global.crypto.subtle
        .digest('SHA-256', datos)
        .then(function (buf) {
          return Array.prototype.map
            .call(new Uint8Array(buf), function (b) {
              return b.toString(16).padStart(2, '0');
            })
            .join('');
        })
        .catch(function () {
          return sha256Fallback(unescape(encodeURIComponent(str)));
        });
    }
    return Promise.resolve(sha256Fallback(unescape(encodeURIComponent(str))));
  }

  function comparacionSegura(a, b) {
    const strA = String(a || '');
    const strB = String(b || '');
    if (strA.length !== strB.length) return false;
    let diff = 0;
    for (let i = 0; i < strA.length; i += 1) {
      diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
    }
    return diff === 0;
  }

  function crearHashPin(pin) {
    const pinLimpio = String(pin || '').trim();
    const salt = generarSalt();
    return sha256Hex(salt + ':' + pinLimpio + ':rvc-v1').then(function (hash) {
      return { pinSalt: salt, pinHash: hash };
    });
  }

  function verificarPin(pin, pinSalt, pinHashEsperado) {
    if (!pinSalt || !pinHashEsperado) {
      return Promise.resolve(false);
    }
    const pinLimpio = String(pin || '').trim();
    return sha256Hex(pinSalt + ':' + pinLimpio + ':rvc-v1').then(function (hashCalculado) {
      return comparacionSegura(hashCalculado, pinHashEsperado);
    });
  }

  function obtenerBloqueoRestanteSeg(idNegocio) {
    const registro = intentosPorNegocio[String(idNegocio || '')];
    if (!registro || !registro.bloqueadoHasta) return 0;
    const restante = Math.ceil((registro.bloqueadoHasta - Date.now()) / 1000);
    if (restante <= 0) {
      delete intentosPorNegocio[String(idNegocio || '')];
      return 0;
    }
    return restante;
  }

  function registrarIntentoFallido(idNegocio) {
    const clave = String(idNegocio || '');
    const actual = intentosPorNegocio[clave] || { fallos: 0, bloqueadoHasta: 0 };
    actual.fallos += 1;
    if (actual.fallos >= MAX_INTENTOS) {
      actual.bloqueadoHasta = Date.now() + BLOQUEO_MS;
    }
    intentosPorNegocio[clave] = actual;
    return {
      fallos: actual.fallos,
      restantes: Math.max(0, MAX_INTENTOS - actual.fallos),
      bloqueadoSeg: actual.bloqueadoHasta ? Math.ceil(BLOQUEO_MS / 1000) : 0
    };
  }

  function limpiarIntentos(idNegocio) {
    delete intentosPorNegocio[String(idNegocio || '')];
  }

  RVC.seguridad = Object.freeze({
    crearHashPin: crearHashPin,
    verificarPin: verificarPin,
    obtenerBloqueoRestanteSeg: obtenerBloqueoRestanteSeg,
    registrarIntentoFallido: registrarIntentoFallido,
    limpiarIntentos: limpiarIntentos,
    MAX_INTENTOS: MAX_INTENTOS
  });
})(window);
