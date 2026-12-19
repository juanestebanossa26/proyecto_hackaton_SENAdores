(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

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
        whatsapp: document.getElementById('negWhatsapp')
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

  function crearTarjetaNegocio(negocio) {
    const dom = RVC.dom;
    const card = dom.crearElemento('article', {
      className: 'negocio-card',
      dataset: { id: negocio.id || '' }
    });

    const header = dom.crearElemento('div', { className: 'negocio-card-header' });
    const titulo = dom.crearElemento('h4', {
      className: 'negocio-nombre',
      text: negocio.nombre
    });
    const badges = dom.crearElemento('div', { className: 'negocio-badges' });

    if (negocio.municipioNombre) {
      badges.appendChild(
        dom.crearElemento('span', {
          className: 'badge-municipio',
          text: negocio.municipioNombre
        })
      );
    }

    badges.appendChild(
      dom.crearElemento('span', {
        className: 'badge-categoria',
        text: negocio.categoria
      })
    );

    if (negocio.esManual) {
      badges.appendChild(
        dom.crearElemento('span', {
          className: 'badge-propio',
          text: 'Inscrito manualmente'
        })
      );
    }

    header.appendChild(titulo);
    header.appendChild(badges);
    card.appendChild(header);

    const meta = dom.crearElemento('div', { className: 'negocio-meta' });
    const detalles = [
      'Barrio: ' + negocio.barrio,
      'Desde: ' + dom.formatearCOP(negocio.precio),
      'Visita: ' + dom.formatearDuracion(negocio.duracion),
      'Horario: ' + negocio.horario
    ];

    detalles.forEach(function (texto) {
      meta.appendChild(
        dom.crearElemento('span', {
          className: 'negocio-meta-item',
          text: texto
        })
      );
    });

    if (typeof negocio.lat === 'number' && typeof negocio.lng === 'number') {
      meta.appendChild(
        dom.crearElemento('span', {
          className: 'negocio-meta-item negocio-coords',
          text: 'Mapa: ' + negocio.lat.toFixed(4) + ', ' + negocio.lng.toFixed(4)
        })
      );
    }

    card.appendChild(meta);

    const acciones = dom.crearElemento('div', { className: 'negocio-acciones' });
    const urlWhatsapp = dom.construirUrlWhatsapp(negocio.whatsapp, negocio.nombre);

    if (urlWhatsapp) {
      const linkWhatsapp = dom.crearElemento('a', {
        className: 'btn btn-sm rvc-btn-whatsapp',
        text: 'Probar WhatsApp',
        attrs: {
          href: urlWhatsapp,
          target: '_blank',
          rel: 'noopener noreferrer',
          'aria-label': 'Abrir chat de prueba en WhatsApp con ' + negocio.nombre
        }
      });
      acciones.appendChild(linkWhatsapp);
    }

    if (negocio.esManual && negocio.id) {
      const btnEliminar = dom.crearElemento('button', {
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
      });
      acciones.appendChild(btnEliminar);
    }

    if (acciones.childNodes.length > 0) {
      card.appendChild(acciones);
    }

    return card;
  }

  function renderizarListaNegocios(contenedor, municipioFiltro) {
    if (!contenedor || !RVC.dom || !RVC.storage) {
      return;
    }

    const dom = RVC.dom;
    const directorio = RVC.storage.obtenerDirectorioNegocios(municipioFiltro);

    dom.limpiarContenedor(contenedor);

    if (!directorio.negocios.length) {
      const estadoVacio = dom.crearElemento('div', { className: 'negocio-vacio' });
      estadoVacio.appendChild(
        dom.crearElemento('p', {
          className: 'fw-semibold mb-1',
          text: 'Aún no hay comercios registrados en esta vista.'
        })
      );
      estadoVacio.appendChild(
        dom.crearElemento('p', {
          className: 'small text-muted mb-0',
          text: 'Inscribe tu taller, café o espacio cultural en el formulario y entrará de inmediato en las rutas de IA.'
        })
      );
      contenedor.appendChild(estadoVacio);
      return;
    }

    const fragmento = document.createDocumentFragment();

    const resumen = dom.crearElemento('div', { className: 'negocio-resumen' });
    const etiquetaTotal =
      directorio.total === 1
        ? '1 comercio activo en la ruta'
        : directorio.total + ' comercios activos en la ruta';
    resumen.appendChild(dom.crearElemento('span', { className: 'fw-semibold', text: etiquetaTotal }));

    if (directorio.totalManuales > 0) {
      const textoManuales =
        directorio.totalManuales === 1
          ? '1 inscrito manualmente'
          : directorio.totalManuales + ' inscritos manualmente';
      resumen.appendChild(dom.crearElemento('span', { className: 'badge-propio', text: textoManuales }));
    }

    fragmento.appendChild(resumen);

    directorio.negocios.forEach(function (negocio) {
      fragmento.appendChild(crearTarjetaNegocio(negocio));
    });

    contenedor.appendChild(fragmento);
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

  function claveNegocio(item) {
    function limpiar(valor) {
      return String(valor == null ? '' : valor)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ');
    }

    const municipio = limpiar(item && item.municipio) || 'cartago';
    const nombre = limpiar(item && item.nombre);
    const barrio = limpiar(item && item.barrio);
    return municipio + '|' + nombre + '|' + barrio;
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

    const nuevo = resultadoValidacion.negocio;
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
      if (ui.campos.nombre) {
        ui.campos.nombre.focus();
      }
      return;
    }

    const guardado = RVC.storage.guardarNegocioLocal(nuevo);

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
        ' (' +
        guardado.negocio.lat.toFixed(4) +
        ', ' +
        guardado.negocio.lng.toFixed(4) +
        ') y ya entra automáticamente en las rutas generadas por la IA.'
    });

    notificarActualizacion('creado', guardado.negocio);
  }

  function manejarClickLista(event, ui) {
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
      renderizarListaNegocios(ui.lista, obtenerFiltroActual(ui));
    }
  }

  RVC.negocios = Object.freeze({
    init: inicializarNegocios,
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
