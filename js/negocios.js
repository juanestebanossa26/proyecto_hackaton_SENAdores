(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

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

  function normalizarTexto(texto) {
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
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
        whatsapp: document.getElementById('negWhatsapp'),
        menu: document.getElementById('negMenu'),
        menuArchivo: document.getElementById('negMenuArchivo')
      },
      filtroMunicipio: document.getElementById('filtroMunicipioNegocios'),
      btnGuardar: document.getElementById('btnGuardarNegocio'),
      alerta: document.getElementById('alertaNegocio'),
      lista: document.getElementById('listaNegocios')
    };
  }

  function limpiarFormulario(ui) {
    if (ui.form && typeof ui.form.reset === 'function') {
      ui.form.reset();
    } else {
      Object.keys(ui.campos).forEach(function (clave) {
        const campo = ui.campos[clave];
        if (!campo) return;
        if (campo.tagName === 'SELECT') {
          campo.selectedIndex = 0;
        } else {
          campo.value = '';
        }
      });
    }

    if (RVC.validacion) {
      RVC.validacion.limpiarErroresFormulario(ui.campos);
    }
  }

  function asegurarEstructuraGrid(contenedor, ui) {
    if (contenedor.querySelector('.rvc-grid-root')) {
      return;
    }

    const dom = RVC.dom;
    dom.limpiarContenedor(contenedor);

    const root = dom.crearElemento('div', { className: 'rvc-grid-root' });

    // Resumen superior
    const resumen = dom.crearElemento('div', {
      className: 'negocio-resumen',
      attrs: { id: 'rvcGridResumen' }
    });
    root.appendChild(resumen);

    // Barra de filtros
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
    const categorias = [
      { value: 'todas', label: 'Todas las categorías' },
      { value: 'Bordados y Artesanía', label: 'Bordados y Artesanía' },
      { value: 'Café y Gastronomía', label: 'Café y Gastronomía' },
      { value: 'Historia y Cultura', label: 'Historia y Cultura' }
    ];
    categorias.forEach(function (cat) {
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

    // Contenedor con scroll interno para tabla + estado vacío + paginación
    const bodyWrap = dom.crearElemento('div', {
      attrs: { id: 'rvcGridContenido' }
    });
    root.appendChild(bodyWrap);

    contenedor.appendChild(root);

    // Eventos de la barra de filtros (conservan el foco al escribir)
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
    if (ui && ui.filtroMunicipio) ui.filtroMunicipio.value = 'todos';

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
          [item.nombre, item.barrio, item.categoria, item.municipioNombre].join(' ')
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

    // Tabla con scroll interno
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
      const th = dom.crearElemento('th', {
        attrs: { scope: 'col' }
      });

      if (col.sortable) {
        const esActiva = estadoGrid.ordenColumna === col.id;
        th.setAttribute(
          'aria-sort',
          esActiva ? (estadoGrid.ordenDir === 'asc' ? 'ascending' : 'descending') : 'none'
        );
        const flecha = esActiva ? (estadoGrid.ordenDir === 'asc' ? ' ▲' : ' ▼') : ' ↕';
        const btnSort = dom.crearElemento('button', {
          className: 'rvc-grid-sort-btn' + (esActiva ? ' is-active' : ''),
          text: col.label + flecha,
          attrs: { type: 'button' },
          dataset: { sort: col.id }
        });
        th.appendChild(btnSort);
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

      // Nombre (+ menú si existe)
      const tdNombre = dom.crearElemento('td', { attrs: { 'data-label': 'Nombre' } });
      tdNombre.appendChild(dom.crearElemento('span', { className: 'fw-semibold', text: negocio.nombre }));
      if (negocio.menu) {
        tdNombre.appendChild(
          dom.crearElemento('span', {
            className: 'd-block small text-muted',
            text: negocio.menu
          })
        );
      }
      tr.appendChild(tdNombre);

      // Categoría
      const tdCat = dom.crearElemento('td', { attrs: { 'data-label': 'Categoría' } });
      tdCat.appendChild(
        dom.crearElemento('span', {
          className: 'badge-categoria',
          text: negocio.categoria
        })
      );
      tr.appendChild(tdCat);

      // Barrio
      tr.appendChild(
        dom.crearElemento('td', {
          text: negocio.barrio || 'Centro',
          attrs: { 'data-label': 'Barrio' }
        })
      );

      // Municipio
      tr.appendChild(
        dom.crearElemento('td', {
          text: negocio.municipioNombre || negocio.municipio || 'Cartago',
          attrs: { 'data-label': 'Municipio' }
        })
      );

      // Desde (COP)
      tr.appendChild(
        dom.crearElemento('td', {
          className: 'fw-semibold',
          text: dom.formatearCOP(negocio.precio),
          attrs: { 'data-label': 'Desde (COP)' }
        })
      );

      // Duración
      tr.appendChild(
        dom.crearElemento('td', {
          text: dom.formatearDuracion(negocio.duracion),
          attrs: { 'data-label': 'Duración' }
        })
      );

      // Horario
      tr.appendChild(
        dom.crearElemento('td', {
          className: 'small',
          text: negocio.horario || 'Por confirmar',
          attrs: { 'data-label': 'Horario' }
        })
      );

      // Origen
      const tdOrigen = dom.crearElemento('td', { attrs: { 'data-label': 'Origen' } });
      tdOrigen.appendChild(
        dom.crearElemento('span', {
          className: negocio.esManual ? 'badge-propio' : 'badge-municipio',
          text: negocio.esManual ? 'Inscrito por mí' : 'Base'
        })
      );
      tr.appendChild(tdOrigen);

      // Acciones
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
            text: 'Eliminar',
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

    // Barra de paginación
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

    const btnPrev = dom.crearElemento('button', {
      className: 'btn btn-sm btn-outline-secondary',
      text: 'Anterior',
      attrs: {
        type: 'button',
        disabled: estadoGrid.pagina <= 1 ? 'disabled' : null
      },
      dataset: { page: String(estadoGrid.pagina - 1) }
    });
    pagControles.appendChild(btnPrev);

    for (let p = 1; p <= totalPaginas; p += 1) {
      const btnNum = dom.crearElemento('button', {
        className:
          'btn btn-sm ' +
          (p === estadoGrid.pagina ? 'rvc-btn-verde' : 'btn-outline-secondary'),
        text: String(p),
        attrs: { type: 'button' },
        dataset: { page: String(p) }
      });
      pagControles.appendChild(btnNum);
    }

    const btnNext = dom.crearElemento('button', {
      className: 'btn btn-sm btn-outline-secondary',
      text: 'Siguiente',
      attrs: {
        type: 'button',
        disabled: estadoGrid.pagina >= totalPaginas ? 'disabled' : null
      },
      dataset: { page: String(estadoGrid.pagina + 1) }
    });
    pagControles.appendChild(btnNext);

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

    const negocioPayload = Object.assign({}, resultadoValidacion.negocio);
    if (ui.campos.menu && ui.campos.menu.value.trim()) {
      negocioPayload.menu = ui.campos.menu.value.trim();
    }

    const finalizarGuardado = function (payloadFinal) {
      const guardado = RVC.storage.guardarNegocioLocal(payloadFinal);

      if (!guardado.ok) {
        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'warning',
          titulo: 'No se pudo guardar el negocio',
          mensaje: guardado.error || 'Verifica los permisos de almacenamiento del navegador.'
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
          ' y ya entra automáticamente en las rutas y en la tabla de Comercios.'
      });

      notificarActualizacion('creado', guardado.negocio);
    };

    const archivoInput = ui.campos.menuArchivo;
    const archivo = archivoInput && archivoInput.files && archivoInput.files[0];

    if (archivo) {
      if (archivo.size > 800 * 1024) {
        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'warning',
          titulo: 'Archivo muy pesado',
          mensaje: 'El archivo del menú debe pesar máximo 800 KB.'
        });
        return;
      }
      const lector = new global.FileReader();
      lector.onload = function () {
        negocioPayload.menuArchivoNombre = archivo.name;
        negocioPayload.menuArchivoData = lector.result;
        finalizarGuardado(negocioPayload);
      };
      lector.readAsDataURL(archivo);
      return;
    }

    finalizarGuardado(negocioPayload);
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

    const resultado = RVC.storage.eliminarNegocioLocal(idNegocio);
    if (!resultado.ok) {
      if (RVC.alertas && resultado.error) {
        RVC.alertas.mostrarAlerta(ui.alerta, {
          tipo: 'warning',
          titulo: 'No se pudo eliminar',
          mensaje: resultado.error
        });
      }
      return;
    }

    renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));

    if (RVC.alertas && resultado.eliminado) {
      RVC.alertas.mostrarAlerta(ui.alerta, {
        tipo: 'info',
        titulo: 'Negocio eliminado',
        mensaje: '«' + resultado.eliminado.nombre + '» fue retirado de tus registros locales.',
        autoCerrarMs: 4500
      });
    }

    notificarActualizacion('eliminado', resultado.eliminado);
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

    if (ui.lista) {
      ui.lista.addEventListener('click', function (event) {
        manejarClickLista(event, ui);
      });
      ui.lista.addEventListener('change', function (event) {
        if (event.target && event.target.id === 'rvcGridPorPagina') {
          estadoGrid.porPagina = Number(event.target.value) || 10;
          estadoGrid.pagina = 1;
          actualizarContenidoGrid(ui.lista, obtenerFiltroActual(ui));
        }
      });
      renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));
    }
  }

  function renderComercios() {
    const lista = document.getElementById('listaNegocios');
    const filtro = document.getElementById('filtroMunicipioNegocios');
    renderizarListaNegocios(lista, filtro ? filtro.value : 'todos');
  }

  RVC.negocios = Object.freeze({
    init: inicializarNegocios,
    renderizarLista: renderComercios,
    renderComercios: renderComercios,
    normalizarTexto: normalizarTexto
  });

  global.renderComercios = renderComercios;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarNegocios);
  } else {
    inicializarNegocios();
  }
})(window);
