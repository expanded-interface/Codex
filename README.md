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
0. **Umbral:** lluvia de 0 y 1 (la frase «todo lo que está aquí está hecho para un bien mayor» en UTF-8). Trazas un signo para comenzar.
1. **Invocación:** el texto aparece y se va; surgen agua, tierra, viento y fuego, hechos de filamentos de luz y teñidos con tu paleta. Apunta a uno y mantén el gatillo para acercarte; al capturarlo queda girando a tu alrededor. Las capturas se acumulan.
2. **Telar:** tres líneas. Trazas un signo (regla de la línea) y giras 360°. Mientras giras, la altura de la mano sube o baja el tejido, la distancia lo curva y el giro de la muñeca lo tuerce. Cada celda es un cuadro de 0 y 1 con tu ofrenda codificada; por el tejido viajan paquetes de información.
3. **Lanzamiento:** agarra el telar con el gatillo (se recoge en tu mano), oriéntalo y suelta para lanzarlo. Aterriza en un mar de 0 y 1, se expande, y sus hilos se vuelven corrientes que recorren el mar. Los telares anteriores de ese visor aparecen a lo lejos.
4. **Fundido:** el gatillo vuelve a empezar.

## Controles
| Acción | Quest | Escritorio (simulador) |
| --- | --- | --- |
| Trazar | gatillo sostenido y dibujar | clic sostenido y arrastrar |
| Acercar un elemento | apuntar y mantener gatillo | apuntar y mantener clic |
| Tejer | girar el cuerpo una vuelta | girar la vista |
| Girar sentado | joystick (saltos de 30°) | ← → o Q / E |
| Agarrar y lanzar | gatillo sostenido, mover, soltar | clic sostenido, soltar |

## Lo que cambió respecto de TEJIDO
- El enredo de cables se reemplazó por la lluvia binaria. Sigue en el código: `CONFIG.enredo = true` lo reactiva.
- Las 7 pasadas pasaron a 3 líneas más altas y separadas.
- El paño final se reemplazó por el lanzamiento al mar. El khipu se conserva, con un nudo por línea.

## Sonido
Objeto `SONIDOS` al inicio de `src/app.js`: fondos por acto (umbral, invocación, telar, mar) y eventos (trazo, elemento capturado, pasada, nudo, agarre, lanzamiento, aterrizaje). Pon las rutas, copia los audios junto a `index.html` y ejecuta `npm run build`.

## Estado guardado
La ofrenda, la paleta y los telares lanzados (hasta 5) se guardan en el navegador de cada visor.
