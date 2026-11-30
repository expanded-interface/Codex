# EL REENCANTAMIENTO (WebXR · XR Blocks)

Evolución de TEJIDO para Meta Quest 3 (y Quest 2), hecha con XR Blocks 0.25 sobre three.js 0.186.

## Archivos
- `index.html`: pantalla inicial con el botón «Entrar a la experiencia VR»
- `tejido.js`: la experiencia ya compilada (incluye three.js y XR Blocks)
- `simulador-vacio.json`: escena vacía para el simulador de escritorio
- `src/app.js`: código fuente. `npm install && npm run build` regenera `tejido.js`

## Cómo abrirla en el Quest
WebXR exige HTTPS (o localhost). Sube la carpeta a Netlify Drop, GitHub Pages u otro hosting con HTTPS, ábrela en el Quest Browser y pulsa «Entrar a la experiencia VR». La ofrenda y los colores se eligen ya dentro del visor.

## Recorrido
- **Portada:** solo invita a «Entrar a la experiencia VR».
- **Portal (dentro de VR):** una ventana con la pregunta «¿Puede la web ser un espíritu de la naturaleza?» y un teclado virtual: apuntas a cada tecla y pulsas el gatillo (en escritorio también sirve el teclado físico). «Entregar la ofrenda» lleva a los cuatro colores: el gatillo sobre cada orbe recorre su gama. «Iniciar el rito» cierra la ventana.
0. **Umbral:** lluvia lenta de 0 y 1 (la frase «todo lo que está aquí está hecho para un bien mayor» en UTF-8). La ofrenda aparece un momento bajo la vista y se desvanece. Trazas un signo para comenzar.
1. **Invocación:** agua, tierra, viento y fuego, unidos por un hilo que los atraviesa en vertical. Al apuntar a uno aparece «invocar …». Con el gatillo, el elemento se acerca a ti en espiral, acelerando, y al llegar se desintegra en 0 y 1 de su color que se dispersan y se suman a la lluvia binaria.
2. **Telar:** las partículas dejan la lluvia y forman la cuadrícula de las hileras, cuyos 0 y 1 cambian sin parar. El telar sube desde abajo y se desplaza hacia arriba para dejar cada hilera nueva frente a la vista. Por hilera: trazas el signo → se condensa → viaja a su hilera → aparece su código → giras 360° y se teje.
3. **Lanzamiento:** al cerrarse en esfera aparecen bajo ti las montañas de 0 y 1. Agarras la esfera y la sueltas: vuela en una sola curva continua que sale con el impulso de tu mano, se eleva y cae. Al tocar el relieve se despliega en lóbulos irregulares y brotan focos lejanos, como esporas.
4. **Reinicio:** pasados unos segundos, el gatillo funde a negro y vuelve al portal, con el campo de la ofrenda vacío, sin salir de VR ni recargar la página.

## Controles
| Acción | Quest | Escritorio (simulador) |
| --- | --- | --- |
| Trazar | gatillo sostenido y dibujar | clic sostenido y arrastrar |
| Invocar un elemento | apuntar y pulsar el gatillo | apuntar y hacer clic |
| Tejer | girar el cuerpo una vuelta | girar la vista |
| Girar sentado | joystick (saltos de 30°) | ← → o Q / E |
| Escribir la ofrenda | apuntar a las teclas y pulsar el gatillo | clic o teclado físico |
| Agarrar y lanzar | gatillo sostenido, mover, soltar | clic sostenido, soltar |

## Lo que cambió respecto de TEJIDO
- El enredo de cables se reemplazó por la lluvia binaria. Sigue en el código: `CONFIG.enredo = true` lo reactiva.
- Las 7 pasadas pasaron a 3 líneas más altas y separadas.
- El paño final se reemplazó por el lanzamiento al paisaje binario. El khipu se conserva, con un nudo por hilera.
- Los textos aparecen un momento bajo la vista y se desvanecen.
- La ofrenda y los colores pasaron de la página al interior de VR, y el ciclo se repite sin salir del visor.

## Sonido
Objeto `SONIDOS` al inicio de `src/app.js`: fondos por acto (umbral, invocación, telar, mar) y eventos (trazo, tecla, elemento capturado, disolución, pasada, nudo, agarre, lanzamiento, aterrizaje). Pon las rutas, copia los audios junto a `index.html` y ejecuta `npm run build`.

## Estado guardado
La paleta y los telares lanzados (hasta 5); la ofrenda se guarda, pero no vuelve a aparecer escrita al reiniciar se guardan en el navegador de cada visor.
