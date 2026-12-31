# Ruta por Europa: viaje y Assassin's Creed

Guía de viaje para el móvil con mapas sin conexión de Barcelona, París, Roma, Florencia y Venecia.

- **Viaje:** los lugares del itinerario con foto, curiosidades y consejos.
- **Assassin's Creed:** los escenarios de los juegos, sus misterios y música de fondo.
- **APK de Android:** funciona sin internet y muestra tu posición con el GPS.

## Poner tu propia música

1. Copia tus MP3 en `web/musica/`:
   - Assassin's Creed: `roma.mp3`, `florencia.mp3`, `venecia.mp3`.
   - Viaje: `viaje.mp3` para todas las ciudades, o `viaje-barcelona.mp3`, `viaje-paris.mp3`, `viaje-roma.mp3`, `viaje-florencia.mp3`, `viaje-venecia.mp3` para una en concreto.
2. Haz commit y push a `main`.
3. GitHub arma el APK solo (pestaña **Actions**, unos 2 minutos).
4. Descárgalo desde **Releases → Última versión** e instálalo encima del anterior.

En Assassin's Creed, si falta un archivo, esa ciudad usa la música generada (`web/music.js`). En Viaje, sin archivo no suena nada.
Mantén el repositorio privado si subes música que no es tuya.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `web/` | La app: `index.html`, datos (`viaje.js`, `ac.js`), música (`music.js`), fotos (`img/`), mapas (`t/`) |
| `web/musica/` | Tus MP3 |
| `android/` | Código de la app Android (WebView + GPS) y `build.sh` |
| `.github/workflows/apk.yml` | Arma y publica el APK en cada push |

## Armar el APK en tu PC (opcional)

Con el SDK de Android instalado (plataforma 34 y build-tools):

```bash
ANDROID_HOME=~/Android/Sdk bash android/build.sh
```

## Créditos

Mapas © colaboradores de OpenStreetMap. Fotos de Wikimedia Commons (autor y licencia en `web/photos.js` y en el Códice de la app).
La música generada es original. Proyecto personal sin fines comerciales; Assassin's Creed es una marca de Ubisoft.
