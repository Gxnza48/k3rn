# K3rn

Fondos de pantalla vivos en ASCII para Windows y Mac. Gratis.

| Carpeta | Qué es |
| --- | --- |
| `web/motor` | El motor WebGL2, las escenas y los 40 fondos. Lo comparten la web y la app. |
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

## Formatos

- Enlace web: `/estudio?c=<código>`. El código es la diferencia contra la configuración base, en base64url.
- Enlace a la app: `k3rn://fondo/<código>`.
- Archivo `.k3rn`: JSON `{ "k3rn": 1, "fondos": [ … ] }`.

Todo lo que entra de afuera pasa por `K3RN.normalizar`, que solo deja campos y valores conocidos. La app muestra el fondo que llegó y pregunta antes de ponerlo.

## App

La configuración y el registro de errores quedan en `%LOCALAPPDATA%\K3rn`. El protector de pantalla es el mismo ejecutable copiado como `K3rn.scr`. Antes de activarlo se guarda el protector anterior, y vuelve al desactivarlo o desinstalar.

## macOS

`gh workflow run mac.yml` compila la app en una Mac de GitHub, la recorre sola y deja el `.dmg` y las capturas como artefacto. Si todo da OK, copia el `.dmg` a `web/descargas/`. Va con firma local, sin verificar por Apple: para eso hace falta una cuenta de desarrollador paga.

## Rendimiento

`K3rn.exe --medir CARPETA` guarda el tiempo de GPU por cuadro y una captura de cada fondo. Sirve para comparar antes y después de tocar el motor.
