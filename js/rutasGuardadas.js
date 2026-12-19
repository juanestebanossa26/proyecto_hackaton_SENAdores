(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function formatearFechaCorta(iso) {
    if (!iso) return '';
    try {
      const fecha = new Date(iso);
      if (Number.isNaN(fecha.getTime())) return '';
      return fecha.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (_error) {
      return '';
    }
  }

  function actualizarContadores(total) {
    const badges = document.querySelectorAll('[data-contador-rutas]');
    badges.forEach(function (badge) {
      badge.textContent = String(total);
      badge.classList.toggle('d-none', total === 0);
    });
  }

  function activarPestanaGenerador() {
    const tabBtn = document.getElementById('tab-btn-generador');
    if (tabBtn && global.bootstrap && global.bootstrap.Tab) {
      global.bootstrap.Tab.getOrCreateInstance(tabBtn).show();
    } else if (tabBtn) {
      tabBtn.click();
    }
  }

  function crearTarjetaRutaGuardada(ruta) {
    const dom = RVC.dom;
    const completadas =
      RVC.rutasStorage && typeof RVC.rutasStorage.obtenerCompletadas === 'function'
        ? RVC.rutasStorage.obtenerCompletadas(ruta.id)
        : [];
    const totalParadas = ruta.paradas.length;
    const porcentaje =
      totalParadas > 0 ? Math.round((completadas.length / totalParadas) * 100) : 0;

    const card = dom.crearElemento('article', {
      className: 'negocio-card ruta-guardada-card',
      dataset: { rutaId: ruta.id }
    });

    const header = dom.crearElemento('div', { className: 'negocio-card-header' });
    header.appendChild(
      dom.crearElemento('h4', {
        className: 'negocio-nombre',
        text: ruta.titulo || 'Ruta en ' + (ruta.municipioNombre || ruta.municipio)
      })
    );

    const badges = dom.crearElemento('div', { className: 'negocio-badges' });
    badges.appendChild(
      dom.crearElemento('span', {
        className: 'badge-categoria',
        text: ruta.municipioNombre || ruta.municipio || 'Cartago'
      })
    );
    badges.appendChild(
      dom.crearElemento('span', {
        className: 'badge-propio',
        text: completadas.length + '/' + totalParadas + ' visitadas (' + porcentaje + '%)'
      })
    );
    header.appendChild(badges);
    card.appendChild(header);

    // Barra de progreso mini
    const barraWrap = dom.crearElemento('div', {
      className: 'progress rvc-progress rvc-progress-sm mb-2'
    });
    const barra = dom.crearElemento('div', { className: 'progress-bar rvc-progress-bar' });
    barra.style.width = porcentaje + '%';
    barraWrap.appendChild(barra);
    card.appendChild(barraWrap);

    // Metadatos
    const meta = dom.crearElemento('div', { className: 'negocio-meta' });
    const fechaTxt = formatearFechaCorta(ruta.guardadaEn || ruta.creadaEn);
    const itemsMeta = [
      'Paradas: ' + totalParadas,
      'Inversión est.: ' + dom.formatearCOP(ruta.inversionTotal),
      'Duración: ' + dom.formatearDuracion(ruta.duracionTotalMin)
    ];
    if (fechaTxt) {
      itemsMeta.push('Guardada: ' + fechaTxt);
    }
    itemsMeta.forEach(function (txt) {
      meta.appendChild(dom.crearElemento('span', { className: 'negocio-meta-item', text: txt }));
    });
    card.appendChild(meta);

    // Lista resumida de nombres de paradas
    const resumenParadas = dom.crearElemento('p', {
      className: 'small text-muted mb-2',
      text: ruta.paradas
        .map(function (p, i) {
          return i + 1 + '. ' + p.nombre;
        })
        .join(' · ')
    });
    card.appendChild(resumenParadas);

    // Acciones
    const acciones = dom.crearElemento('div', { className: 'negocio-acciones' });
    acciones.appendChild(
      dom.crearElemento('button', {
        className: 'btn btn-sm rvc-btn-terracota',
        text: 'Abrir en mapa y checklist',
        attrs: { type: 'button' },
        dataset: { action: 'abrir-ruta', id: ruta.id }
      })
    );
    acciones.appendChild(
      dom.crearElemento('button', {
        className: 'btn btn-sm rvc-btn-whatsapp',
        text: 'Compartir enlace',
        attrs: { type: 'button' },
        dataset: { action: 'compartir-ruta', id: ruta.id }
      })
    );
    acciones.appendChild(
      dom.crearElemento('button', {
        className: 'btn btn-sm btn-outline-danger',
        text: 'Eliminar',
        attrs: { type: 'button' },
        dataset: { action: 'eliminar-ruta', id: ruta.id }
      })
    );

    card.appendChild(acciones);
    return card;
  }

  function renderizarRutasGuardadas() {
    const contenedor = document.getElementById('listaRutasGuardadas');
    if (!contenedor || !RVC.dom || !RVC.rutasStorage) return;

    const rutas = RVC.rutasStorage.leerRutasGuardadas();
    actualizarContadores(rutas.length);
    RVC.dom.limpiarContenedor(contenedor);

    if (!rutas.length) {
      const vacio = RVC.dom.crearElemento('div', { className: 'negocio-vacio' });
      vacio.appendChild(
        RVC.dom.crearElemento('p', {
          className: 'fw-semibold mb-1',
          text: 'Todavía no tienes rutas guardadas.'
        })
      );
      vacio.appendChild(
        RVC.dom.crearElemento('p', {
          className: 'small text-muted mb-0',
          text: 'Genera un recorrido en «Armar mi Ruta» y pulsa «Guardar esta ruta» para tenerlo siempre a mano con tu checklist.'
        })
      );
      contenedor.appendChild(vacio);
      return;
    }

    const fragmento = document.createDocumentFragment();
    rutas.forEach(function (ruta) {
      fragmento.appendChild(crearTarjetaRutaGuardada(ruta));
    });
    contenedor.appendChild(fragmento);
  }

  function manejarClickRutas(event) {
    const boton = event.target.closest('button[data-action]');
    if (!boton || !RVC.rutasStorage) return;

    const accion = boton.dataset.action;
    const rutaId = boton.dataset.id;
    const alertaMisRutas = document.getElementById('alertaMisRutas');

    if (accion === 'abrir-ruta') {
      const ruta = RVC.rutasStorage.obtenerRutaPorId(rutaId);
      if (ruta && RVC.rutaIA) {
        activarPestanaGenerador();
        RVC.rutaIA.mostrarRuta(ruta, {
          aviso: {
            tipo: 'info',
            titulo: 'Ruta cargada desde Mis Rutas',
            mensaje: 'Continúa marcando las paradas que ya visitaste en el checklist.',
            autoCerrarMs: 4500
          }
        });
      }
      return;
    }

    if (accion === 'compartir-ruta') {
      const ruta = RVC.rutasStorage.obtenerRutaPorId(rutaId);
      if (ruta && RVC.share) {
        RVC.share.compartirNativoOCopiar(ruta).then(function (res) {
          if (res.cancelado || !RVC.alertas || !alertaMisRutas) return;
          RVC.alertas.mostrarAlerta(alertaMisRutas, {
            tipo: res.ok ? 'success' : 'warning',
            titulo: res.ok ? 'Enlace listo para compartir' : 'No se pudo copiar',
            mensaje: res.ok
              ? 'Comparte el enlace copiado con tus conocidos para que abran esta ruta.'
              : 'Abre la ruta en el mapa y compártela por WhatsApp.',
            autoCerrarMs: 4500
          });
        });
      }
      return;
    }

    if (accion === 'eliminar-ruta') {
      const res = RVC.rutasStorage.eliminarRutaGuardada(rutaId);
      if (res.ok) {
        renderizarRutasGuardadas();
        if (RVC.alertas && alertaMisRutas && res.eliminada) {
          RVC.alertas.mostrarAlerta(alertaMisRutas, {
            tipo: 'info',
            titulo: 'Ruta eliminada',
            mensaje: '«' + res.eliminada.titulo + '» se eliminó de tus rutas guardadas.',
            autoCerrarMs: 4000
          });
        }
      }
    }
  }

  function init() {
    const lista = document.getElementById('listaRutasGuardadas');
    if (lista) {
      lista.addEventListener('click', manejarClickRutas);
    }
    renderizarRutasGuardadas();

    global.addEventListener('rvc:rutas-actualizadas', renderizarRutasGuardadas);
    global.addEventListener('rvc:progreso-actualizado', renderizarRutasGuardadas);
  }

  RVC.rutasGuardadas = Object.freeze({
    init: init,
    renderizar: renderizarRutasGuardadas
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
