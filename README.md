<p align="center"><a href="https://k3rn.vercel.app"><img src="web/posters/og.jpg" alt="K3rn escrito con caracteres ASCII" width="720"></a></p>

# K3rn

120 fondos de pantalla vivos en ASCII para Windows y Mac. Gratis. Tu equipo los dibuja en el momento: ninguno es un video.

**[Descargar](https://k3rn.vercel.app/#descargar)** · **[Crear el tuyo en el Estudio](https://k3rn.vercel.app/estudio)**

| | | |
| --- | --- | --- |
| ![Etiqueta](app/ui/mini/etiqueta.webp) | ![Con cariño](app/ui/mini/con-carino.webp) | ![Horizonte de sucesos](app/ui/mini/horizonte.webp) |
| ![Mate](app/ui/mini/mate.webp) | ![Memento](app/ui/mini/memento.webp) | ![Aurora](app/ui/mini/aurora.webp) |

- Convierte cualquier imagen en un modelo ASCII que gira.
- Cambia colores, letras, movimiento y ambiente. Un fondo distinto en cada pantalla.
- El fondo **Graves** se mueve con la música que suena en tu PC (Windows). No usa el micrófono, no graba y nada sale del equipo.
- Suelta una mascota de las veinte que hay, o varias a la vez: cruzan de un monitor a otro y eliges cantidad, tamaño, velocidad, estela y colores.
- Marca tus favoritos y deja que los fondos cambien solos cada tanto.
- Se frena solo cuando abres un juego.
- Sin cuenta y sin telemetría.

Si te gusta, una ⭐ ayuda a que más gente lo encuentre.

## El código

| Carpeta | Qué es |
| --- | --- |
| `web/motor` | El motor WebGL2, las escenas y los 120 fondos. Lo comparten la web y la app. |
| `web/` | Landing y Estudio. Sitio estático, sin compilación. Vercel publica esta carpeta. |
| `app/` | App de Windows: C# y .NET Framework 4.8. `Motor.cs` dibuja los fondos con OpenGL; WebView2 solo muestra la ventana de control (`ui/`). |
| `mac/` | App de macOS en Swift. Usa las mismas páginas de `app/ui`. |
| `scripts/` | Servidor local, compilación e imágenes de la galería. |

## Trabajar

```powershell
node scripts\servir.mjs                                           # http://127.0.0.1:4173
powershell -ExecutionPolicy Bypass -File scripts\compilar.ps1     # deja web\descargas\K3rn-Setup.exe
```

`compilar.ps1` usa el compilador que ya trae Windows, baja WebView2 de NuGet la primera vez y necesita NSIS. El instalador se sube al repositorio porque la web lo sirve desde ahí: **si cambias `app/`, `web/motor/`, `web/js/panel.js` o los estilos que comparten, vuelve a compilar antes de subir.**

## Publicar una versión

1. `node scripts/version.mjs 1.2.0` la escribe en las dos apps.
2. `scripts\compilar.ps1` para Windows y el workflow `Mac` para el `.dmg` (ver abajo).
3. `node scripts/version.mjs sello win` y `sello mac` anotan la huella de cada instalador en `web/version.json`. Recién con eso las apps instaladas ofrecen **Actualizar**; si la huella no coincide, no instalan.

## Formatos

- Enlace web: `/estudio?c=<código>`. El código es la diferencia contra la configuración base, en base64url.
- Enlace a la app: `k3rn://fondo/<código>`.
- Fondo con imagen propia (`escena: 'imagen'`): `img` es base64 de `[1, ancho, alto]` y dos bytes por píxel. No entra en un enlace: viaja solo como archivo `.k3rn`.
- Ícono: `node scripts/icono.mjs` lo dibuja y lo exporta a todos los formatos.
- Archivo `.k3rn`: JSON `{ "k3rn": 1, "fondos": [ … ] }`.

Todo lo que entra de afuera pasa por `K3RN.normalizar`, que solo deja campos y valores conocidos. La app muestra el fondo que llegó y pregunta antes de ponerlo.

## App

La configuración y el registro de errores quedan en `%LOCALAPPDATA%\K3rn`. El protector de pantalla es el mismo ejecutable copiado como `K3rn.scr`. Antes de activarlo se guarda el protector anterior, y vuelve al desactivarlo o desinstalar.

## macOS

`gh workflow run mac.yml` compila la app en una Mac de GitHub, la recorre sola y deja el `.dmg` y las capturas como artefacto. Si todo da OK, copia el `.dmg` a `web/descargas/`. Va con firma local, sin verificar por Apple: para eso hace falta una cuenta de desarrollador paga.

## Rendimiento

`K3rn.exe --medir CARPETA` guarda el tiempo de GPU por cuadro y una captura de cada fondo. Sirve para comparar antes y después de tocar el motor.
