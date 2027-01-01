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

## Cómo ejecutar la API

Hace falta Node.js 18 o superior. Desde la raíz del repositorio:

```bash
cd reelshort-api
npm ci
npm start
```

Después, abrir `http://localhost:3000/docs`.

## Pendientes

- La app (`index.html`) todavía **no usa** esta API.
- GitHub Pages solo publica archivos estáticos: no puede ejecutar este servidor.
  Para usarlo desde la app publicada hay que alojarlo aparte.
- Los datos salen de la versión en indonesio del sitio (`/id`).
- Si ReelShort falla, la búsqueda y los episodios devuelven una lista vacía en
  lugar de un error.
- La API acepta pedidos desde cualquier sitio web (CORS abierto). Conviene
  limitarlo antes de publicarla.
- `npm audit` marca 3 avisos moderados, todos por `swagger-jsdoc`, un paquete que
  el código no usa. Se podría quitar.
