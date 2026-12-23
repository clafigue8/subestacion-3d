# Subestación eléctrica 3D

Simulador educativo de una subestación de distribución de 138/34,5 kV y 25 MVA, con prediseño y lista de equipos para cotizar.

Sitio: https://clafigue8.github.io/subestacion-3d/

![Vista general de la subestación](capturas/vista-general.png)

## Qué tiene

Abre ya configurada, con la subestación a pantalla completa. Al lado (abajo, como hoja que se arrastra, en el celular) hay un panel con dos pestañas: **Simular** y **Cotizar**.

- **Patio en 3D:** línea de entrada, pararrayos, transformadores de potencial y de corriente, seccionadores con cuchilla de puesta a tierra, interruptores de tanque vivo y de tanque muerto, transformador de potencia con conservador, radiadores y ventiladores, barras de media tensión, alimentadores, malla de tierra, blindaje con mástiles y caseta de control. Se puede cortar el transformador para ver el núcleo y los devanados.
- **Ficha de cada equipo:** al tocarlo se ve qué hace, dónde va en el diagrama unifilar y cómo actúa en la simulación.
- **Unifilar en vivo:** muestra qué está energizado, el estado de cada interruptor y dónde ocurre la falla. Tocar un símbolo lleva la cámara al equipo.
- **Simulación:** flujo de carga con OLTC y ventiladores, cortocircuito trifásico y a tierra calculados con componentes simétricas, relés 50/51 y 50N/51N con curva IEC inversa normal, recierre 79, diferencial 87T con bloqueo 86, rayos con y sin pararrayos y la secuencia de maniobra para mantenimiento. Lleva registro de eventos con su tiempo.
- **Cotizar:** la lista de equipos se arma con la configuración elegida y sus especificaciones. Precios y marcas vienen vacíos: se escriben uno por uno, o se pega una cotización completa o parcial (de Excel, PDF o correo) y el simulador encuentra la partida de cada línea, muestra lo que encontró para revisarlo y luego llena precio, cantidad, marca y proveedor. La cotización tipo se copia para Excel o correo, se descarga en CSV o se imprime para pedir precios. El total suma solo lo que se escribió. Los datos se guardan en el navegador.

No incluye precios de ningún proveedor.

## Estructura

- `index.html`: la página.
- `modulo.css`: estilos propios de este simulador.
- `motor/`: motor común de simulación 3D (el mismo que usa el repositorio simulaciones-3d de la autora, con ajustes para este proyecto).
- `js/modulo.js`: modelo eléctrico, protecciones, escenarios y lecciones.
- `js/escena.js`: escena 3D, equipos, efectos y capas.
- `js/equipos.js`: fichas de los equipos y diagrama unifilar.
- `js/prediseno.js`: lista para cotizar y lector de cotizaciones pegadas.
- `js/panel.js`: panel con las pestañas Simular y Cotizar, y hoja del celular.
- `docs/subestacion.md`: guía del modelo y de cómo usarlo.
- `capturas/`: imágenes generadas con el propio simulador.

Para probarlo en la computadora: abrir una terminal en la carpeta y correr `python3 -m http.server`, luego abrir http://localhost:8000.

## Derechos

© 2026 Claudia Isabel Figueroa. Todos los derechos reservados. Ver [LICENSE](LICENSE) y [CREDITOS.md](CREDITOS.md).
