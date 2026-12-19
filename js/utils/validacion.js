(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  function sanitizarTexto(valor, maxLen) {
    const limpio = String(valor || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return typeof maxLen === 'number' && maxLen > 0 ? limpio.slice(0, maxLen) : limpio;
  }

  function generarCoordenadasMunicipio(municipioId) {
    const cfg =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioId)
        : (RVC.config && RVC.config.CARTAGO_CENTRO) || {
            lat: 4.7464,
            lng: -75.9117,
            radio: 0.008
          };
    const radio = typeof cfg.radio === 'number' ? cfg.radio : 0.008;
    const desplazamientoLat = (Math.random() * 2 - 1) * radio;
    const desplazamientoLng = (Math.random() * 2 - 1) * radio;

    return {
      lat: Number((cfg.lat + desplazamientoLat).toFixed(6)),
      lng: Number((cfg.lng + desplazamientoLng).toFixed(6))
    };
  }

  function generarCoordenadasCartago() {
    return generarCoordenadasMunicipio('Cartago');
  }

  function generarIdNegocio() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return 'neg-' + global.crypto.randomUUID();
    }
    return 'neg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  function validarFormularioNegocio(campos, opciones) {
    const opts = opciones || {};
    const limites = (RVC.config && RVC.config.LIMITES) || {
      nombreMax: 80,
      barrioMax: 60,
      horarioMax: 80,
      precioMin: 1,
      precioMax: 50000000,
      duracionMin: 5,
      duracionMax: 720,
      whatsappMinDigitos: 7,
      whatsappMaxDigitos: 15
    };
    const categoriasValidas = (RVC.config && RVC.config.CATEGORIAS_VALIDAS) || [
      'Bordados y Artesanía',
      'Café y Gastronomía',
      'Historia y Cultura'
    ];
    const normalizarWhatsapp =
      RVC.dom && typeof RVC.dom.normalizarWhatsapp === 'function'
        ? RVC.dom.normalizarWhatsapp
        : function (v) {
            return String(v || '').replace(/\D/g, '');
          };

    const errores = [];
    const camposInvalidos = [];

    const nombre = sanitizarTexto(campos.nombre && campos.nombre.value, limites.nombreMax);
    const categoria = sanitizarTexto(campos.categoria && campos.categoria.value, 60);
    const municipioRaw = campos.municipio ? sanitizarTexto(campos.municipio.value, 40) : 'Cartago';
    const municipioCfg =
      RVC.config && typeof RVC.config.obtenerMunicipioConfig === 'function'
        ? RVC.config.obtenerMunicipioConfig(municipioRaw)
        : { id: 'Cartago', nombre: 'Cartago' };
    const barrio = sanitizarTexto(campos.barrio && campos.barrio.value, limites.barrioMax);
    const precioRaw = String((campos.precio && campos.precio.value) || '').trim();
    const duracionRaw = String((campos.duracion && campos.duracion.value) || '').trim();
    const horario = sanitizarTexto(campos.horario && campos.horario.value, limites.horarioMax);
    const whatsappRaw = String((campos.whatsapp && campos.whatsapp.value) || '').trim();
    const whatsapp = normalizarWhatsapp(whatsappRaw);
    const pinRaw = campos.pin ? String(campos.pin.value || '').trim() : null;

    if (!nombre) {
      errores.push('Ingresa el nombre del negocio.');
      camposInvalidos.push(campos.nombre);
    }

    if (!categoria || categoriasValidas.indexOf(categoria) === -1) {
      errores.push('Selecciona una categoría válida.');
      camposInvalidos.push(campos.categoria);
    }

    if (!barrio) {
      errores.push('Ingresa el barrio donde está ubicado.');
      camposInvalidos.push(campos.barrio);
    }

    const precio = Number(precioRaw);
    if (!precioRaw || !Number.isFinite(precio) || precio < limites.precioMin || precio > limites.precioMax) {
      errores.push('Ingresa un precio válido en COP (mayor a 0).');
      camposInvalidos.push(campos.precio);
    }

    const duracion = Number(duracionRaw);
    if (
      !duracionRaw ||
      !Number.isFinite(duracion) ||
      duracion < limites.duracionMin ||
      duracion > limites.duracionMax
    ) {
      errores.push(
        'Ingresa una duración de visita válida (entre ' +
          limites.duracionMin +
          ' y ' +
          limites.duracionMax +
          ' minutos).'
      );
      camposInvalidos.push(campos.duracion);
    }

    if (!horario) {
      errores.push('Selecciona los días y horas de atención del negocio.');
      camposInvalidos.push(campos.horario);
    }

    if (
      campos.horaAbre &&
      campos.horaCierra &&
      campos.horaAbre.value &&
      campos.horaCierra.value &&
      campos.horaAbre.value === campos.horaCierra.value
    ) {
      errores.push('La hora de cierre debe ser diferente a la hora de apertura.');
      camposInvalidos.push(campos.horaCierra);
    }

    if (
      !whatsappRaw ||
      whatsapp.length < limites.whatsappMinDigitos ||
      whatsapp.length > limites.whatsappMaxDigitos
    ) {
      errores.push('Ingresa un número de WhatsApp válido (solo dígitos, ej: 573001234567).');
      camposInvalidos.push(campos.whatsapp);
    }

    if (campos.pin) {
      const requierePin = !opts.pinOpcional;
      if ((requierePin && !/^\d{4,6}$/.test(pinRaw || '')) || (!requierePin && pinRaw && !/^\d{4,6}$/.test(pinRaw))) {
        errores.push('Define un PIN de propietario de 4 a 6 dígitos para proteger tu negocio.');
        camposInvalidos.push(campos.pin);
      }
    }

    if (errores.length > 0) {
      return {
        valido: false,
        errores: errores,
        camposInvalidos: camposInvalidos.filter(Boolean)
      };
    }

    let coords = generarCoordenadasMunicipio(municipioCfg.id);
    let ubicacionExacta = false;
    if (campos.lat && campos.lng && campos.lat.value && campos.lng.value) {
      const latNum = Number(campos.lat.value);
      const lngNum = Number(campos.lng.value);
      if (
        Number.isFinite(latNum) &&
        Number.isFinite(lngNum) &&
        latNum >= -90 &&
        latNum <= 90 &&
        lngNum >= -180 &&
        lngNum <= 180
      ) {
        coords = {
          lat: Number(latNum.toFixed(6)),
          lng: Number(lngNum.toFixed(6))
        };
        ubicacionExacta = true;
      }
    }

    const estadoHorario =
      RVC.horario && typeof RVC.horario.obtenerEstado === 'function'
        ? RVC.horario.obtenerEstado()
        : null;

    const negocio = {
      id: generarIdNegocio(),
      municipio: municipioCfg.id,
      nombre: nombre,
      categoria: categoria,
      barrio: barrio,
      precio: Math.round(precio),
      duracion: Math.round(duracion),
      horario: horario,
      whatsapp: whatsapp,
      lat: coords.lat,
      lng: coords.lng,
      ubicacionExacta: ubicacionExacta,
      esPropio: true,
      creadoEn: new Date().toISOString()
    };

    if (estadoHorario && estadoHorario.dias.length && estadoHorario.horaAbre && estadoHorario.horaCierra) {
      negocio.horarioDias = estadoHorario.dias;
      negocio.horaAbre = estadoHorario.horaAbre;
      negocio.horaCierra = estadoHorario.horaCierra;
    }

    return {
      valido: true,
      errores: [],
      camposInvalidos: [],
      pinPlano: pinRaw,
      negocio: negocio
    };
  }

  function marcarCamposInvalidos(todosLosCampos, invalidos) {
    const listaInvalidos = invalidos || [];
    Object.keys(todosLosCampos).forEach(function (clave) {
      const input = todosLosCampos[clave];
      if (!input) return;
      const esInvalido = listaInvalidos.indexOf(input) !== -1;
      input.classList.toggle('is-invalid', esInvalido);
      if (esInvalido) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    });
  }

  function limpiarErroresFormulario(todosLosCampos) {
    marcarCamposInvalidos(todosLosCampos, []);
  }

  RVC.validacion = Object.freeze({
    sanitizarTexto: sanitizarTexto,
    generarCoordenadasMunicipio: generarCoordenadasMunicipio,
    generarCoordenadasCartago: generarCoordenadasCartago,
    generarIdNegocio: generarIdNegocio,
    validarFormularioNegocio: validarFormularioNegocio,
    marcarCamposInvalidos: marcarCamposInvalidos,
    limpiarErroresFormulario: limpiarErroresFormulario
  });
})(window);
