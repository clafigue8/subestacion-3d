# Subestación eléctrica 3D

Simulador educativo de una subestación de distribución (por defecto 138/34,5 kV y 25 MVA), con prediseño y lista de equipos para cotizar. También arma la subestación de un diagrama unifilar que se carga en imagen o PDF.

Sitio: https://clafigue8.github.io/subestacion-3d/

![Vista general de la subestación](capturas/vista-general.png)

## Qué tiene

Abre ya configurada, con la subestación a pantalla completa. Al lado (abajo, como hoja que se arrastra, en el celular) hay un panel con tres pestañas: **Simular**, **Cotizar** y **Proyecto**.

- **Patio en 3D:** línea de entrada, pararrayos, transformadores de potencial y de corriente, seccionadores con cuchilla de puesta a tierra, interruptores de tanque vivo y de tanque muerto, transformador de potencia con conservador, radiadores y ventiladores, barras de media tensión, alimentadores, malla de tierra, blindaje con mástiles y caseta de control. Los equipos van sobre dados de concreto con la parte de arriba pintada de amarillo, con placa base, pernos, columna de tubo cuadrado y cartelas; la barra de media tensión y el pórtico de salidas usan columnas de concreto cónicas. Lleva trampas de onda sobre los transformadores de potencial de las fases de los extremos, gabinetes de conexiones con letrero de peligro en cada equipo y en cada bahía, mando motorizado de los seccionadores, contadores de descargas en los pararrayos, anillos en las cadenas de aisladores, reflectores en el pórtico de alta tensión y, en el transformador, ruedas, escalera y bandeja de cables. Alrededor, el terreno tiene pasto con textura de briznas y manchas secas, lomas suaves, árboles y matas de zacate junto a la cerca; el patio lleva grava de piedras redondeadas y el camino, asfalto. El cielo tiene nubes, sol y su luz se refleja en los equipos. Todas estas texturas se generan por código al abrir la página. Se puede cortar el transformador para ver el núcleo y los devanados.
- **Ficha de cada equipo:** al tocarlo se ve qué hace, dónde va en el diagrama unifilar, cómo actúa en la simulación y sus propiedades para la cotización (especificación, cantidad, y la marca y el precio si ya se escribieron).
- **Unifilar en vivo:** muestra qué está energizado, el estado de cada interruptor y dónde ocurre la falla. Tocar un símbolo lleva la cámara al equipo.
- **Simulación:** flujo de carga con OLTC y ventiladores, cortocircuito trifásico y a tierra calculados con componentes simétricas, relés 50/51 y 50N/51N con curva IEC inversa normal, recierre 79, diferencial 87T con bloqueo 86, rayos con y sin pararrayos y la secuencia de maniobra para mantenimiento. Lleva registro de eventos con su tiempo.
- **Cotizar:** la lista de equipos se arma con la configuración elegida y sus especificaciones. Precios y marcas vienen vacíos: se escriben uno por uno, o se pega una cotización completa o parcial (de una hoja de cálculo, un PDF o un correo) y el simulador encuentra la partida de cada línea, muestra lo que encontró para revisarlo y luego llena precio, cantidad, marca y proveedor. La cotización tipo se copia para hoja de cálculo o correo, se descarga como hoja de cálculo .xlsx (con fórmulas de subtotal y total) o en CSV, o se imprime para pedir precios. El total suma solo lo que se escribió. Los datos se guardan en el navegador.

- **Proyecto:** coordinación de protecciones con curvas de tiempo contra corriente (alimentador 51/50 y 51N/50N, relé general del transformador con ajuste sugerido, límite térmico del transformador y corriente de energización) y revisión del margen entre relés en todo el rango de falla. Contingencias N-1: salida de cada línea, transformador, generador o sección de barra, con la carga y la caída de tensión que quedan. Descarga del unifilar como dibujo vectorial (SVG) y de la gráfica de coordinación. Ubicación del predio por coordenadas o tocando un mapa (OpenStreetMap), trazado de la ruta de una línea con su largo, y descarga en GeoJSON y KML. Perfil de un vano con la flecha del conductor (parábola y catenaria), largo del conductor, factor de seguridad y revisión de la distancia mínima al suelo. Cronograma de obra por etapas, con sus dependencias, gráfico de barras y descarga en .xlsx o CSV. Todos los datos los escribe el usuario.
- **Escala real y recorrido:** todo el modelo está a tamaño real, en metros (patio de 63 × 41 m, pórtico de 15 m, 2,8 m entre fases de alta tensión, cerca de 2,75 m). Se puede recorrer la subestación a pie en tercera persona con una persona de 1,75 m: control táctil en el celular, o W A S D y flechas en la computadora, con choques contra los equipos. Una persona a escala junto al transformador sirve para comparar tamaños. Medir da la distancia entre dos puntos tocados (total, horizontal y vertical). Las cotas muestran las medidas principales y la altura mínima de partes vivas por nivel de tensión, tomada de la tabla de distancias de IEC 61936-1 como referencia (revisar la norma o el reglamento que aplique). La escena tiene postes de iluminación y letreros de peligro.
- **Planos para descargar:** plano de planta a escala en PNG, con barra de escala y aviso de derechos, y el modelo 3D en OBJ con medidas en metros.
- **Subir unifilar:** botón junto a Simular y Cotizar (también visible con la hoja del celular abajo). Se carga una imagen o un PDF del diagrama y se lee su texto en el mismo navegador (el archivo no se sube a ningún lado). Con lo que encuentra llena una revisión editable con un unifilar dibujado; al confirmar, arma esa subestación en 3D y ajusta la cotización.

No incluye precios de ningún proveedor.

### Qué puede leer el lector de unifilares

- **Lee bien:** el texto de un PDF hecho en computadora (de un programa de dibujo o de texto): tensiones en kV, potencia en MVA, impedancia en %, etiquetas como T-1, 52-F3, Alimentador 4, Línea 1, enlace, banco de capacitores, reconectador y relés, y códigos de diagramas de distribución como T551, B205, L280, 21B6, 25 (by-pass), U1 y S.P.
- **Lee con errores:** fotos, capturas y PDF escaneados, con OCR (Tesseract.js), que empieza solo al cargar la imagen. Textos pequeños, girados o a mano salen mal o no salen, y puede confundir L, T o B con 1, o 13,2 con 3,2. Si no lee nada, lo dice y no construye sin avisar. El OCR necesita descargar sus datos, así que funciona en el sitio publicado y no en vistas previas que bloquean descargas.
- **No reconoce:** los símbolos dibujados ni las líneas punteadas. Cuenta los equipos por sus etiquetas, así que siempre hay una revisión para corregir antes de construir, donde se marca también lo que está fuera de servicio.
- **Lo que arma:** 1 o 2 líneas de entrada, 1 o 2 transformadores, barra simple o partida con enlace (con 2 transformadores), de 1 a 12 alimentadores con sus nombres, barras de transferencia con by-pass, un generador, hasta 2 transformadores de servicio propio, banco de capacitores y equipo fuera de servicio. El unifilar del panel copia el diagrama leído con sus nombres y códigos, y el 3D lo arma igual. Las tensiones se ajustan a 69, 138 o 230 kV y a 13,8, 24,9 o 34,5 kV. En la simulación eléctrica, dos transformadores se calculan como uno equivalente en paralelo.

## Estructura

- `index.html`: la página.
- `modulo.css`: estilos propios de este simulador.
- `motor/`: motor común de simulación 3D (el mismo que usa el repositorio simulaciones-3d de la autora, con ajustes para este proyecto).
- `js/modulo.js`: modelo eléctrico, protecciones, escenarios y lecciones.
- `js/escena.js`: escena 3D, equipos, efectos y capas.
- `js/equipos.js`: fichas de los equipos y diagrama unifilar.
- `js/prediseno.js`: lista para cotizar y lector de cotizaciones pegadas.
- `js/panel.js`: panel con las pestañas Simular, Cotizar y Proyecto, y hoja del celular.
- `js/proyecto.js`: mapa y ruta, perfil y flecha de un vano, y cronograma.
- `js/xlsx.js`: escritura de archivos .xlsx en el navegador.
- `js/diagrama.js`: lector de unifilares en imagen o PDF, revisión y topología de la escena.
- `docs/subestacion.md`: guía del modelo y de cómo usarlo.
- `capturas/`: imágenes generadas con el propio simulador.

Para probarlo en la computadora: abrir una terminal en la carpeta y correr `python3 -m http.server`, luego abrir http://localhost:8000.

## Derechos

© 2026 Claudia Isabel Figueroa. Todos los derechos reservados. Ver [LICENSE](LICENSE) y [CREDITOS.md](CREDITOS.md).
