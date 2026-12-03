# RE-ENCHANTMENT CODEX · El reencantamiento (WebXR · XR Blocks)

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

## Dirección de arte (diciembre 2026)
- **Visor (A):** marco de instrumento que sigue la mirada con retraso: tiempo del rito, estado, instrucción, cinta de rumbo y lecturas reales (giro, altura, alcance, torsión, extensión de la red).
- **Fondo (A+B):** tela oscura `#0d0a08` con un códex tenue de 1 y 0 en hueso.
- **Entrada (C):** cápsula de vidrio. La ofrenda se escribe con el **teclado del sistema del Quest** (Quest Browser 26.1+, `session.isSystemKeyboardSupported`); si el visor no lo ofrece, aparece un teclado propio fuera de la cápsula. En escritorio sirve el teclado físico.
- **Invocación (B):** cada elemento es un bordado en puntada corrida: agua y viento en bucles en espejo, tierra en rombos escalonados, fuego en zigzags que suben.
- **Telar (B):** punto de cruz en los cuatro colores; la urdimbre se ve como puntadas.
- **Esfera (C):** al cerrarse el telar aparece una esfera de meridianos con las tres hileras como bandas en espejo.
- **Red (A):** el relieve es un panel de LED; la red se expande en manchas y hebras de los cuatro colores.
- **Paleta:** hueso `#ebe4d6`, lima `#cdef45` (solo lo interactivo), agua `#2fc6b4`, tierra `#f39a24`, viento `#7d8cff`, fuego `#ff5c82`.
- **Textos:** todos en inglés, en el objeto `TX` al inicio de `src/app.js` (y en `index.html` para la portada).

## Refinamiento · tres ofrendas (diciembre 2026)
- **Inicio:** se escriben tres ofrendas (tres campos en una píldora vertical) y luego los cuatro colores. No hay visor mientras se escribe, y el puntero lima aparece solo sobre lo que se puede tocar.
- **Sin primer signo:** después de los colores comienza directamente la invocación.
- **Invocación:** cada elemento avanza en línea recta hacia quien lo invoca, gana luz y un halo suave al acercarse, y tiene su propio hilo vertical del suelo hacia lo alto. Ya no hay anillo punteado en el suelo.
- **Visor:** sigue la cabeza en horizontal y en vertical. Muestra «THE THREE OFFERINGS» durante la invocación y la esfera, y solo el grado de giro en el telar.
- **Telar:** cada hilera es una banda de tela tejida en un shader (urdimbre y trama que se cruzan, flotados de color, fibras, grosor variable). Su dibujo sale de los bits de su ofrenda, con la regla del signo. El signo es más luminoso y de trazo más fino.
- **Firmamento:** montañas con puntos más finos y numerosos; la estrella está en lo alto, sobre el lugar donde cayó el telar.
- **Reconocimiento:** cada hebra pertenece a una ofrenda. Al señalarla se ilumina y aparece su ficha («travelling to the servers of this experience»). Al encontrar las tres aparece «Back to the beginning».

## Del telar a los servidores (diciembre 2026)
- **Signo en esfera:** al terminar el trazo, una esfera de vidrio envuelve el signo; el signo se vuelve una grilla de 10×10 píxeles, viaja dentro de la esfera hasta su hilera y queda tejido en hilo hueso, repetido doce veces en la banda.
- **Asas para agarrar:** con el telar cerrado aparecen tres anillos lima en la esfera, frente a la vista, y un anillo con «HOLD TRIGGER» en la punta de cada mando.
- **Esfera suspendida:** al lanzarla, la esfera sube y queda suspendida frente a quien la lanzó, con un halo y un hilo de luz que la une a la mano.
- **Servidores (A):** alrededor aparece el pasillo de un centro de datos en Atenas. Hilos bajan de la esfera a los racks; las luces de estado se encienden con los bits de cada ofrenda y tres fichas muestran qué se escribe.
- **Elevación:** quien mira no se mueve: el mundo desciende y se encoge, y el pasillo queda en el centro del mapa, en Atenas. Conviene mirar hacia abajo.
- **Mundo (B):** el mapa es un disco azimutal equidistante centrado en Atenas, girado 137° (sin norte arriba ni sur abajo), con anillos a 5 000, 10 000 y 15 000 km. El disco se cierra en un globo con Atenas al frente; hebras torcidas llevan cada ofrenda a cuatro nodos remotos (Frankfurt, Dublín, Singapur, São Paulo, Tokio, Virginia, Sídney, Johannesburgo, Bombay, Santiago, Dubái, Estocolmo).
- **Reconocimiento:** se señalan las hebras del globo; la ficha suma los nodos de esa ofrenda. Con las tres encontradas aparece «Back to the beginning».
- **Archivos nuevos:** `src/servidores.js` (esta secuencia) y `src/landmask.js` (tierra del mundo en grilla de 1°, 8 KB).

## Refinamientos (2 de diciembre de 2026)
- **Teclado:** por defecto se usa el teclado propio (`CONFIG.nativeKeyboard = false`). El teclado del sistema del Quest lo ubica el visor y WebXR no puede moverlo, por eso a veces quedaba a los pies. El propio queda a 0.78 m y unos 30° bajo los ojos: su altura sale de la cabeza, sigue el giro con retraso, ignora la inclinación y se recentra si queda fuera de la vista más de 0.6 s.
- **Estado de la interfaz centralizado:** el objeto `UI` (al inicio de `src/app.js`) dice qué capas se ven en cada estado (ofrenda, elementos, tejido, telar completo, agarrado, servidores, umbral, mundo). `updateUi()` deriva el estado y funde las capas; una capa en 0 queda invisible.
- **Visor:** solo las tres ofrendas, los cuatro orbes guía con los colores del rito y los cuatro elementos (en espera, llegando, absorbido). Se fue el tiempo, la cinta de rumbo, las instrucciones y el contador de grados. Al tejer y después, no hay visor.
- **Elementos:** cada elemento atraviesa a quien lo invoca; al contacto, a la altura del pecho, estalla en partículas de su color. Sus 0 y 1 viajan hasta las corrientes del códex, se suman a ellas y bajan a su ritmo volviéndose hueso. Luego el telar los toma de ahí, como antes.
- **Telar completo:** anillos lima concéntricos laten donde se agarra la esfera, sin texto. Al agarrarla desaparecen las montañas, la nube de puntos y el códex.
- **De la esfera al mundo (~34 s):** soltar 0–2.4 · los racks suben del suelo 0.4–5.7 · escritura 2.2–8.5 · umbral 9–12 (el suelo se suelta, luz abajo, una línea breve) · descenso con viñeta de confort 12–19.5 · el disco se cierra en globo y la esfera tejida se aparta arriba a la izquierda 19.5–25.5 · traspaso de colores 25.5–31 · reposo. Tiempos en `src/servidores.js` (`T_*`).
- **Países:** los nodos son los 12 países con más centros de datos (Cloudscene 2025, citado en el AI Index 2026 de Stanford HAI): Estados Unidos, Alemania, Reino Unido, China, Canadá, Francia, Australia, Países Bajos, Rusia, Japón, Brasil y México. El anillo de cada país crece con su número de centros. Sin etiquetas sobre el planeta; al señalar una hebra, la ficha nombra los países de esa ofrenda.
- **Corrección:** la tierra del globo estaba desplazada 58° al sur (se restaba la latitud inicial dos veces) y faltaba el hemisferio norte sobre ~22°N.
- Respaldo de la versión anterior en `_respaldo_2026-12-02/`.

## Iteración 3 (2 de diciembre de 2026, noche)
- **Entrada:** la ventana de diagnóstico ya no aparece (solo con `?diag`). El error venía de `unbounded`, que XR Blocks pide y el Quest rechaza en VR; ahora se piden solo `local-floor`, `bounded-floor` y `hand-tracking`.
- **Intenciones:** el contenido de la cápsula queda centrado. El visor ya no muestra ofrendas ni colores.
- **Guías:** una instrucción fija abajo, siempre con la misma forma, y una flecha punteada fina hacia el objeto. Cada una dura al menos 3.5 s. Textos en inglés.
- **Vibración:** pulso sutil al apuntar a un elemento, al aparecer el telar, al agarrarlo, al lanzarlo y al apuntar a una ofrenda (`gamepad.hapticActuators[0].pulse`).
- **Telar:** cada hilera lleva su número e intención. Se dibuja dentro de un círculo y el signo se ve como una sola grilla de 10×10 píxeles; se puede tejer o borrar y volver a dibujar. Vuelve el indicador de giro de 360° (anillo a la cintura y grados en la guía).
- **Final del tejido:** hold it → wait and watch it (el telar es una quimera: lóbulos que respiran, bandas que derivan, filamentos) → throw it (se lanza con el gatillo).
- **Servidores:** monolitos de urdimbre en un anillo frente a quien mira; la esfera flota sobre su centro; suben del suelo y el códex corre por sus hilos.
- **Descenso:** el anillo se hunde bajo la esfera y el telar se desenrolla y vierte hacia el mundo.
- **Mundo (opción B):** tierra iluminada con atmósfera, red de arcos y micelio entre los 12 países; el telar orbita por encima de la Tierra, nunca al lado. Las ofrendas viajan de país en país; al apuntar a una con el gatillo, se arrastra para girar el mundo sin alterar su ruta.
- **Códex:** siempre presente, ~10 % más visible; al agarrar el telar queda tenue.
- **Sonido:** `src/ambiente.js`, traducción a Web Audio de `01_GeneralAmbient_ mejorada.rb`.
- Respaldo de esta etapa anterior en `_respaldo_2026-12-02b/`.

## Iteración 4 (3 de diciembre de 2026)
- **Fondo sonoro:** ahora suena `01_Ambient_Codex.wav` (11 min) desde `raw.githubusercontent.com/expanded-interface/files-codex`. Se descarga una sola vez al cargar la página (blob) y se reproduce en streaming con dos reproductores que se cruzan con un fundido de 8 s antes del final; el siguiente entra desde 1.2 s (el archivo trae su propia entrada desde silencio). Ganancia ×3.2: el archivo viene muy bajo (pico −18 dBFS).
- **Cortes de audio:** el ambiente sintetizado en vivo costaba ~40 % de un núcleo de escritorio (más en el Quest), con picos en el palo de lluvia; competía con la escena y se cortaba al interactuar. Ahora el contexto de audio usa `latencyHint: 'playback'` (búfer grande) y lo sintetizado queda solo como respaldo si el archivo no llega (más liviano: reverb de 2 s, 28 granos de lluvia).
- **Portada:** la web y la cápsula de ofrendas dentro del visor usan `Intro.png` (desde `files-codex`) en lugar del título escrito, con el texto nuevo; ~40 px de aire sobre la imagen en la web y su equivalente (~60 px) en la cápsula. La indicación queda solo como «leave three offerings».
- **Ofrendas en el telar:** al dibujar, la ofrenda de la hilera aparece sobre el círculo en una cápsula de vidrio, con una marca lima en la línea de su hilera. Cuando el signo cae al tejido, la etiqueta se va y la ofrenda queda escrita como cinta alrededor de su hilera, toda la vuelta, y se queda ahí.

## Iteración 5 (3 de diciembre de 2026, madrugada)
- **Guías:** sin flecha permanente ni franja fija. Cada instrucción aparece una sola vez, al centro de la vista, durante 5 s, y se va. *Invoke the elements*, *Turn around once* y *Hold it* dejan además una flecha sutil hacia su objetivo mientras el paso sigue activo. *Draw a sign…*, *Wait and watch it* y *Plant it* son solo texto. Se quitaron *write*, *colours*, *review*, *fall*, *point* y la fila de pasos. Al volver al inicio, las guías se rearman para la próxima persona.
- **Cierre «Arraigo» (`src/raiz.js`):** tras *wait and watch it*, se baja la mano al suelo (menos de 50 cm) y el telar se planta ahí; con el gatillo también se planta frente a la mano (sirve sentado). El telar entra en la tierra; los servidores emergen alrededor, el códex corre por sus hilos y se hunden hasta quedar como estelas, con sus hilos como raíces bajo un piso de anillos de puntos. Las raíces crecen desde el punto de siembra hasta cada servidor. El mundo llega desde el horizonte a escala 1:1 (una esfera de 60 m, Atenas bajo los pies) sin que el piso se mueva; los caminos hacia los 12 países nacen donde se plantó. El códex se posa en el suelo, la montaña vuelve teñida desde la siembra y los signos de las tres hileras brotan de pie. El fondo sonoro se oscurece lentamente (filtro a 1,4 kHz en 40 s). Sin pantalla de final: al minuto aparece, a los pies, *Back to the beginning*.
- **Vidrio líquido:** la cápsula de ofrendas y colores del visor, sus botones y el botón final usan un vidrio translúcido con brillo superior y borde de luz iridiscente; la cápsula de la web, igual (con desenfoque real del fondo).
- **Rendimiento:** la guía ya no redibuja su textura en cada cuadro (solo al cambiar de paso). El cierre anterior (descenso de 26 m, vertido, órbita, globo de 75 000 puntos) ya no se usa; el nuevo usa ~40 000 puntos.
