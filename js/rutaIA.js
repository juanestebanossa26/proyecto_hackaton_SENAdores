(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  let rutaActiva = null;
  let origenUsuario = null;
  let modoTransporte = 'foot';
  let seleccionandoEnMapa = false;
  let solicitudNavSeq = 0;

  function calcularDistanciaMetros(a, b) {
    if (RVC.navegacion && typeof RVC.navegacion.calcularDistanciaMetros === 'function') {
      return RVC.navegacion.calcularDistanciaMetros(a, b);
    }
    const rad = Math.PI / 180;
    const dLat = (Number(b.lat) - Number(a.lat)) * rad;
    const dLng = (Number(b.lng) - Number(a.lng)) * rad;
    const lat1 = Number(a.lat) * rad;
    const lat2 = Number(b.lat) * rad;
    const h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
  }

  function formatearHora(minutosDesdeMedianoche) {
    const total = minutosDesdeMedianoche % (24 * 60);
    const horas24 = Math.floor(total / 60);
    const mins = total % 60;
    const periodo = horas24 >= 12 ? 'p. m.' : 'a. m.';
    const horas12 = horas24 % 12 === 0 ? 12 : horas24 % 12;
    return horas12 + ':' + String(mins).padStart(2, '0') + ' ' + periodo;
  }

  function generarMotivoParada(lugar, indice, municipioNombre) {
    if (lugar.esPropio) {
      return (
        'Comercio local recién inscrito en ' +
        municipioNombre +
        ': visita directa que impulsa la economía de barrio.'
      );
    }
    if (lugar.descripcion) {
      return lugar.descripcion;
    }
    const motivosPorCategoria = {
      'Bordados y Artesanía':
        'Conoce de cerca el oficio artesanal y apoya directamente a las familias creadoras.',
      'Café y Gastronomía':
        'Pausa perfecta para probar sabores locales y recargar energía en el recorrido.',
      'Historia y Cultura':
        'Parada imperdible para descubrir la memoria y arquitectura de ' + municipioNombre + '.'
    };
    return (
      motivosPorCategoria[lugar.categoria] ||
      'Parada #' + (indice + 1) + ' seleccionada para equilibrar tu tiempo y presupuesto.'
    );
  }

  function ordenarPorCercania(paradas, puntoInicial) {
    if (paradas.length <= 1) return paradas.slice();
    const pendientes = paradas.slice();
    const ordenadas = [];

    // Si el usuario tiene ubicación activa, empezar por la parada más cercana a su origen
    if (
      puntoInicial &&
      Number.isFinite(Number(puntoInicial.lat)) &&
      Number.isFinite(Number(puntoInicial.lng))
    ) {
      let idxMasCercana = 0;
      let distMin = Infinity;
      for (let i = 0; i < pendientes.length; i += 1) {
        const d = calcularDistanciaMetros(puntoInicial, pendientes[i]);
        if (d < distMin) {
          distMin = d;
          idxMasCercana = i;
        }
      }
      ordenadas.push(pendientes.splice(idxMasCercana, 1)[0]);
    } else {
      ordenadas.push(pendientes.shift());
    }

    while (pendientes.length > 0) {
      const actual = ordenadas[ordenadas.length - 1];
      let mejorIdx = 0;
      let mejorDist = Infinity;

      for (let i = 0; i < pendientes.length; i += 1) {
        const dist = calcularDistanciaMetros(actual, pendientes[i]);
        if (dist < mejorDist) {
          mejorDist = dist;
          mejorIdx = i;
        }
      }
      ordenadas.push(pendientes.splice(mejorIdx, 1)[0]);
    }

    return ordenadas;
  }

  function generarIdRuta(municipioId) {
    return (
      'ruta-' +
      String(municipioId || 'cartago').toLowerCase() +
      '-' +
      Date.now().toString(36)
    );
  }

  function obtenerFiltrosUI() {
    const selectMunicipio = document.getElementById('municipio');
    const tiempoEl = document.getElementById('tiempo');
    const presupuestoRangoEl = document.getElementById('presupuestoRango');
    const checks = document.querySelectorAll('input[name="interes"]:checked');
    const soloAbiertosEl = document.getElementById('soloAbiertosAhora');

    const municipioId =
      (selectMunicipio && selectMunicipio.value) ||
      (RVC.config && RVC.config.MUNICIPIO_DEFECTO) ||
      'Cartago';
    const tiempoDisponible = Number(tiempoEl && tiempoEl.value) || 240;
    const presupuestoMax = Number(presupuestoRangoEl && presupuestoRangoEl.value) || 50000;
    const intereses = Array.prototype.map.call(checks, function (c) {
      return c.value;
    });

    return {
      municipioId: municipioId,
      tiempoDisponible: tiempoDisponible,
      presupuestoMax: presupuestoMax,
      intereses: intereses,
      soloAbiertos: Boolean(soloAbiertosEl && soloAbiertosEl.checked)
    };
  }

  function construirRutaInteligente(filtros) {
    const cfgMunicipio =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(filtros.municipioId)
        : { id: 'Cartago', nombre: 'Cartago', lat: 4.7464, lng: -75.9117 };

    const todos =
      typeof global.obtenerLugares === 'function'
        ? global.obtenerLugares(cfgMunicipio.id)
        : [];

    if (!todos.length) {
      return null;
    }

    const interesesActivos = filtros.intereses.length
      ? filtros.intereses
      : (RVC.config && RVC.config.CATEGORIAS_VALIDAS) || [];

    let candidatos = todos.filter(function (lugar) {
      return interesesActivos.indexOf(lugar.categoria) !== -1;
    });
    if (!candidatos.length) {
      candidatos = todos.slice();
    }

    if (
      filtros.soloAbiertos &&
      RVC.horariosEstado &&
      typeof RVC.horariosEstado.evaluarEstadoHorario === 'function'
    ) {
      candidatos = candidatos.filter(function (lugar) {
        const est = RVC.horariosEstado.evaluarEstadoHorario(lugar);
        return !est.conocido || est.abierto;
      });
      if (!candidatos.length) {
        return null;
      }
    }

    const ordenados = candidatos.slice().sort(function (a, b) {
      const pesoPropioA = a.esPropio ? 1 : 0;
      const pesoPropioB = b.esPropio ? 1 : 0;
      if (pesoPropioA !== pesoPropioB) return pesoPropioB - pesoPropioA;
      if (RVC.calificaciones && typeof RVC.calificaciones.obtenerResumen === 'function') {
        const ra = RVC.calificaciones.obtenerResumen(a).promedio;
        const rb = RVC.calificaciones.obtenerResumen(b).promedio;
        if (rb !== ra) return rb - ra;
      }
      return (Number(a.precio) || 0) - (Number(b.precio) || 0);
    });

    const seleccionados = [];
    let tiempoUsado = 0;
    let presupuestoUsado = 0;
    const categoriasVistas = new Set();

    ordenados.forEach(function (lugar) {
      const dur = Number(lugar.duracion) || 45;
      const precio = Number(lugar.precio) || 0;
      const caminataEst = seleccionados.length > 0 ? 12 : 0;

      const cabeTiempo = tiempoUsado + dur + caminataEst <= filtros.tiempoDisponible;
      const cabePresupuesto = presupuestoUsado + precio <= filtros.presupuestoMax;

      if (
        cabeTiempo &&
        cabePresupuesto &&
        (lugar.esPropio || !categoriasVistas.has(lugar.categoria) || seleccionados.length < 2)
      ) {
        seleccionados.push(lugar);
        categoriasVistas.add(lugar.categoria);
        tiempoUsado += dur + caminataEst;
        presupuestoUsado += precio;
      }
    });

    ordenados.forEach(function (lugar) {
      if (seleccionados.indexOf(lugar) !== -1 || seleccionados.length >= 6) return;
      const dur = Number(lugar.duracion) || 45;
      const precio = Number(lugar.precio) || 0;
      const caminataEst = 12;

      if (
        tiempoUsado + dur + caminataEst <= filtros.tiempoDisponible &&
        presupuestoUsado + precio <= filtros.presupuestoMax
      ) {
        seleccionados.push(lugar);
        tiempoUsado += dur + caminataEst;
        presupuestoUsado += precio;
      }
    });

    if (!seleccionados.length && ordenados[0]) {
      seleccionados.push(ordenados[0]);
    }

    return armarRutaDesdeLugares(
      seleccionados,
      cfgMunicipio,
      filtros.presupuestoMax,
      'Recorrido por ' + cfgMunicipio.nombre
    );
  }

  function armarRutaDesdeLugares(seleccionados, cfgMunicipio, presupuestoMax, etiquetaTitulo) {
    const rutaOrdenada = ordenarPorCercania(seleccionados, origenUsuario);
    let relojMinutos = 9 * 60;
    let distanciaTotalMetros = 0;

    const paradasEnriquecidas = rutaOrdenada.map(function (lugar, idx) {
      let distanciaDesdeAnterior = 0;
      let caminataMin = 0;

      if (idx > 0) {
        distanciaDesdeAnterior = calcularDistanciaMetros(rutaOrdenada[idx - 1], lugar);
        caminataMin = Math.max(3, Math.round(distanciaDesdeAnterior / 75));
        relojMinutos += caminataMin;
        distanciaTotalMetros += distanciaDesdeAnterior;
      }

      const horaInicio = formatearHora(relojMinutos);
      const duracion = Number(lugar.duracion) || 45;
      relojMinutos += duracion;

      return {
        id: String(lugar.id || 'parada-' + (idx + 1)),
        municipio: cfgMunicipio.id,
        nombre: lugar.nombre,
        categoria: lugar.categoria || 'Comercio local',
        barrio: lugar.barrio || cfgMunicipio.nombre,
        precio: Number(lugar.precio) || 0,
        duracion: duracion,
        horario: lugar.horario || 'Horario por confirmar',
        horarioDias: Array.isArray(lugar.horarioDias) ? lugar.horarioDias : null,
        horaAbre: lugar.horaAbre || '',
        horaCierra: lugar.horaCierra || '',
        whatsapp: lugar.whatsapp || '',
        foto: lugar.foto || '',
        menuArchivoData: lugar.menuArchivoData || '',
        ratingBase: Number(lugar.ratingBase) || 0,
        votosBase: Number(lugar.votosBase) || 0,
        lat: Number(lugar.lat),
        lng: Number(lugar.lng),
        esPropio: Boolean(lugar.esPropio),
        horaInicio: horaInicio,
        distanciaDesdeAnterior: distanciaDesdeAnterior,
        caminataMin: caminataMin,
        motivo: generarMotivoParada(lugar, idx, cfgMunicipio.nombre)
      };
    });

    const inversionTotal = paradasEnriquecidas.reduce(function (acc, p) {
      return acc + (Number(p.precio) || 0);
    }, 0);

    const duracionTotalMin = paradasEnriquecidas.reduce(function (acc, p) {
      return acc + (Number(p.duracion) || 0) + (Number(p.caminataMin) || 0);
    }, 0);

    return {
      id: generarIdRuta(cfgMunicipio.id),
      titulo: etiquetaTitulo + ' (' + paradasEnriquecidas.length + ' paradas)',
      municipio: cfgMunicipio.id,
      municipioNombre: cfgMunicipio.nombre,
      presupuestoMax: presupuestoMax,
      inversionTotal: inversionTotal,
      duracionTotalMin: duracionTotalMin,
      distanciaTotalMetros: distanciaTotalMetros,
      paradas: paradasEnriquecidas,
      creadaEn: new Date().toISOString()
    };
  }

  function construirRutaPersonalizada(idsSitios, municipioId) {
    const cfgMunicipio =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioId || 'Cartago')
        : { id: 'Cartago', nombre: 'Cartago', lat: 4.7464, lng: -75.9117 };

    const todos =
      typeof global.obtenerLugares === 'function'
        ? global.obtenerLugares(cfgMunicipio.id)
        : [];

    const seleccionados = todos.filter(function (lugar) {
      return idsSitios.indexOf(String(lugar.id)) !== -1;
    });

    if (!seleccionados.length) return null;

    const presupuestoTotal = seleccionados.reduce(function (acc, l) {
      return acc + (Number(l.precio) || 0);
    }, 0);

    return armarRutaDesdeLugares(
      seleccionados,
      cfgMunicipio,
      presupuestoTotal,
      'Ruta personalizada por ' + cfgMunicipio.nombre
    );
  }

  function calcularTotalesRuta(ruta) {
    let inversion = 0;
    let duracion = 0;
    let distancia = 0;

    ruta.paradas.forEach(function (parada, idx) {
      inversion += Number(parada.precio) || 0;
      duracion += Number(parada.duracion) || 0;
      if (idx > 0) {
        const dist =
          typeof parada.distanciaDesdeAnterior === 'number' && parada.distanciaDesdeAnterior > 0
            ? parada.distanciaDesdeAnterior
            : calcularDistanciaMetros(ruta.paradas[idx - 1], parada);
        const cam =
          typeof parada.caminataMin === 'number' && parada.caminataMin > 0
            ? parada.caminataMin
            : Math.max(3, Math.round(dist / 75));
        parada.distanciaDesdeAnterior = dist;
        parada.caminataMin = cam;
        distancia += dist;
        duracion += cam;
      }
    });

    return {
      inversion: inversion,
      duracion: duracion,
      distancia: distancia
    };
  }

  function renderizarImpactoEconomico(ruta, totales) {
    const contenedor = document.getElementById('impactoEconomico');
    if (!contenedor || !RVC.dom) return;

    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const card = dom.crearElemento('div', { className: 'impacto-card' });
    const filaTitulo = dom.crearElemento('div', {
      className: 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2'
    });

    filaTitulo.appendChild(
      dom.crearElemento('h3', {
        className: 'h5 mb-0',
        text: ruta.titulo || 'Impacto local en ' + (ruta.municipioNombre || ruta.municipio)
      })
    );

    if (ruta.esCompartida) {
      filaTitulo.appendChild(
        dom.crearElemento('span', {
          className: 'badge text-bg-warning text-dark rounded-pill',
          text: 'Ruta compartida'
        })
      );
    }

    card.appendChild(filaTitulo);

    const grid = dom.crearElemento('div', { className: 'row g-2 g-md-3 mt-1' });
    const metricas = [
      { etiqueta: 'Inversión local estimada', valor: dom.formatearCOP(totales.inversion) },
      {
        etiqueta: 'Comercios y sitios',
        valor: ruta.paradas.length + (ruta.paradas.length === 1 ? ' parada' : ' paradas')
      },
      { etiqueta: 'Duración total', valor: dom.formatearDuracion(totales.duracion) },
      {
        etiqueta: 'Recorrido entre paradas',
        valor:
          totales.distancia >= 1000
            ? (totales.distancia / 1000).toFixed(1) + ' km'
            : totales.distancia + ' m'
      }
    ];

    metricas.forEach(function (m) {
      const col = dom.crearElemento('div', { className: 'col-6 col-md-3' });
      col.appendChild(
        dom.crearElemento('div', { className: 'small opacity-75', text: m.etiqueta })
      );
      col.appendChild(
        dom.crearElemento('div', { className: 'fw-bold impacto-cifra', text: m.valor })
      );
      grid.appendChild(col);
    });

    card.appendChild(grid);
    contenedor.appendChild(card);
  }

  function renderizarItinerario(ruta) {
    const contenedor = document.getElementById('resultadoRuta');
    if (!contenedor || !RVC.dom) return;

    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const completadas =
      RVC.rutasStorage && typeof RVC.rutasStorage.obtenerCompletadas === 'function'
        ? RVC.rutasStorage.obtenerCompletadas(ruta.id)
        : [];

    const fragmento = document.createDocumentFragment();

    if (RVC.checklist) {
      fragmento.appendChild(
        RVC.checklist.crearPanelProgreso(ruta.paradas.length, completadas.length)
      );
    }

    ruta.paradas.forEach(function (parada, idx) {
      if (idx > 0) {
        const distTxt =
          parada.distanciaDesdeAnterior >= 1000
            ? (parada.distanciaDesdeAnterior / 1000).toFixed(2) + ' km'
            : parada.distanciaDesdeAnterior + ' m';
        fragmento.appendChild(
          dom.crearElemento('div', {
            className: 'caminata',
            text:
              'Caminata aproximada: ' +
              parada.caminataMin +
              ' min (' +
              distTxt +
              ') hasta la siguiente parada'
          })
        );
      }

      const estaCompletada = completadas.indexOf(String(parada.id)) !== -1;
      const card = dom.crearElemento('article', {
        className: 'parada-card mb-2' + (estaCompletada ? ' parada-completada' : ''),
        dataset: { paradaId: parada.id }
      });

      const header = dom.crearElemento('div', {
        className: 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2'
      });

      const badges = dom.crearElemento('div', {
        className: 'd-flex flex-wrap align-items-center gap-2'
      });
      badges.appendChild(
        dom.crearElemento('span', {
          className: 'parada-hora',
          text: 'Parada ' + (idx + 1) + (parada.horaInicio ? ' · ' + parada.horaInicio : '')
        })
      );
      badges.appendChild(
        dom.crearElemento('span', {
          className: 'badge-categoria',
          text: parada.categoria
        })
      );
      if (parada.esPropio) {
        badges.appendChild(
          dom.crearElemento('span', {
            className: 'badge-propio',
            text: 'Comercio inscrito'
          })
        );
      }
      if (RVC.calificaciones && typeof RVC.calificaciones.obtenerResumen === 'function') {
        const cal = RVC.calificaciones.obtenerResumen(parada);
        if (cal.tieneCalificacion) {
          badges.appendChild(
            dom.crearElemento('span', {
              className: 'rvc-rating-pill',
              text: '★ ' + cal.promedio.toFixed(1) + ' (' + cal.totalVotos + ')'
            })
          );
        }
      }
      if (RVC.horariosEstado && typeof RVC.horariosEstado.evaluarEstadoHorario === 'function') {
        const est = RVC.horariosEstado.evaluarEstadoHorario(parada);
        if (est.conocido) {
          badges.appendChild(
            dom.crearElemento('span', {
              className: est.abierto ? 'rvc-badge-abierto' : 'rvc-badge-cerrado',
              text: est.etiqueta,
              attrs: { title: est.detalle || parada.horario }
            })
          );
        }
      }

      header.appendChild(badges);

      if (RVC.checklist) {
        header.appendChild(RVC.checklist.crearControlCheckParada(parada, estaCompletada));
      }

      card.appendChild(header);

      card.appendChild(
        dom.crearElemento('h4', {
          className: 'h5 rvc-card-title mb-1',
          text: parada.nombre
        })
      );

      if (parada.motivo) {
        card.appendChild(
          dom.crearElemento('p', {
            className: 'parada-motivo small',
            text: parada.motivo
          })
        );
      }

      const meta = dom.crearElemento('div', { className: 'parada-meta' });
      [
        'Barrio: ' + parada.barrio,
        'Desde: ' + dom.formatearCOP(parada.precio),
        'Visita: ' + dom.formatearDuracion(parada.duracion),
        'Horario: ' + parada.horario
      ].forEach(function (texto) {
        meta.appendChild(dom.crearElemento('span', { text: texto }));
      });
      card.appendChild(meta);

      // Botones de acción de la parada: Cómo llegar + WhatsApp
      const pie = dom.crearElemento('div', {
        className: 'mt-2 pt-2 border-top d-flex flex-wrap gap-2'
      });

      if (RVC.navegacion) {
        const urlGmaps = RVC.navegacion.construirUrlGoogleMapsParada(
          origenUsuario,
          parada,
          modoTransporte
        );
        if (urlGmaps) {
          pie.appendChild(
            dom.crearElemento('a', {
              className: 'btn btn-sm btn-outline-primary fw-semibold',
              text: origenUsuario ? 'Cómo llegar desde aquí' : 'Cómo llegar (Maps)',
              attrs: {
                href: urlGmaps,
                target: '_blank',
                rel: 'noopener noreferrer'
              }
            })
          );
        }
      }

      if (RVC.calificarModal) {
        const miVoto =
          RVC.calificaciones && typeof RVC.calificaciones.obtenerMiVoto === 'function'
            ? RVC.calificaciones.obtenerMiVoto(parada.id)
            : null;
        const btnCalificar = dom.crearElemento('button', {
          className: 'btn btn-sm rvc-btn-calificar',
          text: miVoto ? 'Tu nota: ' + miVoto.estrellas + '★' : 'Calificar ★',
          attrs: { type: 'button' }
        });
        btnCalificar.addEventListener('click', function () {
          RVC.calificarModal.abrir(parada);
        });
        pie.appendChild(btnCalificar);
      }

      const urlWa = dom.construirUrlWhatsapp(parada.whatsapp, parada.nombre);
      if (urlWa) {
        pie.appendChild(
          dom.crearElemento('a', {
            className: 'btn btn-sm rvc-btn-whatsapp',
            text: 'Contactar por WhatsApp',
            attrs: {
              href: urlWa,
              target: '_blank',
              rel: 'noopener noreferrer'
            }
          })
        );
      }

      if (pie.childNodes.length) {
        card.appendChild(pie);
      }

      fragmento.appendChild(card);
    });

    contenedor.appendChild(fragmento);

    if (RVC.checklist) {
      RVC.checklist.conectarEventosChecklist(contenedor, ruta);
    }
  }

  function actualizarEstadoUbicacionUI(mensaje, tipo) {
    const estado = document.getElementById('estadoUbicacion');
    if (!estado) return;
    estado.textContent = mensaje;
    estado.className = 'rvc-estado-ubicacion';
    if (tipo === 'ok') {
      estado.classList.add('is-activo');
    } else if (tipo === 'aviso') {
      estado.classList.add('is-aviso');
    }
  }

  function actualizarNavegacionMapa() {
    if (!rutaActiva || !RVC.navegacion) {
      return Promise.resolve(null);
    }

    const panel = document.getElementById('panelIndicaciones');
    const secuencia = ++solicitudNavSeq;

    if (RVC.indicaciones && panel) {
      RVC.indicaciones.mostrarCargando(panel);
    }

    return RVC.navegacion
      .calcularIndicacionesRuta(origenUsuario, rutaActiva.paradas, modoTransporte)
      .then(function (indicaciones) {
        if (secuencia !== solicitudNavSeq || !rutaActiva) return null;

        if (RVC.mapa) {
          RVC.mapa.dibujarRuta(rutaActiva, {
            origenUsuario: origenUsuario,
            indicaciones: indicaciones,
            modoTransporte: modoTransporte
          });
        }

        if (RVC.indicaciones && panel) {
          RVC.indicaciones.renderizarIndicaciones(panel, indicaciones, {
            origenUsuario: origenUsuario,
            paradas: rutaActiva.paradas
          });
        }

        return indicaciones;
      });
  }

  function establecerOrigenUsuario(nuevoOrigen) {
    origenUsuario = nuevoOrigen;

    // Si el usuario está a más de 5 km de la primera parada, cambia a modo vehículo automáticamente
    if (
      origenUsuario &&
      rutaActiva &&
      rutaActiva.paradas &&
      rutaActiva.paradas[0] &&
      modoTransporte === 'foot'
    ) {
      const distPrimera = calcularDistanciaMetros(origenUsuario, rutaActiva.paradas[0]);
      if (distPrimera > 5000) {
        modoTransporte = 'driving';
        const selectModo = document.getElementById('modoTransporte');
        if (selectModo) selectModo.value = 'driving';
      }
    }

    actualizarEstadoUbicacionUI(
      origenUsuario.etiqueta +
        ' (' +
        origenUsuario.lat.toFixed(4) +
        ', ' +
        origenUsuario.lng.toFixed(4) +
        ')',
      'ok'
    );

    if (RVC.mapa) {
      RVC.mapa.mostrarOrigenUsuario(origenUsuario);
    }

    if (rutaActiva) {
      renderizarItinerario(rutaActiva);
      actualizarNavegacionMapa();
    } else if (RVC.mapa) {
      const mapa = RVC.mapa.asegurarMapa();
      if (mapa) {
        mapa.setView([origenUsuario.lat, origenUsuario.lng], 15, { animate: true });
      }
    }
  }

  function mostrarRuta(ruta, opciones) {
    if (!ruta || !Array.isArray(ruta.paradas) || !ruta.paradas.length) {
      return;
    }

    const opts = opciones || {};
    rutaActiva = ruta;

    const totales = calcularTotalesRuta(ruta);
    ruta.inversionTotal = totales.inversion;
    ruta.duracionTotalMin = totales.duracion;
    ruta.distanciaTotalMetros = totales.distancia;

    const selectMunicipio = document.getElementById('municipio');
    if (selectMunicipio && ruta.municipio) {
      selectMunicipio.value = ruta.municipio;
    }

    renderizarImpactoEconomico(ruta, totales);
    renderizarItinerario(ruta);

    if (RVC.mapa) {
      RVC.mapa.dibujarRuta(ruta, {
        origenUsuario: origenUsuario,
        modoTransporte: modoTransporte
      });
    }

    actualizarNavegacionMapa();

    const acciones = document.getElementById('accionesRuta');
    if (acciones) {
      acciones.classList.remove('d-none');
    }

    const bloqueResultados = document.getElementById('bloqueResultadosRuta');
    if (bloqueResultados) {
      bloqueResultados.classList.remove('d-none');
    }

    const alertaRuta = document.getElementById('alertaRuta');
    if (opts.aviso && RVC.alertas && alertaRuta) {
      RVC.alertas.mostrarAlerta(alertaRuta, opts.aviso);
    }
  }

  function manejarGenerarRuta() {
    const loader = document.getElementById('loader');
    const alertaRuta = document.getElementById('alertaRuta');
    const btnGenerar = document.getElementById('btnGenerar');

    if (RVC.alertas && alertaRuta) {
      RVC.alertas.limpiarAlerta(alertaRuta);
    }

    const filtros = obtenerFiltrosUI();
    if (!filtros.intereses.length) {
      if (RVC.alertas && alertaRuta) {
        RVC.alertas.mostrarAlerta(alertaRuta, {
          tipo: 'warning',
          titulo: 'Selecciona al menos un interés',
          mensaje: 'Marca Bordados, Café o Historia para diseñar una ruta a tu medida.'
        });
      }
      return;
    }

    if (loader) loader.classList.remove('d-none');
    if (btnGenerar) btnGenerar.disabled = true;

    global.setTimeout(function () {
      const ruta = construirRutaInteligente(filtros);

      if (loader) loader.classList.add('d-none');
      if (btnGenerar) btnGenerar.disabled = false;

      if (!ruta) {
        if (RVC.alertas && alertaRuta) {
          RVC.alertas.mostrarAlerta(alertaRuta, {
            tipo: 'warning',
            titulo: 'Sin lugares disponibles',
            mensaje: 'Aún no hay comercios registrados en este municipio. ¡Inscribe el primero!'
          });
        }
        return;
      }

      mostrarRuta(ruta);
    }, 320);
  }

  function obtenerFotoSitio(lugar) {
    if (RVC.config && typeof RVC.config.obtenerFotoLocal === 'function') {
      return RVC.config.obtenerFotoLocal(lugar);
    }
    return 'assets/img/cartago.jpg';
  }

  function renderizarSitiosPersonalizados(municipioId) {
    const contenedor = document.getElementById('listaSitiosManuales');
    const subtitulo = document.getElementById('textoSitiosManuales');
    if (!contenedor || !RVC.dom) return;

    const cfgMunicipio =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioId || 'Cartago')
        : { id: 'Cartago', nombre: 'Cartago' };

    if (subtitulo) {
      subtitulo.textContent =
        'Selecciona los sitios exactos de ' +
        cfgMunicipio.nombre +
        ' para armar tu propio recorrido (incluye comercios inscritos):';
    }

    const lugares =
      typeof global.obtenerLugares === 'function' ? global.obtenerLugares(cfgMunicipio.id) : [];

    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    if (!lugares.length) {
      contenedor.appendChild(
        dom.crearElemento('p', {
          className: 'small text-muted mb-0',
          text: 'No hay sitios disponibles en este municipio todavía.'
        })
      );
      return;
    }

    const fragmento = document.createDocumentFragment();
    lugares.forEach(function (lugar, idx) {
      const checkId = 'sitioManual-' + idx;
      const label = dom.crearElemento('label', {
        className: 'rvc-site-card',
        attrs: { for: checkId }
      });

      const img = dom.crearElemento('img', {
        className: 'rvc-site-img',
        attrs: {
          src: obtenerFotoSitio(lugar),
          alt: lugar.nombre,
          loading: 'lazy',
          referrerpolicy: 'no-referrer'
        }
      });
      img.addEventListener('error', function () {
        img.classList.add('d-none');
      });
      label.appendChild(img);

      const cuerpo = dom.crearElemento('div', { className: 'flex-grow-1' });
      const filaTop = dom.crearElemento('div', {
        className: 'd-flex justify-content-between align-items-center gap-2'
      });
      filaTop.appendChild(
        dom.crearElemento('span', {
          className: 'rvc-site-title',
          text: lugar.nombre
        })
      );

      const input = dom.crearElemento('input', {
        className: 'form-check-input',
        attrs: {
          type: 'checkbox',
          name: 'sitioManual',
          id: checkId,
          value: String(lugar.id || '')
        }
      });
      input.value = String(lugar.id || '');
      if (idx < 3) {
        input.checked = true;
      }
      filaTop.appendChild(input);
      cuerpo.appendChild(filaTop);

      const resumenDesc =
        (lugar.barrio || cfgMunicipio.nombre) +
        ' · ' +
        dom.formatearCOP(lugar.precio) +
        (lugar.esPropio ? ' · Inscrito' : '');
      cuerpo.appendChild(
        dom.crearElemento('p', {
          className: 'rvc-site-desc mb-0',
          text: resumenDesc
        })
      );

      label.appendChild(cuerpo);
      fragmento.appendChild(label);
    });

    contenedor.appendChild(fragmento);
  }

  function limpiarRutaActivaUI() {
    rutaActiva = null;
    solicitudNavSeq += 1;

    if (RVC.mapa && typeof RVC.mapa.limpiarRuta === 'function') {
      RVC.mapa.limpiarRuta();
    }

    ['panelIndicaciones', 'impactoEconomico', 'resultadoRuta', 'alertaRuta'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && RVC.dom) RVC.dom.limpiarContenedor(el);
    });

    const acciones = document.getElementById('accionesRuta');
    if (acciones) acciones.classList.add('d-none');

    const bloqueResultados = document.getElementById('bloqueResultadosRuta');
    if (bloqueResultados) bloqueResultados.classList.add('d-none');
  }

  function manejarGenerarPersonalizada() {
    const alertaRuta = document.getElementById('alertaRuta');
    if (RVC.alertas && alertaRuta) {
      RVC.alertas.limpiarAlerta(alertaRuta);
    }

    const checks = document.querySelectorAll('input[name="sitioManual"]:checked');
    const idsSitios = Array.from(checks).map(function (el) {
      return el.value;
    });

    if (!idsSitios.length) {
      if (RVC.alertas && alertaRuta) {
        RVC.alertas.mostrarAlerta(alertaRuta, {
          tipo: 'warning',
          titulo: 'Elige al menos un sitio',
          mensaje: 'Selecciona uno o más lugares de la lista para armar tu recorrido personalizado.'
        });
      }
      return;
    }

    const selectMunicipio = document.getElementById('municipio');
    const municipioId = selectMunicipio ? selectMunicipio.value : 'Cartago';
    const ruta = construirRutaPersonalizada(idsSitios, municipioId);

    if (!ruta) {
      if (RVC.alertas && alertaRuta) {
        RVC.alertas.mostrarAlerta(alertaRuta, {
          tipo: 'warning',
          titulo: 'No se encontraron los sitios seleccionados',
          mensaje: 'Cambia el municipio a Cartago o selecciona otros lugares.'
        });
      }
      return;
    }

    mostrarRuta(ruta);
  }

  function manejarUsarUbicacion() {
    if (!RVC.navegacion) return;
    const btn = document.getElementById('btnMiUbicacion');
    if (btn) btn.disabled = true;
    actualizarEstadoUbicacionUI('Obteniendo tu ubicación GPS…', 'aviso');

    RVC.navegacion.obtenerUbicacionActual().then(function (res) {
      if (btn) btn.disabled = false;
      if (!res.ok) {
        actualizarEstadoUbicacionUI(res.error, 'aviso');
        return;
      }
      establecerOrigenUsuario(res.ubicacion);
    });
  }

  function manejarElegirEnMapa() {
    if (!RVC.mapa) return;
    const btn = document.getElementById('btnElegirEnMapa');

    if (seleccionandoEnMapa) {
      seleccionandoEnMapa = false;
      RVC.mapa.cancelarSeleccionOrigen();
      if (btn) btn.classList.remove('active');
      actualizarEstadoUbicacionUI(
        origenUsuario
          ? origenUsuario.etiqueta
          : 'Sin punto de partida. Activa tu GPS o elige un punto en el mapa.',
        origenUsuario ? 'ok' : ''
      );
      return;
    }

    seleccionandoEnMapa = true;
    if (btn) btn.classList.add('active');
    actualizarEstadoUbicacionUI('Haz clic en cualquier punto del mapa para fijar tu salida.', 'aviso');

    RVC.mapa.activarSeleccionOrigen(function (punto) {
      seleccionandoEnMapa = false;
      if (btn) btn.classList.remove('active');
      establecerOrigenUsuario(punto);
    });
  }

  function manejarGuardarRuta() {
    const alertaRuta = document.getElementById('alertaRuta');
    if (!rutaActiva || !RVC.rutasStorage) return;

    const res = RVC.rutasStorage.guardarRuta(rutaActiva);
    if (!res.ok) {
      if (RVC.alertas && alertaRuta) {
        RVC.alertas.mostrarAlerta(alertaRuta, {
          tipo: 'warning',
          titulo: 'No se pudo guardar la ruta',
          mensaje: res.error || 'Intenta nuevamente.'
        });
      }
      return;
    }

    if (RVC.alertas && alertaRuta) {
      RVC.alertas.mostrarAlerta(alertaRuta, {
        tipo: 'success',
        titulo: res.actualizada ? 'Ruta actualizada en Mis Rutas' : '¡Ruta guardada!',
        mensaje:
          '«' +
          res.ruta.titulo +
          '» quedó guardada junto con el progreso de tu checklist en la pestaña «Mis Rutas».'
      });
    }

    global.dispatchEvent(
      new CustomEvent('rvc:rutas-actualizadas', {
        detail: { accion: 'guardada', ruta: res.ruta }
      })
    );
  }

  function manejarCompartirWhatsApp() {
    if (!rutaActiva || !RVC.share) return;
    const url = RVC.share.construirUrlCompartirWhatsApp(rutaActiva);
    global.open(url, '_blank', 'noopener,noreferrer');
  }

  function manejarCopiarEnlace() {
    const alertaRuta = document.getElementById('alertaRuta');
    if (!rutaActiva || !RVC.share) return;

    RVC.share.compartirNativoOCopiar(rutaActiva).then(function (resultado) {
      if (resultado.cancelado) return;
      if (RVC.alertas && alertaRuta) {
        if (resultado.ok) {
          RVC.alertas.mostrarAlerta(alertaRuta, {
            tipo: 'success',
            titulo:
              resultado.metodo === 'nativo'
                ? '¡Ruta compartida!'
                : 'Enlace compartible copiado',
            mensaje:
              'Tus conocidos pueden abrir este enlace para ver el mismo mapa, paradas y llevar su propio checklist.'
          });
        } else {
          RVC.alertas.mostrarAlerta(alertaRuta, {
            tipo: 'warning',
            titulo: 'No se pudo copiar automáticamente',
            mensaje: 'Usa el botón «Compartir por WhatsApp» para enviarla directamente.'
          });
        }
      }
    });
  }

  function inicializarRutaIA() {
    const btnGenerar = document.getElementById('btnGenerar');
    const btnGenerarPersonalizada = document.getElementById('btnGenerarPersonalizada');
    const btnGuardar = document.getElementById('btnGuardarRuta');
    const btnCompartir = document.getElementById('btnCompartirRuta');
    const btnCopiar = document.getElementById('btnCopiarEnlace');
    const btnMiUbicacion = document.getElementById('btnMiUbicacion');
    const btnElegirEnMapa = document.getElementById('btnElegirEnMapa');
    const selectModo = document.getElementById('modoTransporte');
    const selectMunicipio = document.getElementById('municipio');

    if (btnGenerar) btnGenerar.addEventListener('click', manejarGenerarRuta);
    if (btnGenerarPersonalizada) {
      btnGenerarPersonalizada.addEventListener('click', manejarGenerarPersonalizada);
    }
    if (btnGuardar) btnGuardar.addEventListener('click', manejarGuardarRuta);
    if (btnCompartir) btnCompartir.addEventListener('click', manejarCompartirWhatsApp);
    if (btnCopiar) btnCopiar.addEventListener('click', manejarCopiarEnlace);
    if (btnMiUbicacion) btnMiUbicacion.addEventListener('click', manejarUsarUbicacion);
    if (btnElegirEnMapa) btnElegirEnMapa.addEventListener('click', manejarElegirEnMapa);

    if (selectModo) {
      modoTransporte = selectModo.value === 'driving' ? 'driving' : 'foot';
      selectModo.addEventListener('change', function () {
        modoTransporte = selectModo.value === 'driving' ? 'driving' : 'foot';
        if (rutaActiva) {
          renderizarItinerario(rutaActiva);
          actualizarNavegacionMapa();
        }
      });
    }

    if (selectMunicipio) {
      renderizarSitiosPersonalizados(selectMunicipio.value);
      selectMunicipio.addEventListener('change', function () {
        if (rutaActiva && rutaActiva.municipio !== selectMunicipio.value) {
          limpiarRutaActivaUI();
        }
        renderizarSitiosPersonalizados(selectMunicipio.value);
        if (RVC.mapa) {
          RVC.mapa.centrarEnMunicipio(selectMunicipio.value);
        }
      });
    }

    global.addEventListener('rvc:negocios-actualizados', function () {
      const sel = document.getElementById('municipio');
      renderizarSitiosPersonalizados(sel ? sel.value : 'Cartago');
    });

    global.addEventListener('rvc:calificaciones-actualizadas', function () {
      if (rutaActiva) {
        renderizarItinerario(rutaActiva);
      }
    });

    if (RVC.mapa) {
      RVC.mapa.asegurarMapa(selectMunicipio ? selectMunicipio.value : 'Cartago');
    }

    if (RVC.share) {
      const rutaCompartida = RVC.share.leerRutaDesdeUrl();
      if (rutaCompartida) {
        mostrarRuta(rutaCompartida, {
          aviso: {
            tipo: 'info',
            titulo: 'Ruta compartida cargada',
            mensaje:
              'Alguien te compartió este recorrido por ' +
              rutaCompartida.municipioNombre +
              '. Activa tu ubicación para ver cómo llegar desde donde estás.',
            autoCerrarMs: 8000
          }
        });
      }
    }
  }

  RVC.rutaIA = Object.freeze({
    init: inicializarRutaIA,
    mostrarRuta: mostrarRuta,
    establecerOrigenUsuario: establecerOrigenUsuario,
    obtenerRutaActiva: function () {
      return rutaActiva;
    },
    obtenerOrigenUsuario: function () {
      return origenUsuario;
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarRutaIA);
  } else {
    inicializarRutaIA();
  }
})(window);
