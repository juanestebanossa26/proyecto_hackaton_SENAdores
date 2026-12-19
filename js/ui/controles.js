(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function inicializarSliders() {
    const tiempoInput = document.getElementById('tiempo');
    const tiempoValor = document.getElementById('tiempoValor');
    const rango = document.getElementById('presupuestoRango');
    const presupuestoHidden = document.getElementById('presupuesto');
    const presupuestoValor = document.getElementById('presupuestoValor');

    if (tiempoInput && tiempoValor) {
      const actualizarTiempo = function () {
        const mins = Number(tiempoInput.value);
        const horas = mins / 60;
        if (horas === 1) {
          tiempoValor.textContent = '1 hora';
        } else if (horas === 8) {
          tiempoValor.textContent = 'Día completo (8 h)';
        } else {
          tiempoValor.textContent = horas + ' horas';
        }
      };

      tiempoInput.addEventListener('input', actualizarTiempo);
      actualizarTiempo();
    }

    if (rango && presupuestoHidden && presupuestoValor) {
      const actualizarPresupuesto = function () {
        const monto = Number(rango.value);
        let nivel = 'alto';
        let etiqueta = 'Alto';

        if (monto <= 40000) {
          nivel = 'economico';
          etiqueta = 'Económico';
        } else if (monto <= 100000) {
          nivel = 'moderado';
          etiqueta = 'Moderado';
        }

        presupuestoHidden.value = nivel;
        presupuestoValor.textContent = '$' + monto.toLocaleString('es-CO') + ' · ' + etiqueta;
      };

      rango.addEventListener('input', actualizarPresupuesto);
      actualizarPresupuesto();
    }
  }

  function sincronizarNavegacionVistas() {
    // Sincroniza únicamente las pestañas principales (navbar + selector principal),
    // sin interferir con sub-pestañas internas (Modo IA/Personalizada o Tabla/Recomendados).
    const triggersPrincipales = document.querySelectorAll(
      '#navbarContenido [data-bs-toggle="pill"][data-bs-target], .rvc-view-tabs [data-bs-toggle="pill"][data-bs-target]'
    );
    const navbarCollapse = document.getElementById('navbarContenido');

    triggersPrincipales.forEach(function (trigger) {
      trigger.addEventListener('shown.bs.tab', function (event) {
        const destino = event.target.getAttribute('data-bs-target');
        if (!destino) return;

        triggersPrincipales.forEach(function (otro) {
          const coincide = otro.getAttribute('data-bs-target') === destino;
          otro.classList.toggle('active', coincide);
          otro.setAttribute('aria-selected', coincide ? 'true' : 'false');
        });

        if (
          navbarCollapse &&
          navbarCollapse.classList.contains('show') &&
          global.bootstrap &&
          global.bootstrap.Collapse
        ) {
          const instancia = global.bootstrap.Collapse.getOrCreateInstance(navbarCollapse);
          instancia.hide();
        }

        global.dispatchEvent(new CustomEvent('rvc:vista-cambiada', { detail: { vista: destino } }));
      });
    });
  }

  function inicializarResumenIntereses() {
    const checks = document.querySelectorAll('input[name="interes"]');
    const resumen = document.getElementById('interesesResumen');
    if (!checks.length || !resumen) return;

    const total = checks.length;
    const actualizar = function () {
      let activos = 0;
      checks.forEach(function (c) {
        if (c.checked) activos += 1;
      });
      resumen.textContent = activos === 0 ? 'Ninguno' : activos + ' de ' + total;
      resumen.classList.toggle('is-vacio', activos === 0);
    };

    checks.forEach(function (c) {
      c.addEventListener('change', actualizar);
    });
    actualizar();
  }

  function init() {
    inicializarSliders();
    inicializarResumenIntereses();
    sincronizarNavegacionVistas();
  }

  RVC.controles = Object.freeze({ init: init });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
