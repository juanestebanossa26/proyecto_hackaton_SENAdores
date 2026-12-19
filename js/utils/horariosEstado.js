(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  // Convención interna: 0 = Lun, 1 = Mar, 2 = Mié, 3 = Jue, 4 = Vie, 5 = Sáb, 6 = Dom
  const NOMBRES_DIA_CORTO = Object.freeze(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
  const MAPA_DIAS = Object.freeze({
    lun: 0,
    lunes: 0,
    mar: 1,
    martes: 1,
    mie: 2,
    miercoles: 2,
    jue: 3,
    jueves: 3,
    vie: 4,
    viernes: 4,
    sab: 5,
    sabado: 5,
    dom: 6,
    domingo: 6
  });

  function normalizar(texto) {
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function convertirHoraAMinutos(horasStr, minutosStr, periodoStr) {
    let h = Number(horasStr);
    const m = Number(minutosStr || 0);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m > 59) {
      return null;
    }
    const periodo = String(periodoStr || '')
      .replace(/\./g, '')
      .replace(/\s+/g, '')
      .toLowerCase();

    if (periodo === 'pm' && h < 12) {
      h += 12;
    } else if (periodo === 'am' && h === 12) {
      h = 0;
    }
    return h * 60 + m;
  }

  function formatearMinutos12(minutos) {
    const norm = ((minutos % 1440) + 1440) % 1440;
    const h24 = Math.floor(norm / 60);
    const m = norm % 60;
    const periodo = h24 >= 12 ? 'p. m.' : 'a. m.';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + periodo;
  }

  function expandirRangoDias(inicio, fin) {
    const res = [];
    if (inicio <= fin) {
      for (let d = inicio; d <= fin; d += 1) res.push(d);
    } else {
      for (let d = inicio; d <= 6; d += 1) res.push(d);
      for (let d = 0; d <= fin; d += 1) res.push(d);
    }
    return res;
  }

  function parsearDiasDesdeTexto(textoNorm) {
    if (!textoNorm) return null;
    if (textoNorm.indexOf('todos los dias') !== -1 || textoNorm.indexOf('diario') !== -1) {
      return [0, 1, 2, 3, 4, 5, 6];
    }

    const dias = new Set();
    // Rangos tipo "lun-sab" o "mar–dom"
    const regexRango = /\b(lunes|lun|martes|mar|miercoles|mie|jueves|jue|viernes|vie|sabado|sab|domingo|dom)\s*[-–—a]\s*(lunes|lun|martes|mar|miercoles|mie|jueves|jue|viernes|vie|sabado|sab|domingo|dom)\b/g;
    let match;
    let encontroRango = false;
    while ((match = regexRango.exec(textoNorm)) !== null) {
      const a = MAPA_DIAS[match[1]];
      const b = MAPA_DIAS[match[2]];
      if (a !== undefined && b !== undefined) {
        encontroRango = true;
        expandirRangoDias(a, b).forEach(function (d) {
          dias.add(d);
        });
      }
    }

    // Días sueltos (ej. "lun, mie, vie" o "sab y dom")
    if (!encontroRango || textoNorm.indexOf(',') !== -1 || textoNorm.indexOf(' y ') !== -1) {
      const regexDia = /\b(lunes|lun|martes|mar|miercoles|mie|jueves|jue|viernes|vie|sabado|sab|domingo|dom)\b/g;
      while ((match = regexDia.exec(textoNorm)) !== null) {
        const d = MAPA_DIAS[match[1]];
        if (d !== undefined) dias.add(d);
      }
    }

    return dias.size ? Array.from(dias).sort(function (a, b) { return a - b; }) : null;
  }

  function parsearHorasDesdeTexto(textoNorm) {
    if (!textoNorm) return null;
    const regexHora = /(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?/g;
    const encontradas = [];
    let match;
    while ((match = regexHora.exec(textoNorm)) !== null) {
      // Exige que tenga minutos (:MM) o indicador am/pm para no confundir números sueltos
      if (match[2] === undefined && !match[3]) continue;
      const mins = convertirHoraAMinutos(match[1], match[2], match[3]);
      if (mins !== null) encontradas.push(mins);
      if (encontradas.length >= 2) break;
    }
    if (encontradas.length < 2) return null;
    return { abre: encontradas[0], cierra: encontradas[1] };
  }

  function extraerEstructuraHorario(item) {
    if (
      item &&
      Array.isArray(item.horarioDias) &&
      item.horarioDias.length &&
      item.horaAbre &&
      item.horaCierra
    ) {
      const pAbre = String(item.horaAbre).split(':');
      const pCierra = String(item.horaCierra).split(':');
      const abre = convertirHoraAMinutos(pAbre[0], pAbre[1], '');
      const cierra = convertirHoraAMinutos(pCierra[0], pCierra[1], '');
      if (abre !== null && cierra !== null) {
        return {
          dias: item.horarioDias.map(Number).filter(function (d) { return d >= 0 && d <= 6; }),
          abre: abre,
          cierra: cierra
        };
      }
    }

    const texto = typeof item === 'string' ? item : item && item.horario;
    const norm = normalizar(texto);
    if (!norm) return null;

    const horas = parsearHorasDesdeTexto(norm);
    if (!horas) return null;

    const dias = parsearDiasDesdeTexto(norm) || [0, 1, 2, 3, 4, 5, 6];
    return {
      dias: dias,
      abre: horas.abre,
      cierra: horas.cierra
    };
  }

  function evaluarEstadoHorario(item, fechaReferencia) {
    const estructura = extraerEstructuraHorario(item);
    if (!estructura || !estructura.dias.length) {
      return {
        conocido: false,
        abierto: null,
        etiqueta: 'Consultar horario',
        detalle: ''
      };
    }

    const esFechaValida =
      fechaReferencia &&
      Object.prototype.toString.call(fechaReferencia) === '[object Date]' &&
      !Number.isNaN(fechaReferencia.getTime());
    const ahora = esFechaValida ? fechaReferencia : new Date();
    // JS getDay(): 0=Dom..6=Sáb -> convertir a 0=Lun..6=Dom
    const diaHoy = (ahora.getDay() + 6) % 7;
    const diaAyer = (diaHoy + 6) % 7;
    const minsAhora = ahora.getHours() * 60 + ahora.getMinutes();

    const cruzaMedianoche = estructura.cierra < estructura.abre;
    const abreHoy = estructura.dias.indexOf(diaHoy) !== -1;
    const abrioAyer = estructura.dias.indexOf(diaAyer) !== -1;

    let abierto = false;
    if (!cruzaMedianoche) {
      abierto = abreHoy && minsAhora >= estructura.abre && minsAhora < estructura.cierra;
    } else {
      abierto =
        (abreHoy && minsAhora >= estructura.abre) ||
        (abrioAyer && minsAhora < estructura.cierra);
    }

    if (abierto) {
      return {
        conocido: true,
        abierto: true,
        etiqueta: 'Abierto ahora',
        detalle: 'Cierra ' + formatearMinutos12(estructura.cierra)
      };
    }

    // Buscar próxima apertura
    let detalle = '';
    if (abreHoy && minsAhora < estructura.abre) {
      detalle = 'Abre hoy ' + formatearMinutos12(estructura.abre);
    } else {
      for (let offset = 1; offset <= 7; offset += 1) {
        const sigDia = (diaHoy + offset) % 7;
        if (estructura.dias.indexOf(sigDia) !== -1) {
          detalle =
            'Abre ' +
            (offset === 1 ? 'mañana' : NOMBRES_DIA_CORTO[sigDia]) +
            ' ' +
            formatearMinutos12(estructura.abre);
          break;
        }
      }
    }

    return {
      conocido: true,
      abierto: false,
      etiqueta: 'Cerrado',
      detalle: detalle
    };
  }

  RVC.horariosEstado = Object.freeze({
    evaluarEstadoHorario: evaluarEstadoHorario,
    extraerEstructuraHorario: extraerEstructuraHorario,
    formatearMinutos12: formatearMinutos12
  });
})(window);
