# Series.live

Catálogo y reproductor HLS para short dramas. Tiene dos partes:

- `index.html`: la app, en un único archivo sin build.
- `reelshort-api/`: el servidor que consulta ReelShort y le pasa los datos a la app.

Lo que se fue haciendo está explicado paso a paso en [`BITACORA.md`](BITACORA.md).

## Probarla

Hace falta Node.js 18 o superior.

```bash
cd reelshort-api
npm ci
npm start
```

Abrir `http://localhost:3000`. El mismo servidor entrega la app y la API.

## Estado

- En local, la app muestra el catálogo real en español, busca series y reproduce
  los episodios gratuitos. Los pagos aparecen con candado y enlace a ReelShort.
- La versión de GitHub Pages muestra un catálogo de demostración hasta que la API
  esté alojada en un servidor. La dirección se carga en ⚙ o, para todos los
  visitantes, en la constante `PUBLIC_API` de `index.html`.

## Configuración de la API

| Variable | Valor por defecto | Para qué |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `REELSHORT_LANG` | `es` | Idioma del sitio que se consulta |
| `ALLOWED_ORIGINS` | `https://tvmaty2186.github.io` | Páginas que pueden usar la API, separadas por comas |
