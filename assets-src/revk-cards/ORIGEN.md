# Mazo SVG de RevK

Las 52 caras de esta carpeta son el mazo estándar de **Adrian Kennard (RevK)**,
tal como salen de su generador, sin cambios:

- Sitio: https://www.me.uk/cards/
- Código del generador: https://codeberg.org/RevK/SVG-playing-cards (no se incluye en este proyecto)
- Licencia de las cartas: **CC0 1.0** (dominio público),
  https://creativecommons.org/publicdomain/zero/1.0/legalcode.
  El sitio aclara que no hace falta atribución; igual lo dejamos anotado.

Se descargaron el 22/12/2026 desde el generador (`makeadeck.cgi`, botón
"Download zip file of SVG for web use") con estas opciones: tamaño póker,
as de picas **Plain** (liso), sin texto ni código QR en el as, índices normales.

El juego no usa estos archivos directamente: `node scripts/optimize-cards.mjs`
genera a partir de ellos las caras de `src/cards/faces/` (azul de las figuras
cambiado por negro, rojo de naipe, sin contorno y con los números redondeados)
y los palos sueltos de `src/cards/suits/`.
