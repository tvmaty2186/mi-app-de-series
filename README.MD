# Series.live

Catálogo y reproductor HLS para short dramas, en un único `index.html` sin build.
El catálogo local es de demostración: los títulos no tienen `bookId` real, así que
la app lo resuelve contra la API antes de pedir capítulos.

## Estado

- `api.reelshort.com` **no resuelve por DNS**. Hay que encontrar el host actual en
  el decompilado del APK que está en este repo.
- `corsproxy.io` pide API key. `allorigins` no reenvía headers, así que rompe la
  firma. Para el modo con firma hace falta un proxy propio.
- El algoritmo y la cadena de firma son parámetros de la UI, no constantes: la
  plantilla por defecto es `{method}{path}{ts}` con HMAC-SHA256, pero hay selector
  para MD5, SHA256 y sin firma.

## Pendiente

1. Extraer del APK la constante del host y la función que arma el `sign`.
2. Confirmar los paths reales de búsqueda, capítulos y play.
3. Reemplazar el catálogo demo por ids obtenidos de la API.
4. Service worker para que sea instalable offline (requiere archivo aparte; el
   manifest ya viaja como data URI).