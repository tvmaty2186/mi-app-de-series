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

- La app muestra el catálogo real en español, busca series y reproduce
  los episodios gratuitos. Los pagos aparecen con candado y enlace a ReelShort.
- App publicada: https://tvmaty2186.github.io/mi-app-de-series/ (GitHub Pages).
- API publicada: https://series-live-api.vercel.app (Vercel). La app toma esa
  dirección de la constante `PUBLIC_API` de `index.html`; en ⚙ se puede usar otra.
- La API **no** se actualiza sola al subir cambios a GitHub. Para publicarla de
  nuevo, desde `reelshort-api/`: `npx vercel link --project series-live-api` (una
  sola vez) y `npx vercel deploy --prod`.

## Configuración de la API

| Variable | Valor por defecto | Para qué |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `REELSHORT_LANG` | `es` | Idioma del sitio que se consulta |
| `ALLOWED_ORIGINS` | `https://tvmaty2186.github.io` | Páginas que pueden usar la API, separadas por comas |
| `APP_URL` | La página de GitHub Pages | Adónde lleva la portada de la API publicada |
