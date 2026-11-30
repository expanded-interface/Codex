# EL REENCANTAMIENTO (WebXR · XR Blocks)

Evolución de TEJIDO para Meta Quest 3 (y Quest 2), hecha con XR Blocks 0.25 sobre three.js 0.186.

## Archivos
- `index.html`: pantalla inicial (ofrenda, cuatro colores, «Iniciar el rito»)
- `tejido.js`: la experiencia ya compilada (incluye three.js y XR Blocks)
- `simulador-vacio.json`: escena vacía para el simulador de escritorio
- `src/app.js`: código fuente. `npm install && npm run build` regenera `tejido.js`

## Cómo abrirla en el Quest
WebXR exige HTTPS (o localhost). Sube la carpeta a Netlify Drop, GitHub Pages u otro hosting con HTTPS, ábrela en el Quest Browser, escribe tu ofrenda, elige los colores y pulsa «Iniciar el rito».

## Recorrido
- **Portada (dos etapas):** primero la pregunta «¿Puede la web ser un espíritu de la naturaleza?» y la ofrenda; después, en un espacio aparte, los cuatro colores e «Iniciar el rito». El códex de fondo cae lento.
0. **Umbral:** lluvia lenta de 0 y 1 (la frase «todo lo que está aquí está hecho para un bien mayor» en UTF-8). La ofrenda aparece un momento bajo la vista y se desvanece. Trazas un signo para comenzar.
1. **Invocación:** agua, tierra, viento y fuego, unidos por un solo hilo que los atraviesa en vertical. Al apuntar a uno aparece encima «invocar …» con el gatillo. Al elegirlo deja de girar y viaja a su lugar en lo alto del telar; los demás siguen moviéndose.
2. **Telar:** la urdimbre crece desde los elementos. Tres hileras muy separadas. Cada hilera se construye por etapas: trazas el signo → el signo se condensa → viaja a su hilera → aparece su código → giras 360° y se teje (la altura, la distancia y el giro de la mano modulan el tejido, sin cruzar hileras).
3. **Lanzamiento:** agarras el telar, lo sueltas; sube, cae desde lo alto sobre un paisaje de 0 y 1 con valles y cordilleras, y al tocarlo se expande: sus hilos y colores se propagan por el relieve.
4. **Fundido:** el gatillo vuelve a empezar.

## Controles
| Acción | Quest | Escritorio (simulador) |
| --- | --- | --- |
| Trazar | gatillo sostenido y dibujar | clic sostenido y arrastrar |
| Invocar un elemento | apuntar y pulsar el gatillo | apuntar y hacer clic |
| Tejer | girar el cuerpo una vuelta | girar la vista |
| Girar sentado | joystick (saltos de 30°) | ← → o Q / E |
| Agarrar y lanzar | gatillo sostenido, mover, soltar | clic sostenido, soltar |

## Lo que cambió respecto de TEJIDO
- El enredo de cables se reemplazó por la lluvia binaria. Sigue en el código: `CONFIG.enredo = true` lo reactiva.
- Las 7 pasadas pasaron a 3 líneas más altas y separadas.
- El paño final se reemplazó por el lanzamiento al paisaje binario. El khipu se conserva, con un nudo por hilera.
- Los elementos ya no te acercan hacia ellos: al elegirlos viajan solos a su lugar en el telar. Los textos aparecen un momento bajo la vista y se desvanecen.

## Sonido
Objeto `SONIDOS` al inicio de `src/app.js`: fondos por acto (umbral, invocación, telar, mar) y eventos (trazo, elemento capturado, pasada, nudo, agarre, lanzamiento, aterrizaje). Pon las rutas, copia los audios junto a `index.html` y ejecuta `npm run build`.

## Estado guardado
La ofrenda, la paleta y los telares lanzados (hasta 5) se guardan en el navegador de cada visor.
