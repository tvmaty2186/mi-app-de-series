# Bitácora

Registro paso a paso de lo que se hace en este proyecto: qué se hizo, por qué y
cómo se comprobó. Lo más nuevo va al final.

## 2027-01-01

### Paso 1. Clonar la API de ReelShort

- **Qué:** se descargó [`wanglinsaputra/Rest-Api-ReelShort`](https://github.com/wanglinsaputra/Rest-Api-ReelShort)
  en una carpeta temporal, fuera de este proyecto.
- **Qué es:** un servidor no oficial (TypeScript + Express) que consulta
  reelshort.com y devuelve series, episodios y enlaces de video en JSON.

### Paso 2. Instalarla y probarla

- **Revisión previa:** se leyó el código antes de ejecutarlo. Solo se conecta a
  reelshort.com.
- **Instalación:** `npm install --ignore-scripts`, para que ninguna dependencia
  ejecute programas al instalarse.
- **Resultado:** todas las rutas respondieron con datos reales.

| Ruta | Resultado |
|---|---|
| `/health` y `/docs` | Responden bien |
| `/search?keywords=love` | Devuelve series |
| `/search` sin palabra clave | Error 400, como corresponde |
| `/episodes/...` | 68 episodios en la serie probada |
| `/video/.../1` | Devuelve un enlace `.m3u8` (no se reprodujo) |
| `/newrelease`, `/dramadub`, `/recommended` | 10, 10 y 15 series |

### Paso 3. Guardar la API en este repositorio

- **Qué:** se copió a la carpeta `reelshort-api/`, desde el commit `95d04d0` del
  original, sin modificar su código. Se conserva su licencia MIT (`LICENSE`),
  que permite copiarla si se mantiene el aviso de autoría.
- **Agregado:** `package-lock.json`, que fija la versión exacta de cada
  dependencia para que una actualización ajena no la rompa.
- **Comprobación:** se instaló desde cero con `npm ci`, se compiló (el resultado
  es idéntico al `dist/` original) y respondieron la búsqueda y los episodios.
- **Qué protege:** si el autor borra o cambia su repositorio, esta copia sigue acá.
- **Qué no protege:** la API lee el sitio de ReelShort. Si el sitio cambia o
  bloquea las consultas, va a fallar y habrá que corregir el código.

### Paso 4. Crear esta bitácora

- **Qué:** se creó `BITACORA.md` con lo hecho hasta ahora.

### Paso 5. Pasar los cambios a `main`

- **Qué:** la API y la bitácora se habían subido primero a la rama de trabajo
  `claude/determined-planck-dxxfdk`. Con el visto bueno del dueño del
  repositorio, se pasaron a `main`, la rama principal.
- **Efecto en la app:** ninguno, `index.html` no cambió.

### Paso 6. Conectar la app con la API

**Cambios en la API (`reelshort-api/`)**

- **Español:** consultaba el sitio en indonesio; ahora usa la versión en español.
- **Catálogo completo:** la ruta nueva `/catalog` devuelve todas las secciones de
  la portada.
- **Series que no abrían:** ReelShort redirige algunas series a otra dirección y la
  API original no lo seguía. Ahora sí.
- **Episodios pagos:** ReelShort no entrega el video de los episodios pagos. La API
  los marca con `paid` y responde 402 si se piden.
- **Errores visibles:** si ReelShort falla, responde 502 en lugar de una lista vacía.
- **Acceso limitado:** desde el navegador solo la puede usar la página de la app.
  Esto no frena a otros programas que la llamen directamente.

**Cambios en la app (`index.html`)**

- Muestra el catálogo real con portadas y secciones, y busca por páginas.
- Abre los capítulos y reproduce los gratuitos. Los pagos llevan candado y un
  enlace a ReelShort.
- Se quitó el modo anterior, que firmaba los pedidos con una clave (`secret`)
  sacada del APK: ya no hace falta. La clave sigue en el historial de Git.
- Sin API disponible, muestra el catálogo de demostración y lo avisa.

**Comprobación:** en un navegador real se probaron el catálogo (118 series), las
secciones, el filtro, la búsqueda y su segunda página, los capítulos (62, de los
cuales 52 pagos), la reproducción de un capítulo gratuito y qué pasa si la API no
responde.

### Paso 7. Pasar la app conectada a `main`

- **Qué:** con el visto bueno del dueño del repositorio, los cambios del paso 6 se
  pasaron a `main`.
- **Efecto en la app publicada:** usa la versión nueva, pero muestra el catálogo de
  demostración hasta que la API esté alojada en un servidor.

### Paso 8. Publicar la API en Vercel

- **Qué:** se creó el proyecto `series-live-api` en la cuenta de Vercel (plan
  gratuito) y se publicó en https://series-live-api.vercel.app. No se tocaron los
  otros proyectos de la cuenta.
- **Corrección previa:** el `vercel.json` original combinaba `builds` y
  `functions`, que Vercel no acepta juntos.
- **Conexión:** `index.html` usa esa dirección por defecto, así que la página
  publicada muestra series reales sin configurar nada.
- **Comprobación:** desde Vercel respondieron el catálogo, la búsqueda, los
  capítulos y el video gratuito; el capítulo pago devolvió 402. También se probó la
  app en un navegador, desde la dirección de GitHub Pages.
- **Cómo sacarla de internet:** borrar el proyecto `series-live-api` en Vercel. La
  app vuelve sola al catálogo de demostración.

### Paso 9. Corregir "Cannot GET /"

- **Problema:** al abrir https://series-live-api.vercel.app aparecía
  `Cannot GET /`. La API funcionaba, pero no tenía una portada.
- **Solución:** esa dirección ahora lleva a la app. Se volvió a publicar en Vercel.

## Cómo ejecutar la app con la API

Hace falta Node.js 18 o superior. Desde la raíz del repositorio:

```bash
cd reelshort-api
npm ci
npm start
```

Después, abrir `http://localhost:3000`. La documentación de la API está en
`http://localhost:3000/docs`.

## Pendientes

- **Actualizar la API.** Vercel no está enlazado con GitHub: cada cambio en
  `reelshort-api/` hay que publicarlo aparte (ver `README.MD`).
- **APK descompilado y clave.** El repositorio es público: el APK está a la vista y
  la clave, en el historial.
- `npm audit` marca 3 avisos moderados, todos por `swagger-jsdoc`, un paquete que
  el código no usa. Se podría quitar.
