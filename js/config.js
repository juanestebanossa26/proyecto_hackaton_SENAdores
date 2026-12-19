(function (global) {
  'use strict';

  const RVC = (global.RVC = global.RVC || {});

  const MUNICIPIOS = Object.freeze({
    Cartago: Object.freeze({
      id: 'Cartago',
      nombre: 'Cartago',
      tagline: 'Capital mundial del bordado y patrimonio colonial',
      lat: 4.7464,
      lng: -75.9117,
      radio: 0.008,
      zoom: 14
    }),
    Alcala: Object.freeze({
      id: 'Alcala',
      nombre: 'Alcalá',
      tagline: 'Villa del Samán, café de altura y paisaje cultural',
      lat: 4.6747,
      lng: -75.7825,
      radio: 0.007,
      zoom: 15
    }),
    Ansermanuevo: Object.freeze({
      id: 'Ansermanuevo',
      nombre: 'Ansermanuevo',
      tagline: 'Calados artesanales, miradores y tradición cafetera',
      lat: 4.7972,
      lng: -75.9947,
      radio: 0.007,
      zoom: 15
    }),
    Obando: Object.freeze({
      id: 'Obando',
      nombre: 'Obando',
      tagline: 'Gastronomía valluna, historia rural y artesanía local',
      lat: 4.5764,
      lng: -75.9742,
      radio: 0.007,
      zoom: 15
    }),
    Ulloa: Object.freeze({
      id: 'Ulloa',
      nombre: 'Ulloa',
      tagline: 'Jardín del Valle, fincas cafeteras y calma pueblerina',
      lat: 4.7069,
      lng: -75.7417,
      radio: 0.006,
      zoom: 15
    })
  });

  function obtenerMunicipioConfig(clave) {
    if (clave && Object.prototype.hasOwnProperty.call(MUNICIPIOS, clave)) {
      return MUNICIPIOS[clave];
    }
    const normalizada = String(clave || '').trim().toLowerCase();
    const encontrados = Object.keys(MUNICIPIOS).filter(function (k) {
      return (
        k.toLowerCase() === normalizada ||
        MUNICIPIOS[k].nombre.toLowerCase() === normalizada
      );
    });
    return encontrados.length ? MUNICIPIOS[encontrados[0]] : MUNICIPIOS.Cartago;
  }

  const FOTOS_MUNICIPIO = Object.freeze({
    Cartago: 'assets/img/cartago.jpg',
    Alcala: 'assets/img/alcala.jpg',
    Ansermanuevo: 'assets/img/ansermanuevo.jpg',
    Obando: 'assets/img/obando.jpg',
    Ulloa: 'assets/img/ulloa.jpg'
  });

  const FOTOS_CATEGORIA = Object.freeze({
    'Bordados y Artesanía': 'assets/img/bordados.jpg',
    'Café y Gastronomía': 'assets/img/cafe.jpg',
    'Historia y Cultura': 'assets/img/cartago.jpg'
  });

  function obtenerFotoLocal(lugar) {
    if (lugar && lugar.menuArchivoData && /^data:image\//i.test(lugar.menuArchivoData)) {
      return lugar.menuArchivoData;
    }
    if (
      lugar &&
      lugar.foto &&
      /^(assets\/img\/[a-z0-9._-]+|https:\/\/|data:image\/)/i.test(lugar.foto)
    ) {
      return lugar.foto;
    }
    if (lugar && lugar.categoria === 'Historia y Cultura') {
      const mun = obtenerMunicipioConfig(lugar.municipio).id;
      if (FOTOS_MUNICIPIO[mun]) return FOTOS_MUNICIPIO[mun];
    }
    if (lugar && FOTOS_CATEGORIA[lugar.categoria]) {
      return FOTOS_CATEGORIA[lugar.categoria];
    }
    const munId = obtenerMunicipioConfig(lugar && lugar.municipio).id;
    return FOTOS_MUNICIPIO[munId] || FOTOS_MUNICIPIO.Cartago;
  }

  RVC.config = Object.freeze({
    STORAGE_KEY: 'negociosCartago',
    RUTAS_STORAGE_KEY: 'rutasGuardadasRVC',
    PROGRESO_STORAGE_KEY: 'progresoRutasRVC',
    CALIFICACIONES_STORAGE_KEY: 'calificacionesRVC',
    MUNICIPIO_DEFECTO: 'Cartago',
    MUNICIPIOS: MUNICIPIOS,
    FOTOS_MUNICIPIO: FOTOS_MUNICIPIO,
    FOTOS_CATEGORIA: FOTOS_CATEGORIA,
    obtenerMunicipioConfig: obtenerMunicipioConfig,
    obtenerFotoLocal: obtenerFotoLocal,
    CARTAGO_CENTRO: Object.freeze({
      lat: 4.7464,
      lng: -75.9117,
      radio: 0.008
    }),
    CATEGORIAS_VALIDAS: Object.freeze([
      'Bordados y Artesanía',
      'Café y Gastronomía',
      'Historia y Cultura'
    ]),
    LIMITES: Object.freeze({
      nombreMax: 80,
      barrioMax: 60,
      horarioMax: 80,
      precioMin: 1,
      precioMax: 50000000,
      duracionMin: 5,
      duracionMax: 720,
      whatsappMinDigitos: 7,
      whatsappMaxDigitos: 15,
      maxRutasGuardadas: 30
    }),
    ALERTA_AUTO_CIERRE_MS: 6500
  });
})(window);
