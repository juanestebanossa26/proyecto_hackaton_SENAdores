(function (global) {
  'use strict';

  const LUGARES_BASE = Object.freeze([
    // --- CARTAGO ---
    {
      id: 'cat-casa-virrey',
      municipio: 'Cartago',
      nombre: 'Casa del Virrey',
      categoria: 'Historia y Cultura',
      barrio: 'Centro Histórico',
      precio: 10000,
      duracion: 60,
      horario: 'Mar–Dom 9:00–17:00',
      whatsapp: '573104521001',
      lat: 4.7476,
      lng: -75.9125,
      foto: 'assets/img/cartago.jpg',
      ratingBase: 4.9,
      votosBase: 48,
      descripcion: 'Joya arquitectónica colonial del siglo XVIII y centro cultural emblema de Cartago.'
    },
    {
      id: 'cat-taller-bordado',
      municipio: 'Cartago',
      nombre: 'Taller Bordados Tradición Cartagüeña',
      categoria: 'Bordados y Artesanía',
      barrio: 'Centro',
      precio: 25000,
      duracion: 60,
      horario: 'Lun–Sáb 9:00–18:00',
      whatsapp: '573128402002',
      lat: 4.7462,
      lng: -75.9106,
      ratingBase: 4.8,
      votosBase: 36,
      descripcion: 'Demostración en vivo de calado y bordado a mano por maestras artesanas locales.'
    },
    {
      id: 'cat-cafe-origen',
      municipio: 'Cartago',
      nombre: 'Café del Virrey · Tostión Local',
      categoria: 'Café y Gastronomía',
      barrio: 'Parque Bolívar',
      precio: 15000,
      duracion: 45,
      horario: 'Lun–Dom 8:00–20:00',
      whatsapp: '573156203003',
      lat: 4.7468,
      lng: -75.9119,
      ratingBase: 4.7,
      votosBase: 41,
      descripcion: 'Métodos filtrados de café del Norte del Valle acompañados de amasijos artesanales.'
    },
    {
      id: 'cat-catedral-carmen',
      municipio: 'Cartago',
      nombre: 'Catedral Nuestra Señora del Carmen',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 0,
      duracion: 40,
      horario: 'Lun–Dom 7:00–18:30',
      whatsapp: '573113004004',
      lat: 4.7453,
      lng: -75.9128,
      foto: 'assets/img/cartago.jpg',
      ratingBase: 4.8,
      votosBase: 52,
      descripcion: 'Templo neoclásico único en Colombia por su torre separada inspirada en San Pedro.'
    },
    {
      id: 'cat-galeria-hilos',
      municipio: 'Cartago',
      nombre: 'Galería Hilos del Sol',
      categoria: 'Bordados y Artesanía',
      barrio: 'El Prado',
      precio: 30000,
      duracion: 50,
      horario: 'Lun–Sáb 9:30–17:30',
      whatsapp: '573169105005',
      lat: 4.7484,
      lng: -75.9089,
      ratingBase: 4.6,
      votosBase: 22,
      descripcion: 'Prendas contemporáneas intervenidas con bordado cartagüeño y taller exprés.'
    },
    {
      id: 'cat-parque-isleta',
      municipio: 'Cartago',
      nombre: 'Parque Lineal La Isleta y Cholados',
      categoria: 'Café y Gastronomía',
      barrio: 'La Isleta',
      precio: 12000,
      duracion: 50,
      horario: 'Lun–Dom 10:00–21:00',
      whatsapp: '573187406006',
      lat: 4.7501,
      lng: -75.9144,
      ratingBase: 4.5,
      votosBase: 29,
      descripcion: 'Recorrido junto al río La Vieja con sabores típicos, cholados y música local.'
    },
    {
      id: 'cat-iglesia-guadalupe',
      municipio: 'Cartago',
      nombre: 'Iglesia Nuestra Señora de Guadalupe',
      categoria: 'Historia y Cultura',
      barrio: 'Guadalupe',
      precio: 0,
      duracion: 35,
      horario: 'Lun–Dom 8:00–18:00',
      whatsapp: '573105507007',
      lat: 4.7429,
      lng: -75.9154,
      foto: 'assets/img/cartago.jpg',
      ratingBase: 4.7,
      votosBase: 31,
      descripcion: 'Iglesia patrimonial de fachada en ladrillo y gran valor histórico para el municipio.'
    },

    // --- ALCALÁ ---
    {
      id: 'alc-parque-saman',
      municipio: 'Alcala',
      nombre: 'Parque Principal Villa del Samán',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 0,
      duracion: 40,
      horario: 'Lun–Dom 6:00–22:00',
      whatsapp: '573142008001',
      lat: 4.6749,
      lng: -75.7826,
      foto: 'assets/img/alcala.jpg',
      ratingBase: 4.8,
      votosBase: 34,
      descripcion: 'Corazón arquitectónico paisa-valluno rodeado de balcones coloridos y historia cafetera.'
    },
    {
      id: 'alc-cafe-piedra',
      municipio: 'Alcala',
      nombre: 'Café Mirador La Piedra',
      categoria: 'Café y Gastronomía',
      barrio: 'La Plazuela',
      precio: 18000,
      duracion: 50,
      horario: 'Mar–Dom 8:30–19:30',
      whatsapp: '573142008002',
      lat: 4.6761,
      lng: -75.7809,
      ratingBase: 4.9,
      votosBase: 27,
      descripcion: 'Catación de microlotes locales con vista panorámica hacia las montañas cafeteras.'
    },
    {
      id: 'alc-artesanias-guadua',
      municipio: 'Alcala',
      nombre: 'Taller Fibra y Guadua de Alcalá',
      categoria: 'Bordados y Artesanía',
      barrio: 'San Vicente',
      precio: 22000,
      duracion: 55,
      horario: 'Lun–Sáb 9:00–17:00',
      whatsapp: '573142008003',
      lat: 4.6736,
      lng: -75.7841,
      ratingBase: 4.6,
      votosBase: 19,
      descripcion: 'Artesanías talladas en guadua, tejeduría y recuerdos hechos por familias locales.'
    },
    {
      id: 'alc-fonda-saman',
      municipio: 'Alcala',
      nombre: 'Fogón Tradicional del Samán',
      categoria: 'Café y Gastronomía',
      barrio: 'Centro',
      precio: 28000,
      duracion: 60,
      horario: 'Lun–Dom 11:30–20:00',
      whatsapp: '573142008004',
      lat: 4.6754,
      lng: -75.7834,
      ratingBase: 4.7,
      votosBase: 24,
      descripcion: 'Cocina tradicional del Paisaje Cultural Cafetero con ingredientes de fincas vecinas.'
    },

    // --- ANSERMANUEVO ---
    {
      id: 'ans-casa-calado',
      municipio: 'Ansermanuevo',
      nombre: 'Casa del Calado Ansermeño',
      categoria: 'Bordados y Artesanía',
      barrio: 'Centro',
      precio: 24000,
      duracion: 60,
      horario: 'Lun–Sáb 9:00–17:30',
      whatsapp: '573135009001',
      lat: 4.7975,
      lng: -75.9943,
      ratingBase: 4.9,
      votosBase: 33,
      descripcion: 'Cuna del calado a mano con exposición de piezas patrimoniales y venta directa.'
    },
    {
      id: 'ans-iglesia-santa-ana',
      municipio: 'Ansermanuevo',
      nombre: 'Templo Santa Ana y Plaza Mayor',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 0,
      duracion: 40,
      horario: 'Lun–Dom 7:00–19:00',
      whatsapp: '573135009002',
      lat: 4.7968,
      lng: -75.9951,
      foto: 'assets/img/ansermanuevo.jpg',
      ratingBase: 4.6,
      votosBase: 21,
      descripcion: 'Recorrido patrimonial por el centro fundacional y relatos de la colonización.'
    },
    {
      id: 'ans-cafe-vientos',
      municipio: 'Ansermanuevo',
      nombre: 'Café de Altura Los Vientos',
      categoria: 'Café y Gastronomía',
      barrio: 'Mirador Norte',
      precio: 16000,
      duracion: 45,
      horario: 'Lun–Dom 8:00–20:00',
      whatsapp: '573135009003',
      lat: 4.7991,
      lng: -75.9932,
      ratingBase: 4.8,
      votosBase: 28,
      descripcion: 'Café de especialidad cultivado en la cordillera occidental con repostería casera.'
    },
    {
      id: 'ans-bordadoras-valle',
      municipio: 'Ansermanuevo',
      nombre: 'Colectivo Manos que Tejen',
      categoria: 'Bordados y Artesanía',
      barrio: 'La Floresta',
      precio: 20000,
      duracion: 50,
      horario: 'Mar–Sáb 9:00–17:00',
      whatsapp: '573135009004',
      lat: 4.7959,
      lng: -75.9964,
      ratingBase: 4.7,
      votosBase: 18,
      descripcion: 'Asociación de mujeres artesanas dedicadas al bordado fino y mantelería.'
    },

    // --- OBANDO ---
    {
      id: 'oba-parque-obando',
      municipio: 'Obando',
      nombre: 'Parque José María Obando',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 0,
      duracion: 35,
      horario: 'Lun–Dom 6:00–21:00',
      whatsapp: '573174007001',
      lat: 4.5766,
      lng: -75.9740,
      foto: 'assets/img/obando.jpg',
      ratingBase: 4.6,
      votosBase: 25,
      descripcion: 'Punto de encuentro tradicional con historia republicana y arquitectura típica.'
    },
    {
      id: 'oba-dulces-abuela',
      municipio: 'Obando',
      nombre: 'Parador Dulces y Sancocho Valluno',
      categoria: 'Café y Gastronomía',
      barrio: 'La Galería',
      precio: 22000,
      duracion: 60,
      horario: 'Lun–Dom 9:00–19:00',
      whatsapp: '573174007002',
      lat: 4.5778,
      lng: -75.9731,
      ratingBase: 4.9,
      votosBase: 39,
      descripcion: 'Manjar blanco, pandebonos recién horneados y gastronomía tradicional del norte valluno.'
    },
    {
      id: 'oba-taller-cuero',
      municipio: 'Obando',
      nombre: 'Artesanías en Cuero y Fibra Obando',
      categoria: 'Bordados y Artesanía',
      barrio: 'San José',
      precio: 25000,
      duracion: 45,
      horario: 'Lun–Sáb 9:00–17:30',
      whatsapp: '573174007003',
      lat: 4.5754,
      lng: -75.9752,
      ratingBase: 4.7,
      votosBase: 17,
      descripcion: 'Talabartería artesanal y tejidos tradicionales elaborados a mano.'
    },
    {
      id: 'oba-cafe-plaza',
      municipio: 'Obando',
      nombre: 'Café tertulia La Plaza',
      categoria: 'Café y Gastronomía',
      barrio: 'Centro',
      precio: 12000,
      duracion: 40,
      horario: 'Lun–Dom 7:30–19:30',
      whatsapp: '573174007004',
      lat: 4.5761,
      lng: -75.9746,
      ratingBase: 4.5,
      votosBase: 20,
      descripcion: 'Bebidas frías y calientes a base de café de veredas cercanas en ambiente familiar.'
    },

    // --- ULLOA ---
    {
      id: 'ull-parque-jardin',
      municipio: 'Ulloa',
      nombre: 'Parque Principal Jardín del Valle',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 0,
      duracion: 40,
      horario: 'Lun–Dom 6:00–21:00',
      whatsapp: '573196006001',
      lat: 4.7071,
      lng: -75.7418,
      foto: 'assets/img/ulloa.jpg',
      ratingBase: 4.7,
      votosBase: 26,
      descripcion: 'Recorrido apacible entre arquitectura cafetera tradicional y jardines comunitarios.'
    },
    {
      id: 'ull-finca-cafe',
      municipio: 'Ulloa',
      nombre: 'Experiencia Cafetera Finca La Colina',
      categoria: 'Café y Gastronomía',
      barrio: 'Vereda Moctezuma',
      precio: 30000,
      duracion: 75,
      horario: 'Mar–Dom 9:00–17:00',
      whatsapp: '573196006002',
      lat: 4.7088,
      lng: -75.7402,
      foto: 'assets/img/ulloa.jpg',
      ratingBase: 4.9,
      votosBase: 44,
      descripcion: 'Del grano a la taza: recorrido corto por cafetal con degustación guiada.'
    },
    {
      id: 'ull-taller-tejido',
      municipio: 'Ulloa',
      nombre: 'Artesanías Semillas de Ulloa',
      categoria: 'Bordados y Artesanía',
      barrio: 'Centro',
      precio: 18000,
      duracion: 45,
      horario: 'Lun–Sáb 9:30–17:30',
      whatsapp: '573196006003',
      lat: 4.7062,
      lng: -75.7427,
      ratingBase: 4.6,
      votosBase: 16,
      descripcion: 'Accesorios en semillas naturales, bordado y piezas hechas por emprendedores rurales.'
    },
    {
      id: 'ull-casa-cultura',
      municipio: 'Ulloa',
      nombre: 'Casa de la Cultura y Memoria Cafetera',
      categoria: 'Historia y Cultura',
      barrio: 'Centro',
      precio: 5000,
      duracion: 45,
      horario: 'Mar–Sáb 9:00–17:00',
      whatsapp: '573196006004',
      lat: 4.7076,
      lng: -75.7423,
      ratingBase: 4.8,
      votosBase: 23,
      descripcion: 'Archivo fotográfico, música de cuerdas y relatos del Paisaje Cultural Cafetero.'
    }
  ]);

  function leerManualesSeguros() {
    try {
      const clave =
        (global.RVC && global.RVC.config && global.RVC.config.STORAGE_KEY) || 'negociosCartago';
      const raw = global.localStorage.getItem(clave);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  }

  function normalizarMunicipio(valor) {
    if (
      global.RVC &&
      global.RVC.config &&
      typeof global.RVC.config.obtenerMunicipioConfig === 'function'
    ) {
      return global.RVC.config.obtenerMunicipioConfig(valor).id;
    }
    return String(valor || 'Cartago').trim() || 'Cartago';
  }

  function claveSemantica(lugar) {
    function norm(v) {
      return String(v || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .trim()
        .replace(/\s+/g, ' ');
    }
    return normalizarMunicipio(lugar.municipio || 'Cartago').toLowerCase() + '|' + norm(lugar.nombre);
  }

  /**
   * Devuelve todos los lugares (catálogo base + comercios inscritos en localStorage).
   * Si se pasa `municipio` (distinto de 'todos'), filtra por ese municipio.
   */
  function obtenerLugares(municipio) {
    const manuales = leerManualesSeguros().map(function (item) {
      return Object.assign({}, item, {
        municipio: normalizarMunicipio(item.municipio || 'Cartago'),
        esPropio: true
      });
    });

    const vistosId = new Set();
    const vistosSem = new Set();
    const combinados = [];

    manuales.concat(LUGARES_BASE).forEach(function (lugar) {
      if (!lugar || typeof lugar.nombre !== 'string' || !lugar.nombre.trim()) return;
      const claveId = lugar.id ? 'id:' + String(lugar.id) : '';
      const claveS = claveSemantica(lugar);
      if ((claveId && vistosId.has(claveId)) || vistosSem.has(claveS)) {
        return;
      }
      if (claveId) vistosId.add(claveId);
      vistosSem.add(claveS);
      combinados.push(Object.assign({}, lugar));
    });

    if (!municipio || String(municipio).toLowerCase() === 'todos') {
      return combinados;
    }

    const objetivo = normalizarMunicipio(municipio);
    return combinados.filter(function (lugar) {
      return normalizarMunicipio(lugar.municipio) === objetivo;
    });
  }

  global.LUGARES_CARTAGO = LUGARES_BASE;
  global.obtenerLugares = obtenerLugares;
})(window);
