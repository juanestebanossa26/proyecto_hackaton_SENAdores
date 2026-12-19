(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const MAX_MENU_BYTES = 800 * 1024;
  const TIPOS_ARCHIVO_PERMITIDOS = Object.freeze([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf'
  ]);

  const estadoGrid = {
    busqueda: '',
    categoria: 'todas',
    origen: 'todos',
    ordenColumna: 'nombre',
    ordenDir: 'asc',
    pagina: 1,
    porPagina: 10
  };

  let debounceTimer = null;
  let eliminacionPendiente = null;

  function normalizarTexto(texto) {
    return String(texto == null ? '' : texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
  }

  function claveNegocio(item) {
    const municipio = normalizarTexto(item && item.municipio) || 'cartago';
    const nombre = normalizarTexto(item && item.nombre);
    const barrio = normalizarTexto(item && item.barrio);
    return municipio + '|' + nombre + '|' + barrio;
  }

  function obtenerElementos() {
    return {
      form: document.getElementById('formNegocio'),
      campos: {
        nombre: document.getElementById('negNombre'),
        categoria: document.getElementById('negCategoria'),
        municipio: document.getElementById('negMunicipio'),
        barrio: document.getElementById('negBarrio'),
        precio: document.getElementById('negPrecio'),
        duracion: document.getElementById('negDuracion'),
        horario: document.getElementById('negHorario'),
        horaAbre: document.getElementById('negHoraAbre'),
        horaCierra: document.getElementById('negHoraCierra'),
        whatsapp: document.getElementById('negWhatsapp'),
        pin: document.getElementById('negPin'),
        menu: document.getElementById('negMenu'),
        menuArchivo: document.getElementById('negMenuArchivo')
      },
      btnTogglePin: document.getElementById('btnTogglePin'),
      modalEliminar: document.getElementById('modalEliminarNegocio'),
      modalNombre: document.getElementById('modalEliminarNombre'),
      modalLabel: document.getElementById('modalEliminarLabel'),
      modalAyuda: document.getElementById('modalEliminarAyuda'),
      modalInput: document.getElementById('inputVerificacionEliminar'),
      modalError: document.getElementById('modalEliminarError'),
      btnConfirmarEliminar: document.getElementById('btnConfirmarEliminar'),
      filtroMunicipio: document.getElementById('filtroMunicipioNegocios'),
      btnGuardar: document.getElementById('btnGuardarNegocio'),
      alerta: document.getElementById('alertaNegocio'),
      alertaComercios: document.getElementById('alertaComercios'),
      lista: document.getElementById('listaNegocios')
    };
  }

  function limpiarFormulario(ui) {
    if (ui.form && typeof ui.form.reset === 'function') {
      ui.form.reset();
    }
    Object.keys(ui.campos).forEach(function (clave) {
      const campo = ui.campos[clave];
      if (!campo) return;
      if (campo.tagName === 'SELECT') {
        campo.selectedIndex = 0;
      } else {
        campo.value = '';
      }
    });

    if (RVC.validacion) {
      RVC.validacion.limpiarErroresFormulario(ui.campos);
    }

    if (RVC.horario && typeof RVC.horario.reiniciar === 'function') {
      RVC.horario.reiniciar();
    }
  }

  function asegurarEstructuraGrid(contenedor, ui) {
    if (contenedor.querySelector('.rvc-grid-root')) {
      return;
    }

    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const root = dom.crearElemento('div', { className: 'rvc-grid-root' });

    const resumen = dom.crearElemento('div', {
      className: 'negocio-resumen',
      attrs: { id: 'rvcGridResumen' }
    });
    root.appendChild(resumen);

    const toolbar = dom.crearElemento('div', { className: 'rvc-grid-toolbar' });

    const searchWrap = dom.crearElemento('div', { className: 'rvc-grid-search-wrap' });
    const searchInput = dom.crearElemento('input', {
      className: 'form-control form-control-sm',
      attrs: {
        type: 'search',
        id: 'rvcGridBuscar',
        placeholder: 'Buscar por nombre, barrio o categoría…',
        'aria-label': 'Buscar comercios por nombre, barrio o categoría',
        value: estadoGrid.busqueda
      }
    });
    searchWrap.appendChild(searchInput);
    toolbar.appendChild(searchWrap);

    const catSelect = dom.crearElemento('select', {
      className: 'form-select form-select-sm rvc-grid-select',
      attrs: { id: 'rvcGridCategoria', 'aria-label': 'Filtrar por categoría' }
    });
    [
      { value: 'todas', label: 'Todas las categorías' },
      { value: 'Bordados y Artesanía', label: 'Bordados y Artesanía' },
      { value: 'Café y Gastronomía', label: 'Café y Gastronomía' },
      { value: 'Historia y Cultura', label: 'Historia y Cultura' }
    ].forEach(function (cat) {
      const opt = dom.crearElemento('option', {
        text: cat.label,
        attrs: { value: cat.value }
      });
      if (cat.value === estadoGrid.categoria) opt.selected = true;
      catSelect.appendChild(opt);
    });
    toolbar.appendChild(catSelect);

    const origenSelect = dom.crearElemento('select', {
      className: 'form-select form-select-sm rvc-grid-select',
      attrs: { id: 'rvcGridOrigen', 'aria-label': 'Filtrar por origen' }
    });
    [
      { value: 'todos', label: 'Todos los orígenes' },
      { value: 'base', label: 'Base' },
      { value: 'manual', label: 'Inscritos por mí' }
    ].forEach(function (ori) {
      const opt = dom.crearElemento('option', {
        text: ori.label,
        attrs: { value: ori.value }
      });
      if (ori.value === estadoGrid.origen) opt.selected = true;
      origenSelect.appendChild(opt);
    });
    toolbar.appendChild(origenSelect);

    const btnLimpiar = dom.crearElemento('button', {
      className: 'btn btn-sm btn-outline-secondary',
      text: 'Limpiar filtros',
      attrs: { type: 'button', id: 'rvcGridLimpiar' }
    });
    toolbar.appendChild(btnLimpiar);

    root.appendChild(toolbar);

    const bodyWrap = dom.crearElemento('div', {
      attrs: { id: 'rvcGridContenido' }
    });
    root.appendChild(bodyWrap);

    contenedor.appendChild(root);

    searchInput.addEventListener('input', function () {
      if (debounceTimer) global.clearTimeout(debounceTimer);
      debounceTimer = global.setTimeout(function () {
        estadoGrid.busqueda = searchInput.value;
        estadoGrid.pagina = 1;
        actualizarContenidoGrid(contenedor, ui.filtroMunicipio ? ui.filtroMunicipio.value : 'todos');
      }, 200);
    });

    catSelect.addEventListener('change', function () {
      estadoGrid.categoria = catSelect.value;
      estadoGrid.pagina = 1;
      actualizarContenidoGrid(contenedor, ui.filtroMunicipio ? ui.filtroMunicipio.value : 'todos');
    });

    origenSelect.addEventListener('change', function () {
      estadoGrid.origen = origenSelect.value;
      estadoGrid.pagina = 1;
      actualizarContenidoGrid(contenedor, ui.filtroMunicipio ? ui.filtroMunicipio.value : 'todos');
    });

    btnLimpiar.addEventListener('click', function () {
      limpiarFiltrosGrid(contenedor, ui);
    });
  }

  function limpiarFiltrosGrid(contenedor, ui) {
    estadoGrid.busqueda = '';
    estadoGrid.categoria = 'todas';
    estadoGrid.origen = 'todos';
    estadoGrid.pagina = 1;

    const searchInput = contenedor.querySelector('#rvcGridBuscar');
    const catSelect = contenedor.querySelector('#rvcGridCategoria');
    const origenSelect = contenedor.querySelector('#rvcGridOrigen');
    if (searchInput) searchInput.value = '';
    if (catSelect) catSelect.value = 'todas';
    if (origenSelect) origenSelect.value = 'todos';
    if (ui && ui.filtroMunicipio) {
      ui.filtroMunicipio.value = 'todos';
      ui.filtroMunicipio.dispatchEvent(new Event('change'));
    }

    actualizarContenidoGrid(contenedor, ui && ui.filtroMunicipio ? ui.filtroMunicipio.value : 'todos');
  }

  function filtrarYOrdenar(negocios) {
    const query = normalizarTexto(estadoGrid.busqueda);

    const filtrados = negocios.filter(function (item) {
      if (estadoGrid.categoria !== 'todas' && item.categoria !== estadoGrid.categoria) {
        return false;
      }
      if (estadoGrid.origen === 'base' && item.esManual) {
        return false;
      }
      if (estadoGrid.origen === 'manual' && !item.esManual) {
        return false;
      }
      if (query) {
        const textoItem = normalizarTexto(
          [item.nombre, item.barrio, item.categoria, item.municipioNombre, item.menu].join(' ')
        );
        if (textoItem.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });

    const col = estadoGrid.ordenColumna;
    const dir = estadoGrid.ordenDir === 'desc' ? -1 : 1;

    return filtrados.slice().sort(function (a, b) {
      let va;
      let vb;

      if (col === 'precio' || col === 'duracion') {
        va = Number(a[col]) || 0;
        vb = Number(b[col]) || 0;
        return (va - vb) * dir;
      }

      if (col === 'origen') {
        va = a.esManual ? 1 : 0;
        vb = b.esManual ? 1 : 0;
        return (va - vb) * dir;
      }

      const campoMap = {
        nombre: 'nombre',
        categoria: 'categoria',
        barrio: 'barrio',
        municipio: 'municipioNombre',
        horario: 'horario'
      };
      const prop = campoMap[col] || 'nombre';
      va = normalizarTexto(a[prop]);
      vb = normalizarTexto(b[prop]);
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  }

  function actualizarResumen(resumenEl, directorio) {
    const dom = RVC.dom;
    dom.limpiarContenedor(resumenEl);

    const etiquetaTotal =
      directorio.total === 1
        ? '1 comercio activo en la ruta'
        : directorio.total + ' comercios activos en la ruta';
    resumenEl.appendChild(dom.crearElemento('span', { className: 'fw-semibold', text: etiquetaTotal }));

    const textoManuales =
      directorio.totalManuales === 1
        ? '1 inscrito manualmente'
        : directorio.totalManuales + ' inscritos manualmente';
    resumenEl.appendChild(dom.crearElemento('span', { className: 'badge-propio', text: textoManuales }));
  }

  function actualizarContenidoGrid(contenedor, municipioFiltro) {
    if (!contenedor || !RVC.dom || !RVC.storage) return;

    const dom = RVC.dom;
    const directorio = RVC.storage.obtenerDirectorioNegocios(municipioFiltro);
    const resumenEl = contenedor.querySelector('#rvcGridResumen');
    const contenidoEl = contenedor.querySelector('#rvcGridContenido');
    if (!resumenEl || !contenidoEl) return;

    actualizarResumen(resumenEl, directorio);
    dom.limpiarContenedor(contenidoEl);

    const ordenados = filtrarYOrdenar(directorio.negocios);

    if (!ordenados.length) {
      const vacio = dom.crearElemento('div', { className: 'rvc-grid-empty' });
      vacio.appendChild(
        dom.crearElemento('p', {
          className: 'fw-semibold mb-2',
          text: 'No encontramos comercios con esos filtros'
        })
      );
      vacio.appendChild(
        dom.crearElemento('button', {
          className: 'btn btn-sm rvc-btn-verde',
          text: 'Limpiar filtros',
          attrs: { type: 'button', id: 'rvcGridLimpiarVacio' }
        })
      );
      contenidoEl.appendChild(vacio);
      return;
    }

    const total = ordenados.length;
    const totalPaginas = Math.max(1, Math.ceil(total / estadoGrid.porPagina));
    if (estadoGrid.pagina > totalPaginas) {
      estadoGrid.pagina = totalPaginas;
    }
    const inicio = (estadoGrid.pagina - 1) * estadoGrid.porPagina;
    const fin = Math.min(inicio + estadoGrid.porPagina, total);
    const paginaActual = ordenados.slice(inicio, fin);

    const scrollWrap = dom.crearElemento('div', { className: 'rvc-grid-scroll' });
    const table = dom.crearElemento('table', { className: 'rvc-grid-table' });

    const thead = dom.crearElemento('thead');
    const trHead = dom.crearElemento('tr');
    const columnas = [
      { id: 'nombre', label: 'Nombre', sortable: true },
      { id: 'categoria', label: 'Categoría', sortable: true },
      { id: 'barrio', label: 'Barrio', sortable: true },
      { id: 'municipio', label: 'Municipio', sortable: true },
      { id: 'precio', label: 'Desde (COP)', sortable: true },
      { id: 'duracion', label: 'Duración', sortable: true },
      { id: 'horario', label: 'Horario', sortable: true },
      { id: 'origen', label: 'Origen', sortable: true },
      { id: 'acciones', label: 'Acciones', sortable: false }
    ];

    columnas.forEach(function (col) {
      const th = dom.crearElemento('th', { attrs: { scope: 'col' } });

      if (col.sortable) {
        const esActiva = estadoGrid.ordenColumna === col.id;
        th.setAttribute(
          'aria-sort',
          esActiva ? (estadoGrid.ordenDir === 'asc' ? 'ascending' : 'descending') : 'none'
        );
        const flecha = esActiva ? (estadoGrid.ordenDir === 'asc' ? ' ▲' : ' ▼') : ' ↕';
        th.appendChild(
          dom.crearElemento('button', {
            className: 'rvc-grid-sort-btn' + (esActiva ? ' is-active' : ''),
            text: col.label + flecha,
            attrs: { type: 'button' },
            dataset: { sort: col.id }
          })
        );
      } else {
        th.textContent = col.label;
      }

      trHead.appendChild(th);
    });

    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = dom.crearElemento('tbody');

    paginaActual.forEach(function (negocio) {
      const attrsTr = {};
      if (typeof negocio.lat === 'number' && typeof negocio.lng === 'number') {
        attrsTr.title = 'Ubicación: ' + negocio.lat.toFixed(4) + ', ' + negocio.lng.toFixed(4);
      }
      const tr = dom.crearElemento('tr', {
        attrs: attrsTr,
        dataset: {
          id: negocio.id || '',
          lat: typeof negocio.lat === 'number' ? String(negocio.lat) : '',
          lng: typeof negocio.lng === 'number' ? String(negocio.lng) : ''
        }
      });

      // Nombre + menú textual + archivo adjunto (imagen o PDF)
      const tdNombre = dom.crearElemento('td', { attrs: { 'data-label': 'Nombre' } });
      const nombreWrap = dom.crearElemento('div');
      nombreWrap.appendChild(dom.crearElemento('span', { className: 'fw-semibold', text: negocio.nombre }));

      if (negocio.menu) {
        nombreWrap.appendChild(
          dom.crearElemento('span', {
            className: 'd-block small text-muted mt-1',
            text: negocio.menu
          })
        );
      }

      if (negocio.menuArchivoData) {
        const esImagen = /^data:image\//i.test(negocio.menuArchivoData);
        const linkArchivo = dom.crearElemento('a', {
          className: 'd-inline-block small fw-semibold mt-1 text-decoration-none',
          text: esImagen ? 'Ver foto del menú' : 'Ver menú (PDF)',
          attrs: {
            href: negocio.menuArchivoData,
            target: '_blank',
            rel: 'noopener noreferrer',
            download: negocio.menuArchivoNombre || 'menu'
          }
        });
        nombreWrap.appendChild(linkArchivo);
      }

      tdNombre.appendChild(nombreWrap);
      tr.appendChild(tdNombre);

      const tdCat = dom.crearElemento('td', { attrs: { 'data-label': 'Categoría' } });
      tdCat.appendChild(dom.crearElemento('span', { className: 'badge-categoria', text: negocio.categoria }));
      tr.appendChild(tdCat);

      tr.appendChild(
        dom.crearElemento('td', {
          text: negocio.barrio || 'Centro',
          attrs: { 'data-label': 'Barrio' }
        })
      );

      tr.appendChild(
        dom.crearElemento('td', {
          text: negocio.municipioNombre || negocio.municipio || 'Cartago',
          attrs: { 'data-label': 'Municipio' }
        })
      );

      tr.appendChild(
        dom.crearElemento('td', {
          className: 'fw-semibold',
          text: dom.formatearCOP(negocio.precio),
          attrs: { 'data-label': 'Desde (COP)' }
        })
      );

      tr.appendChild(
        dom.crearElemento('td', {
          text: dom.formatearDuracion(negocio.duracion),
          attrs: { 'data-label': 'Duración' }
        })
      );

      tr.appendChild(
        dom.crearElemento('td', {
          className: 'small',
          text: negocio.horario || 'Por confirmar',
          attrs: { 'data-label': 'Horario' }
        })
      );

      const tdOrigen = dom.crearElemento('td', { attrs: { 'data-label': 'Origen' } });
      tdOrigen.appendChild(
        dom.crearElemento('span', {
          className: negocio.esManual ? 'badge-propio' : 'badge-municipio',
          text: negocio.esManual ? 'Inscrito por mí' : 'Base'
        })
      );
      tr.appendChild(tdOrigen);

      const tdAcciones = dom.crearElemento('td', {
        className: 'rvc-grid-acciones',
        attrs: { 'data-label': 'Acciones' }
      });

      const urlWhatsapp = dom.construirUrlWhatsapp(negocio.whatsapp, negocio.nombre);
      if (urlWhatsapp) {
        tdAcciones.appendChild(
          dom.crearElemento('a', {
            className: 'btn btn-sm rvc-btn-whatsapp',
            text: 'WhatsApp',
            attrs: {
              href: urlWhatsapp,
              target: '_blank',
              rel: 'noopener noreferrer',
              'aria-label': 'Contactar por WhatsApp a ' + negocio.nombre
            }
          })
        );
      }

      if (negocio.esManual && negocio.id) {
        tdAcciones.appendChild(
          dom.crearElemento('button', {
            className: 'btn btn-sm btn-outline-danger',
            text: negocio.protegidoConPin ? 'Eliminar 🔒' : 'Eliminar',
            attrs: {
              type: 'button',
              'aria-label': 'Eliminar negocio ' + negocio.nombre
            },
            dataset: {
              action: 'eliminar',
              id: negocio.id
            }
          })
        );
      }

      tr.appendChild(tdAcciones);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    scrollWrap.appendChild(table);
    contenidoEl.appendChild(scrollWrap);

    const pagBar = dom.crearElemento('div', { className: 'rvc-grid-pagination' });
    pagBar.appendChild(
      dom.crearElemento('span', {
        className: 'small text-muted',
        text: 'Mostrando ' + (inicio + 1) + '–' + fin + ' de ' + total + ' comercios'
      })
    );

    const pagControles = dom.crearElemento('div', { className: 'rvc-grid-pag-controls' });

    const sizeSelect = dom.crearElemento('select', {
      className: 'form-select form-select-sm rvc-grid-pagesize',
      attrs: { 'aria-label': 'Filas por página', id: 'rvcGridPorPagina' }
    });
    [5, 10, 25].forEach(function (n) {
      const opt = dom.crearElemento('option', {
        text: n + ' / pág',
        attrs: { value: String(n) }
      });
      if (n === estadoGrid.porPagina) opt.selected = true;
      sizeSelect.appendChild(opt);
    });
    pagControles.appendChild(sizeSelect);

    pagControles.appendChild(
      dom.crearElemento('button', {
        className: 'btn btn-sm btn-outline-secondary',
        text: 'Anterior',
        attrs: {
          type: 'button',
          disabled: estadoGrid.pagina <= 1 ? 'disabled' : null
        },
        dataset: { page: String(estadoGrid.pagina - 1) }
      })
    );

    for (let p = 1; p <= totalPaginas; p += 1) {
      pagControles.appendChild(
        dom.crearElemento('button', {
          className:
            'btn btn-sm ' +
            (p === estadoGrid.pagina ? 'rvc-btn-verde' : 'btn-outline-secondary'),
          text: String(p),
          attrs: { type: 'button' },
          dataset: { page: String(p) }
        })
      );
    }

    pagControles.appendChild(
      dom.crearElemento('button', {
        className: 'btn btn-sm btn-outline-secondary',
        text: 'Siguiente',
        attrs: {
          type: 'button',
          disabled: estadoGrid.pagina >= totalPaginas ? 'disabled' : null
        },
        dataset: { page: String(estadoGrid.pagina + 1) }
      })
    );

    pagBar.appendChild(pagControles);
    contenidoEl.appendChild(pagBar);
  }

  function renderizarListaNegocios(contenedor, municipioFiltro) {
    if (!contenedor || !RVC.dom || !RVC.storage) {
      return;
    }
    const filtroEl = document.getElementById('filtroMunicipioNegocios');
    asegurarEstructuraGrid(contenedor, { filtroMunicipio: filtroEl });
    actualizarContenidoGrid(contenedor, municipioFiltro);
  }

  function notificarActualizacion(tipo, negocio) {
    global.dispatchEvent(
      new CustomEvent('rvc:negocios-actualizados', {
        detail: {
          tipo: tipo,
          negocio: negocio || null
        }
      })
    );
  }

  function obtenerFiltroActual(ui) {
    return ui.filtroMunicipio ? ui.filtroMunicipio.value : 'todos';
  }

  function manejarGuardar(ui) {
    if (!RVC.validacion || !RVC.storage || !RVC.alertas) {
      return;
    }

    const resultadoValidacion = RVC.validacion.validarFormularioNegocio(ui.campos);

    if (!resultadoValidacion.valido) {
      RVC.validacion.marcarCamposInvalidos(ui.campos, resultadoValidacion.camposInvalidos);
      RVC.alertas.mostrarAlerta(ui.alerta, {
        tipo: 'danger',
        titulo: 'Revisa los datos del formulario',
        mensaje: 'Completa todos los campos obligatorios antes de inscribir el negocio:',
        detalles: resultadoValidacion.errores
      });

      if (resultadoValidacion.camposInvalidos.length > 0) {
        resultadoValidacion.camposInvalidos[0].focus();
      }
      return;
    }

    const nuevo = Object.assign({}, resultadoValidacion.negocio);

    // Prevenir duplicados por municipio + nombre + barrio
    const claveNueva = claveNegocio(nuevo);
    const locales = RVC.storage.leerNegociosLocales();
    const directorio = RVC.storage.obtenerDirectorioNegocios('todos');
    const existentes = (Array.isArray(locales) ? locales : []).concat(
      directorio && Array.isArray(directorio.negocios) ? directorio.negocios : []
    );
    const yaExiste = existentes.some(function (item) {
      return claveNegocio(item) === claveNueva;
    });

    if (yaExiste) {
      RVC.validacion.marcarCamposInvalidos(
        ui.campos,
        [ui.campos.nombre, ui.campos.barrio].filter(Boolean)
      );
      RVC.alertas.mostrarAlerta(ui.alerta, {
        tipo: 'warning',
        titulo: 'Este negocio ya está inscrito',
        mensaje:
          'Ya existe «' +
          nuevo.nombre +
          '» en ' +
          nuevo.barrio +
          '. Cambia el nombre o el barrio si es otro local.'
      });
      if (ui.campos.nombre) ui.campos.nombre.focus();
      return;
    }

    if (ui.campos.menu && ui.campos.menu.value.trim()) {
      nuevo.menu = RVC.validacion.sanitizarTexto(ui.campos.menu.value, 400);
    }

    const finalizarGuardado = function (payloadFinal) {
      const continuarPersistencia = function (payloadSeguro) {
        const guardado = RVC.storage.guardarNegocioLocal(payloadSeguro);

        if (!guardado.ok) {
          RVC.alertas.mostrarAlerta(ui.alerta, {
            tipo: 'warning',
            titulo: 'No se pudo guardar el negocio',
            mensaje: guardado.error || 'Verifica los permisos o espacio del almacenamiento local.'
          });
          return;
        }

        const municipioCfg =
          RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
            ? RVC.config.obtenerMunicipioConfig(guardado.negocio.municipio)
            : { nombre: 'Cartago' };

        limpiarFormulario(ui);
        renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));

        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'success',
          titulo: '¡Negocio inscrito con éxito!',
          mensaje:
            '«' +
            guardado.negocio.nombre +
            '» quedó registrado en ' +
            municipioCfg.nombre +
            (guardado.negocio.pinHash ? ' protegido con tu PIN de propietario' : '') +
            ' y ya entra automáticamente en las rutas y en la tabla de Comercios.'
        });

        notificarActualizacion('creado', guardado.negocio);
      };

      if (resultadoValidacion.pinPlano && RVC.seguridad && typeof RVC.seguridad.crearHashPin === 'function') {
        RVC.seguridad.crearHashPin(resultadoValidacion.pinPlano).then(function (cred) {
          payloadFinal.pinSalt = cred.pinSalt;
          payloadFinal.pinHash = cred.pinHash;
          continuarPersistencia(payloadFinal);
        });
      } else {
        continuarPersistencia(payloadFinal);
      }
    };

    const archivoInput = ui.campos.menuArchivo;
    const archivo = archivoInput && archivoInput.files && archivoInput.files[0];

    if (archivo) {
      if (archivo.size > MAX_MENU_BYTES) {
        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'warning',
          titulo: 'Archivo muy pesado',
          mensaje: 'La foto o PDF del menú debe pesar máximo 800 KB.'
        });
        return;
      }
      if (archivo.type && TIPOS_ARCHIVO_PERMITIDOS.indexOf(archivo.type) === -1) {
        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'warning',
          titulo: 'Formato no permitido',
          mensaje: 'Sube una imagen (JPG, PNG, WEBP, GIF) o un archivo PDF.'
        });
        return;
      }

      if (typeof global.FileReader === 'function') {
        const lector = new global.FileReader();
        lector.onload = function () {
          nuevo.menuArchivoNombre = RVC.validacion.sanitizarTexto(archivo.name, 100);
          nuevo.menuArchivoData = typeof lector.result === 'string' ? lector.result : '';
          finalizarGuardado(nuevo);
        };
        lector.onerror = function () {
          RVC.alertas.mostrarAlerta(ui.alerta, {
            tipo: 'danger',
            titulo: 'Error al leer el archivo',
            mensaje: 'No se pudo procesar el archivo del menú. Intenta con otro o guárdalo sin adjunto.'
          });
        };
        lector.readAsDataURL(archivo);
        return;
      }
    }

    finalizarGuardado(nuevo);
  }

  function manejarClickLista(event, ui) {
    const btnLimpiarVacio = event.target.closest('#rvcGridLimpiarVacio');
    if (btnLimpiarVacio) {
      limpiarFiltrosGrid(ui.lista, ui);
      return;
    }

    const btnSort = event.target.closest('button[data-sort]');
    if (btnSort && ui.lista.contains(btnSort)) {
      const col = btnSort.dataset.sort;
      if (estadoGrid.ordenColumna === col) {
        estadoGrid.ordenDir = estadoGrid.ordenDir === 'asc' ? 'desc' : 'asc';
      } else {
        estadoGrid.ordenColumna = col;
        estadoGrid.ordenDir = 'asc';
      }
      estadoGrid.pagina = 1;
      actualizarContenidoGrid(ui.lista, obtenerFiltroActual(ui));
      return;
    }

    const btnPage = event.target.closest('button[data-page]');
    if (btnPage && ui.lista.contains(btnPage) && !btnPage.disabled) {
      const nuevaPag = Number(btnPage.dataset.page);
      if (Number.isFinite(nuevaPag) && nuevaPag >= 1) {
        estadoGrid.pagina = nuevaPag;
        actualizarContenidoGrid(ui.lista, obtenerFiltroActual(ui));
      }
      return;
    }

    const boton = event.target.closest('button[data-action="eliminar"]');
    if (!boton || !ui.lista.contains(boton)) {
      return;
    }

    const idNegocio = boton.dataset.id;
    if (!idNegocio || !RVC.storage) {
      return;
    }

    solicitarEliminacionSegura(idNegocio, ui);
  }

  function mostrarErrorModal(ui, texto) {
    if (!ui.modalError) return;
    ui.modalError.textContent = texto || '';
    ui.modalError.classList.toggle('d-none', !texto);
  }

  function cerrarModalEliminar(ui) {
    if (ui.modalEliminar && global.bootstrap && global.bootstrap.Modal) {
      const inst = global.bootstrap.Modal.getInstance(ui.modalEliminar);
      if (inst) inst.hide();
    }
    eliminacionPendiente = null;
  }

  function ejecutarEliminacionConfirmada(idNegocio, ui) {
    const destinoAlerta = ui.alertaComercios || ui.alerta;
    const resultado = RVC.storage.eliminarNegocioLocal(idNegocio);

    if (RVC.seguridad) {
      RVC.seguridad.limpiarIntentos(idNegocio);
    }

    cerrarModalEliminar(ui);

    if (!resultado.ok) {
      if (RVC.alertas && resultado.error) {
        RVC.alertas.mostrarAlerta(destinoAlerta, {
          tipo: 'warning',
          titulo: 'No se pudo eliminar',
          mensaje: resultado.error
        });
      }
      return;
    }

    renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));

    if (RVC.alertas && resultado.eliminado) {
      RVC.alertas.mostrarAlerta(destinoAlerta, {
        tipo: 'info',
        titulo: 'Negocio eliminado',
        mensaje: '«' + resultado.eliminado.nombre + '» fue retirado tras verificar tu identidad.',
        autoCerrarMs: 4500
      });
    }

    notificarActualizacion('eliminado', resultado.eliminado);
  }

  function solicitarEliminacionSegura(idNegocio, ui) {
    const cred =
      typeof RVC.storage.obtenerCredencialesNegocio === 'function'
        ? RVC.storage.obtenerCredencialesNegocio(idNegocio)
        : null;

    if (!cred) return;

    // Si el modal no existe en el DOM (entorno mínimo), no permite eliminar sin verificación si tiene PIN
    if (!ui.modalEliminar || !ui.modalInput) {
      if (!cred.protegidoConPin) {
        ejecutarEliminacionConfirmada(idNegocio, ui);
      }
      return;
    }

    eliminacionPendiente = cred;
    ui.modalInput.value = '';
    mostrarErrorModal(ui, '');

    if (ui.modalNombre) {
      ui.modalNombre.textContent = cred.nombre;
    }

    if (cred.protegidoConPin) {
      if (ui.modalLabel) ui.modalLabel.textContent = 'Ingresa tu PIN de propietario (4 a 6 dígitos)';
      if (ui.modalAyuda) {
        ui.modalAyuda.textContent =
          'Este negocio está protegido. Solo quien registró el PIN puede eliminarlo.';
      }
      ui.modalInput.setAttribute('type', 'password');
      ui.modalInput.setAttribute('inputmode', 'numeric');
      ui.modalInput.setAttribute('maxlength', '6');
      ui.modalInput.setAttribute('placeholder', '••••');
    } else {
      if (ui.modalLabel) ui.modalLabel.textContent = 'Escribe el nombre exacto del negocio para confirmar';
      if (ui.modalAyuda) {
        ui.modalAyuda.textContent =
          'Este negocio fue registrado antes de activar PIN. Confirma escribiendo su nombre para evitar borrados accidentales.';
      }
      ui.modalInput.setAttribute('type', 'text');
      ui.modalInput.setAttribute('inputmode', 'text');
      ui.modalInput.setAttribute('maxlength', '80');
      ui.modalInput.setAttribute('placeholder', cred.nombre);
    }

    if (global.bootstrap && global.bootstrap.Modal) {
      const modal = global.bootstrap.Modal.getOrCreateInstance(ui.modalEliminar);
      modal.show();
    }
  }

  function manejarConfirmarEliminacion(ui) {
    if (!eliminacionPendiente || !ui.modalInput) return;

    const cred = eliminacionPendiente;
    const valorIngresado = String(ui.modalInput.value || '').trim();

    if (cred.protegidoConPin) {
      if (RVC.seguridad) {
        const bloqueoSeg = RVC.seguridad.obtenerBloqueoRestanteSeg(cred.id);
        if (bloqueoSeg > 0) {
          mostrarErrorModal(
            ui,
            'Demasiados intentos fallidos. Espera ' + bloqueoSeg + ' segundos para volver a intentar.'
          );
          return;
        }
      }

      if (!/^\d{4,6}$/.test(valorIngresado)) {
        mostrarErrorModal(ui, 'Ingresa un PIN numérico de 4 a 6 dígitos.');
        return;
      }

      if (RVC.seguridad && typeof RVC.seguridad.verificarPin === 'function') {
        RVC.seguridad.verificarPin(valorIngresado, cred.pinSalt, cred.pinHash).then(function (esValido) {
          if (!esValido) {
            const estado = RVC.seguridad.registrarIntentoFallido(cred.id);
            if (estado.bloqueadoSeg > 0) {
              mostrarErrorModal(
                ui,
                'PIN incorrecto. Bloqueado temporalmente por ' + estado.bloqueadoSeg + ' segundos.'
              );
            } else {
              mostrarErrorModal(
                ui,
                'PIN incorrecto. Te quedan ' +
                  estado.restantes +
                  (estado.restantes === 1 ? ' intento.' : ' intentos.')
              );
            }
            ui.modalInput.value = '';
            ui.modalInput.focus();
            return;
          }

          ejecutarEliminacionConfirmada(cred.id, ui);
        });
      }
      return;
    }

    // Negocio antiguo sin PIN: validar nombre escrito
    if (normalizarTexto(valorIngresado) !== normalizarTexto(cred.nombre)) {
      mostrarErrorModal(ui, 'El nombre no coincide. Escribe «' + cred.nombre + '» para confirmar.');
      return;
    }

    ejecutarEliminacionConfirmada(cred.id, ui);
  }

  function manejarCambioLista(event, ui) {
    if (event.target && event.target.id === 'rvcGridPorPagina') {
      const valor = Number(event.target.value);
      if (Number.isFinite(valor) && valor > 0) {
        estadoGrid.porPagina = valor;
        estadoGrid.pagina = 1;
        actualizarContenidoGrid(ui.lista, obtenerFiltroActual(ui));
      }
    }
  }

  function inicializarNegocios() {
    const ui = obtenerElementos();

    if (!ui.lista && !ui.btnGuardar) {
      return;
    }

    if (ui.btnGuardar) {
      ui.btnGuardar.addEventListener('click', function () {
        manejarGuardar(ui);
      });
    }

    if (ui.form) {
      ui.form.addEventListener('submit', function (event) {
        event.preventDefault();
        manejarGuardar(ui);
      });
    }

    if (ui.filtroMunicipio) {
      ui.filtroMunicipio.addEventListener('change', function () {
        estadoGrid.pagina = 1;
        renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));
      });
    }

    Object.keys(ui.campos).forEach(function (clave) {
      const campo = ui.campos[clave];
      if (!campo) return;
      campo.addEventListener('input', function () {
        if (campo.classList.contains('is-invalid')) {
          campo.classList.remove('is-invalid');
          campo.removeAttribute('aria-invalid');
        }
      });
    });

    if (ui.btnTogglePin && ui.campos.pin) {
      ui.btnTogglePin.addEventListener('click', function () {
        const esPassword = ui.campos.pin.getAttribute('type') !== 'text';
        ui.campos.pin.setAttribute('type', esPassword ? 'text' : 'password');
        ui.btnTogglePin.textContent = esPassword ? 'Ocultar' : 'Ver';
      });
    }

    if (ui.btnConfirmarEliminar) {
      ui.btnConfirmarEliminar.addEventListener('click', function () {
        manejarConfirmarEliminacion(ui);
      });
    }

    if (ui.modalInput) {
      ui.modalInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          manejarConfirmarEliminacion(ui);
        }
      });
    }

    if (ui.lista) {
      ui.lista.addEventListener('click', function (event) {
        manejarClickLista(event, ui);
      });
      ui.lista.addEventListener('change', function (event) {
        manejarCambioLista(event, ui);
      });
      renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));
    }
  }

  RVC.negocios = Object.freeze({
    init: inicializarNegocios,
    normalizarTexto: normalizarTexto,
    renderizarLista: function () {
      const lista = document.getElementById('listaNegocios');
      const filtro = document.getElementById('filtroMunicipioNegocios');
      renderizarListaNegocios(lista, filtro ? filtro.value : 'todos');
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarNegocios);
  } else {
    inicializarNegocios();
  }
})(window);
