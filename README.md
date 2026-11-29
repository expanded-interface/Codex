# TEJIDO · la red como telar (WebXR · XR Blocks)

Experiencia VR para Meta Quest 2 y Quest 3 (Quest Browser), hecha con XR Blocks 0.25 sobre three.js 0.186.

## Archivos
- `index.html` — página de entrada
- `tejido.js` — la experiencia ya compilada (incluye three.js y XR Blocks)
- `simulador-vacio.json` — escena vacía para el simulador de escritorio
- `src/app.js` — código fuente; `npm install && npm run build` regenera `tejido.js`

## Cómo abrirla en el Quest
WebXR exige HTTPS (o `localhost`).

**Opción A — publicarla (lo más simple):** sube la carpeta a GitHub Pages, Netlify Drop o cualquier hosting con HTTPS. Abre la URL en el Quest Browser y pulsa «ENTRAR AL TELAR (VR)».

**Opción B — desde tu computador por cable:**
1. `npm run serve` (sirve en el puerto 8080)
2. Conecta el Quest por USB con el modo desarrollador activo y ejecuta `adb reverse tcp:8080 tcp:8080`
3. En el Quest Browser abre `http://localhost:8080`

Necesita conexión a internet la primera vez: XR Blocks descarga los modelos de los mandos desde jsDelivr.

## Controles
| Acción | Quest | Escritorio (simulador XR Blocks) |
| --- | --- | --- |
| Trazar un signo | gatillo sostenido y dibujar en el aire | clic sostenido y arrastrar |
| Tirar de un hilo (acto I) | apuntar al hilo de color y mantener gatillo | apuntar con el ratón y mantener clic |
| Tejer una pasada (acto II) | girar el cuerpo una vuelta completa | girar la vista del simulador |
| Girar sentado | joystick izquierda/derecha (saltos de 30°) | flechas ← → o Q / E |

## Recorrido
0. **Umbral:** negro y un cursor. El primer signo enciende el mundo.
1. **El enredo:** cuatro hilos de color en distintas direcciones y alturas. Tirar de cada uno te lleva hacia él y abre un túnel en el enredo.
2. **El telar:** un telar esférico alrededor tuyo. Cada signo se traduce a código de cadena, de ahí a una fila semilla y a una regla de autómata. Una vuelta completa teje la fila alrededor tuyo; 7 pasadas. Si dejas de tejer unos 20 s, el enredo vuelve a entrar.
3. **El paño:** sales por el cenit, ves la esfera tejida bajo tus pies y el paño se desenrolla frente a ti. Queda guardado en el navegador de ese visor (máximo 5). Al final, el gatillo reinicia.

## Sonido
En `src/app.js`, objeto `SONIDOS` al inicio: pon la ruta de cada archivo (por ejemplo `'./audio/telar.ogg'`), copia los audios junto a `index.html` y ejecuta `npm run build`.

## Estatuto
Simulación y especulación. Se inspira en la lógica del khipu y del telar andinos; no reproduce diseños textiles ni símbolos ceremoniales. Los patrones los genera una regla a partir del signo de cada visitante.
