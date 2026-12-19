(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const DIAS = Object.freeze(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
  const PRESETS = Object.freeze({
    'lun-vie': [0, 1, 2, 3, 4],
    'lun-sab': [0, 1, 2, 3, 4, 5],
    todos: [0, 1, 2, 3, 4, 5, 6],
    finde: [5, 6]
  });

  function formatearDias(indices) {
    const unicos = Array.from(new Set(indices))
      .filter(function (n) {
        return n >= 0 && n <= 6;
      })
      .sort(function (a, b) {
        return a - b;
      });

    if (!unicos.length) return '';
    if (unicos.length === 7) return 'Todos los días';

    const rangos = [];
    let inicio = unicos[0];
    let fin = unicos[0];

    for (let i = 1; i < unicos.length; i += 1) {
      if (unicos[i] === fin + 1) {
        fin = unicos[i];
      } else {
        rangos.push([inicio, fin]);
        inicio = unicos[i];
        fin = unicos[i];
      }
    }
    rangos.push([inicio, fin]);

    return rangos
      .map(function (r) {
        if (r[0] === r[1]) return DIAS[r[0]];
        if (r[1] === r[0] + 1) return DIAS[r[0]] + ' y ' + DIAS[r[1]];
        return DIAS[r[0]] + '–' + DIAS[r[1]];
      })
      .join(', ');
  }

  function formatearHora12(valor24) {
    const partes = String(valor24 || '').split(':');
    if (partes.length < 2) return valor24 || '';
    const h = Number(partes[0]);
    const m = Number(partes[1]);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return valor24 || '';
    const periodo = h >= 12 ? 'p. m.' : 'a. m.';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + periodo;
  }

  function obtenerDiasSeleccionados(contenedor) {
    if (!contenedor) return [];
    const botones = contenedor.querySelectorAll('button[data-dia].is-active');
    return Array.prototype.map.call(botones, function (btn) {
      return Number(btn.dataset.dia);
    });
  }

  function aplicarDias(contenedor, indices) {
    if (!contenedor) return;
    const set = new Set(indices);
    contenedor.querySelectorAll('button[data-dia]').forEach(function (btn) {
      const activo = set.has(Number(btn.dataset.dia));
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });
  }

  function actualizarResumenHorario() {
    const contenedorDias = document.getElementById('negDiasSelector');
    const horaAbre = document.getElementById('negHoraAbre');
    const horaCierra = document.getElementById('negHoraCierra');
    const inputHorario = document.getElementById('negHorario');
    if (!contenedorDias || !horaAbre || !horaCierra || !inputHorario) return;

    const dias = obtenerDiasSeleccionados(contenedorDias);
    const textoDias = formatearDias(dias);
    const abre = horaAbre.value;
    const cierra = horaCierra.value;

    if (!textoDias || !abre || !cierra) {
      inputHorario.value = '';
      return;
    }

    inputHorario.value = textoDias + ' ' + formatearHora12(abre) + ' – ' + formatearHora12(cierra);
    inputHorario.classList.remove('is-invalid');
    inputHorario.removeAttribute('aria-invalid');
  }

  function reiniciar() {
    const contenedorDias = document.getElementById('negDiasSelector');
    const horaAbre = document.getElementById('negHoraAbre');
    const horaCierra = document.getElementById('negHoraCierra');

    if (contenedorDias) {
      aplicarDias(contenedorDias, PRESETS['lun-sab']);
    }
    if (horaAbre) horaAbre.value = '09:00';
    if (horaCierra) horaCierra.value = '17:00';
    actualizarResumenHorario();
  }

  function init() {
    const contenedorDias = document.getElementById('negDiasSelector');
    const contenedorPresets = document.getElementById('negHorarioPresets');
    const horaAbre = document.getElementById('negHoraAbre');
    const horaCierra = document.getElementById('negHoraCierra');

    if (!contenedorDias) return;

    contenedorDias.addEventListener('click', function (event) {
      const btn = event.target.closest('button[data-dia]');
      if (!btn) return;
      const activo = !btn.classList.contains('is-active');
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
      actualizarResumenHorario();
    });

    if (contenedorPresets) {
      contenedorPresets.addEventListener('click', function (event) {
        const btn = event.target.closest('button[data-preset]');
        if (!btn) return;
        const diasPreset = PRESETS[btn.dataset.preset];
        if (diasPreset) {
          aplicarDias(contenedorDias, diasPreset);
          actualizarResumenHorario();
        }
      });
    }

    if (horaAbre) horaAbre.addEventListener('change', actualizarResumenHorario);
    if (horaCierra) horaCierra.addEventListener('change', actualizarResumenHorario);

    reiniciar();
  }

  function obtenerEstado() {
    const contenedorDias = document.getElementById('negDiasSelector');
    const horaAbre = document.getElementById('negHoraAbre');
    const horaCierra = document.getElementById('negHoraCierra');
    return {
      dias: obtenerDiasSeleccionados(contenedorDias),
      horaAbre: horaAbre ? horaAbre.value : '',
      horaCierra: horaCierra ? horaCierra.value : ''
    };
  }

  function establecerEstado(negocio) {
    const contenedorDias = document.getElementById('negDiasSelector');
    const horaAbre = document.getElementById('negHoraAbre');
    const horaCierra = document.getElementById('negHoraCierra');
    const inputHorario = document.getElementById('negHorario');
    if (!contenedorDias) return;

    if (
      negocio &&
      Array.isArray(negocio.horarioDias) &&
      negocio.horarioDias.length &&
      negocio.horaAbre &&
      negocio.horaCierra
    ) {
      aplicarDias(contenedorDias, negocio.horarioDias.map(Number));
      if (horaAbre) horaAbre.value = negocio.horaAbre;
      if (horaCierra) horaCierra.value = negocio.horaCierra;
      actualizarResumenHorario();
      return;
    }

    if (
      negocio &&
      RVC.horariosEstado &&
      typeof RVC.horariosEstado.extraerEstructuraHorario === 'function'
    ) {
      const est = RVC.horariosEstado.extraerEstructuraHorario(negocio);
      if (est && est.dias.length) {
        const pad2 = function (n) { return String(n).padStart(2, '0'); };
        aplicarDias(contenedorDias, est.dias);
        if (horaAbre) {
          horaAbre.value = pad2(Math.floor(est.abre / 60)) + ':' + pad2(est.abre % 60);
        }
        if (horaCierra) {
          horaCierra.value = pad2(Math.floor(est.cierra / 60)) + ':' + pad2(est.cierra % 60);
        }
        actualizarResumenHorario();
        return;
      }
    }

    reiniciar();
    if (inputHorario && negocio && negocio.horario) {
      inputHorario.value = negocio.horario;
    }
  }

  RVC.horario = Object.freeze({
    init: init,
    reiniciar: reiniciar,
    establecerEstado: establecerEstado,
    obtenerEstado: obtenerEstado,
    actualizarResumenHorario: actualizarResumenHorario,
    formatearDias: formatearDias
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
