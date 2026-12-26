#!/bin/bash
# Arma K3rn.app (Apple Silicon e Intel) y el .dmg en build/mac. Se corre en una Mac con las herramientas de Xcode.
set -euo pipefail; cd "$(dirname "$0")/.."; B=build/mac; A=$B/K3rn.app/Contents; rm -rf $B; mkdir -p $A/MacOS $A/Resources/ui/{css,js}
for x in arm64 x86_64; do swiftc -O -parse-as-library -target $x-apple-macos13.0 mac/K3rn.swift -o $B/K3rn-$x & done; for p in $(jobs -p); do wait $p; done
lipo -create $B/K3rn-arm64 $B/K3rn-x86_64 -output $A/MacOS/K3rn; rm $B/K3rn-*; cp mac/Info.plist $A/; U=$A/Resources/ui
cp -R app/ui/* $U/; cp -R web/motor web/fuentes $U/; cp web/css/{base,panel}.css $U/css/; cp web/js/{panel,corral}.js $U/js/; node scripts/datos.mjs $U/motor/ids.json ids; node scripts/datos.mjs $U/motor/grupos.json grupos
I=$B/K3rn.iconset; mkdir $I; for s in 16 32 128 256 512; do sips -z $s $s mac/icono.png --out $I/icon_${s}x$s.png >/dev/null; sips -z $((s*2)) $((s*2)) mac/icono.png --out $I/icon_${s}x$s@2x.png >/dev/null; done; iconutil -c icns $I -o $A/Resources/K3rn.icns; rm -r $I
# Firma local: sin ella Apple Silicon no ejecuta nada. No reemplaza a la firma de desarrollador de Apple.
codesign --force -s - $B/K3rn.app; codesign --verify --strict $B/K3rn.app
D=$B/dmg; mkdir $D; cp -R $B/K3rn.app $D/; ln -s /Applications $D/Aplicaciones
printf 'macOS bloquea la primera apertura porque K3rn no esta verificada por Apple.\n\n1. Arrastra K3rn a Aplicaciones y abrela. En el aviso elige Listo.\n2. Ajustes del Sistema > Privacidad y seguridad > baja hasta el final.\n3. Toca Abrir igualmente. Es una sola vez.\n\nMas ayuda: https://k3rn.vercel.app/#dudas\n' > "$D/Si macOS no la abre.txt"
 hdiutil create -quiet -volname K3rn -srcfolder $D -format UDZO $B/K3rn.dmg; rm -r $D; ls -la $B
