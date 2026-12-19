# Design System: Ruta Viva Cartago

## 1. Atmósfera y vibra
Turismo cultural colombiano: cálido, editorial, limpio y moderno. Combina la calidez artesanal de Cartago y el Norte del Valle (tonos crema, terracota y mostaza) con la frescura natural de un verde bosque profundo. Prioriza la legibilidad en movimiento desde el celular (360 px) sin sacrificar amplitud ni jerarquía en escritorio (1280 px).

---

## 2. Paleta de colores y roles

| Nombre descriptivo | Hex | Variable CSS | Rol funcional |
|---|---|---|---|
| **Verde Bosque** | `#2F6B4F` | `--rvc-verde` | Color principal de marca, pestañas activas, botones secundarios (`Armar ruta personalizada`, `Abrir GPS`) y encabezados de impacto. |
| **Verde Selva Profundo** | `#1E4A36` | `--rvc-verde-oscuro` | Títulos de sección, textos destacados, hover de botones verdes y fondo de pie de página. |
| **Terracota Artesanal** | `#C8623A` | `--rvc-terracota` | Acciones primarias (CTAs `Generar mi Ruta con IA`, `Inscribir mi negocio`), indicadores de sliders, marcadores del mapa y cifras clave. |
| **Terracota Tostado** | `#B0522E` | `--rvc-terracota-hover` | Estado hover/focus de botones terracota. |
| **Mostaza Dorado** | `#E3A83C` | `--rvc-mostaza` | Acentos sutiles, borde inferior del hero, badges de hora en itinerario y cifras sobre fondo verde. |
| **Crema Pergamino** | `#FBF5EA` | `--rvc-crema` | Fondo general de la aplicación y tarjetas de comercios. |
| **Arena Suave** | `#FAF6EE` | `--rvc-arena` | Fondo de tarjetas seleccionables (`.rvc-site-card`), filas zebra sutiles y contenedores de carga. |
| **Beige Cálido** | `#EFE6D5` | `--rvc-beige` | Contenedor del selector de vistas (`.rvc-view-tabs`), chips neutros y círculos de iconos en indicaciones. |
| **Carbón Editorial** | `#2B2B2B` | `--rvc-texto` | Texto principal de cuerpo y etiquetas. |
| **Gris Tierra** | `#5C5C5C` | `--rvc-texto-suave` | Textos secundarios, descripciones cortas, metadatos de distancia/tiempo y escalas de sliders. |
| **Borde Musgo Sutil** | `rgba(30, 74, 54, 0.12)` | `--rvc-borde` | Bordes de tarjetas, divisores punteados y líneas de tabla. |
| **Azul Ruta Real** | `#0D6EFD` | `--rvc-info` | Badge `"Cómo llegar"` en tramo de origen GPS y borde izquierdo de tramo inicial. |
| **Azul Cielo Suave** | `#E7F1FF` | `--rvc-info-bg` | Fondo de chip informativo (`"Ruta por calles reales"`). |
| **Verde WhatsApp** | `#25D366` | `--rvc-whatsapp` | Botones de contacto directo por WhatsApp (`#1EBE5B` en hover). |
| **Rojo Alerta** | `#DC3545` | `--rvc-peligro` | Botón `"Eliminar"`, validación de errores y confirmación destructiva. |

---

## 3. Tipografía

- **Títulos y marca (`--rvc-fuente-titulo`):** `'Fraunces', serif` (pesos `600`, `700`), `letter-spacing: -0.01em`.
  - Hero `h1`: `clamp(1.75rem, 3.6vw, 2.65rem)`, `line-height: 1.12`.
  - Títulos de sección (`h2`, `h3`, `.rvc-brand`): `1.15rem` a `1.5rem`, peso `700`.
- **Cuerpo y controles (`--rvc-fuente-cuerpo`):** `'Plus Jakarta Sans', system-ui, sans-serif` (pesos `400`, `500`, `600`, `700`), `line-height: 1.55`.
  - Etiquetas y botones: `0.85rem`–`0.96rem`, peso `600`–`700`.
  - Metadatos y chips: `0.74rem`–`0.84rem`, peso `600`.

---

## 4. Componentes

- **Botones:**
  - *Primario (Terracota):* fondo `--rvc-terracota`, texto blanco, peso `700`, bordes suavemente redondeados (`0.8rem`), ligera elevación (`translateY(-1px)`) en hover.
  - *Secundario (Verde Bosque):* fondo `--rvc-verde`, texto blanco, radio `0.8rem`, hover a `--rvc-verde-oscuro`.
  - *Outline:* borde `1px` sutil, radio `0.7rem`–`999px`.
  - *WhatsApp:* fondo `--rvc-whatsapp`, texto blanco, radio `0.6rem`.
  - *Peligro:* outline o sólido `--rvc-peligro`, deshabilitado con opacidad reducida cuando requiere confirmación.
- **Pills y Chips:** forma de píldora (`999px`), padding compacto (`0.25rem 0.75rem`), fondo `--rvc-beige` o `--rvc-info-bg`.
- **Tarjetas (`.rvc-card`, `.rvc-site-card`, `.parada-card`):** esquinas generosamente redondeadas (`1rem`–`1.15rem`), borde `1px solid var(--rvc-borde)`, sombra suave difusa (`0 10px 30px rgba(30, 74, 54, 0.06)`).
- **Inputs y Sliders:** controles con radio `0.7rem`, foco con anillo verde suave (`0 0 0 0.2rem rgba(47, 107, 79, 0.18)`). Sliders con pista `--rvc-beige` y pulgar circular Terracota (`20px`) con borde blanco y sombra.
- **Pestañas (`.rvc-view-tabs` / `.rvc-mode-tabs`):** estilo *segmented control* en píldora (`999px`) con pestaña activa elevada en blanco o verde.
- **Tablas (DataGrid):** encabezado fijo (`sticky`), filas con hover suave, zebra en `--rvc-arena`, conversión automática a tarjetas apiladas en móvil (`< 768px`) mediante `td[data-label]`.
- **Modales y Toasts:** diálogo centrado con bordes `1rem`, sombra profunda, foco automático en input y feedback visual de error con animación suave. Toasts discretos en esquina inferior/superior con radio `0.85rem`.
- **Indicaciones paso a paso (`.ind-wrap`):** contenedor crema con tramos plegables (`<details>` sin marcador nativo), pasos en lista limpia con icono circular de `28px` y divisores punteados.

---

## 5. Layout y espaciado

- **Escala de espaciado:** `0.25rem` (4px), `0.5rem` (8px), `0.75rem` (12px), `1rem` (16px), `1.5rem` (24px), `2rem` (32px).
- **Breakpoints:**
  - `360px` (móvil): 1 columna, controles táctiles (`min-height: 44px`), tablas como tarjetas apiladas.
  - `768px` (tablet): 2 columnas en grillas de tarjetas, formularios compactos en 2 columnas.
  - `1280px` (escritorio): 3 columnas en grilla de Recomendados, panel de filtros (`5 cols`) + mapa/itinerario (`7 cols`).
- **Contenedor:** Bootstrap `.container` con padding responsive (`p-3 p-md-4`).

---

## 6. Reglas de uso

### Sí hacer
- Usar siempre variables CSS de `:root` para colores, fuentes, bordes y sombras.
- Escapar todo texto ingresado por el usuario (`textContent` / `escapeHTML`).
- Garantizar contraste legible y navegación completa por teclado.

### No hacer
- No escribir valores hexadecimales sueltos fuera de `:root`.
- No usar `alert()`, `confirm()` o `prompt()` nativos del navegador.
- No dejar imágenes rotas ni viñetas/marcadores nativos del navegador en listas personalizadas.
