#!/bin/bash
# Instala K3rn en macOS:  curl -fsSL https://k3rn.vercel.app/mac.sh | bash
# Baja el mismo .dmg que ofrece la web, copia la app a Aplicaciones y la abre. No pide contraseña ni toca la configuración de seguridad.
set -euo pipefail
instalar() {
  [ "$(uname)" = Darwin ] || { echo "Este instalador es para Mac."; exit 1; }
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || { echo "K3rn necesita macOS 13 o posterior."; exit 1; }
  T=$(mktemp -d); trap 'hdiutil detach -quiet "$T/disco" 2>/dev/null || true; rm -rf "$T"' EXIT
  echo "Descargando K3rn..."; curl -fsSL "${K3RN_DMG:-https://k3rn.vercel.app/descargas/K3rn.dmg}" -o "$T/K3rn.dmg"
  hdiutil attach -quiet -nobrowse -readonly -mountpoint "$T/disco" "$T/K3rn.dmg"
  codesign --verify --strict "$T/disco/K3rn.app" || { echo "La descarga llegó dañada. Prueba de nuevo."; exit 1; }
  D=/Applications; [ -w "$D" ] || { D="$HOME/Applications"; mkdir -p "$D"; }
  if pgrep -x K3rn >/dev/null; then pkill -x K3rn || true; sleep 1; fi
  rm -rf "$D/K3rn.app"; ditto "$T/disco/K3rn.app" "$D/K3rn.app"; open "$D/K3rn.app"
  echo "Listo: K3rn quedó en $D."
}
instalar
