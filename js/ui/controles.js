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
    const triggers = document.querySelectorAll('[data-bs-toggle="pill"][data-bs-target]');
    const navbarCollapse = document.getElementById('navbarContenido');

    triggers.forEach(function (trigger) {
      trigger.addEventListener('shown.bs.tab', function (event) {
        const destino = event.target.getAttribute('data-bs-target');
        if (!destino) return;

        triggers.forEach(function (otro) {
          const coincide = otro.getAttribute('data-bs-target') === destino;
          otro.classList.toggle('active', coincide);
          otro.setAttribute('aria-selected', coincide ? 'true' : 'false');
        });

        // Cierra el menú colapsable en móvil al cambiar de vista
        if (
          navbarCollapse &&
          navbarCollapse.classList.contains('show') &&
          global.bootstrap &&
          global.bootstrap.Collapse
        ) {
          const instancia = global.bootstrap.Collapse.getOrCreateInstance(navbarCollapse);
          instancia.hide();
        }

        // Notifica cambio de vista (útil para que Leaflet ajuste el tamaño del mapa si existe)
        global.dispatchEvent(new CustomEvent('rvc:vista-cambiada', { detail: { vista: destino } }));
      });
    });
  }

  function init() {
    inicializarSliders();
    sincronizarNavegacionVistas();
  }

  RVC.controles = Object.freeze({ init: init });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
