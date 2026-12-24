# Créditos y licencias

Subestación eléctrica 3D, prototipo educativo. Última revisión: 23 de diciembre de 2026.

## Código y recursos de terceros que usa la página

| Recurso | Uso | Licencia | Fuente |
|---|---|---|---|
| three.js r128 | Motor de render 3D (se carga desde cdnjs, no se modifica) | MIT, © 2010-2021 three.js authors | https://github.com/mrdoob/three.js |
| pdf.js 3.11.174 (Mozilla) | Leer y dibujar el PDF del unifilar que carga el usuario. Se descarga de cdnjs solo al abrir un PDF, no se modifica | Apache License 2.0 | https://github.com/mozilla/pdf.js |
| Tesseract.js 5.1.1 y datos de idioma español | Leer el texto de una imagen del unifilar (OCR). Se descarga solo al cargar una imagen o un PDF escaneado, no se modifica | Apache License 2.0 | https://github.com/naptha/tesseract.js |
| Leaflet 1.9.4 | Mapa de la pestaña Proyecto. Se descarga de cdnjs solo al abrir el mapa, no se modifica | BSD 2-Clause, © 2010-2023 Volodymyr Agafonkin, © 2010-2011 CloudMade | https://github.com/Leaflet/Leaflet |
| Mosaicos de OpenStreetMap | Fondo del mapa, con la atribución que pide | Datos bajo Open Database License (ODbL), © colaboradores de OpenStreetMap; uso de mosaicos según su política | https://www.openstreetmap.org/copyright |
| Inter e Inter Tight | Tipografías de la interfaz | SIL Open Font License 1.1 | https://rsms.me/inter |

Las licencias MIT, BSD 2-Clause y Apache 2.0 permiten uso comercial, modificación y distribución, siempre que se conserve el aviso de copyright. La OFL permite usar las fuentes en productos comerciales; lo único que no permite es vender las fuentes por sí solas.

## Programado desde cero para este proyecto

- Modelo eléctrico en por unidad: flujo de carga, regulación con OLTC, cortocircuito trifásico y de fase a tierra con componentes simétricas, corriente de energización, sobretensión por rayo y nivel básico de aislamiento.
- Protecciones: curvas IEC inversa normal para 50/51 y 50N/51N, recierre 79, diferencial 87T y bloqueo 86.
- Geometría de todos los equipos (pararrayos, transformadores de medida, seccionadores, interruptores, transformador de potencia, pórticos, aisladores, malla, caseta), texturas de grava, pasto, asfalto, hojas, zacate, concreto, acero galvanizado y malla ciclón generadas por código, cielo con nubes, terreno con lomas, árboles y efectos. No se usan modelos 3D, imágenes ni mapas de entorno de terceros.
- Fichas de equipos, diagrama unifilar en vivo y prediseño con lista de equipos y campos de costo vacíos.
- Lector de unifilares: búsqueda de tensiones, potencias, impedancias y etiquetas en el texto del diagrama, revisión editable, dibujo del unifilar que se va a construir y armado de la escena con una o dos líneas, uno o dos transformadores, barra partida con enlace y banco de capacitores.
- Estudios de red: curvas de coordinación de protecciones con revisión del margen, límite térmico simplificado del transformador, y contingencias N-1.
- Fichas de equipos enlazadas a las partidas de la cotización, y descarga del unifilar en SVG.
- Pestaña Proyecto: mapa con ubicación y ruta, medición de largo sobre el elipsoide, descarga GeoJSON y KML, perfil de vano con flecha por parábola y catenaria, revisión de distancia al suelo y cronograma por etapas con dependencias.
- Recorrido en tercera persona con persona a escala, mapa de choques, control táctil, medición, cotas, alturas de seguridad, postes de luz, letreros de peligro, plano de planta en PNG y exportación del modelo a OBJ (formato abierto).
- Escritura de hojas de cálculo .xlsx en el navegador (formato abierto Office Open XML), sin bibliotecas.
- `motor/engine.js` y `motor/estilo.css` vienen del repositorio simulaciones-3d de la misma autora, con cambios para este proyecto: la escena recibe el renderizador, se puede fijar el ángulo inicial de la cámara y el límite de inclinación.

## Fuentes tomadas solo como referencia o inspiración

No se copió código, modelos, textos, tablas ni diseño visual de ninguna.

- IEEE C57.109 (curvas de daño del transformador por fallas pasantes) e IEEE 242 (coordinación de protecciones): referencia técnica general para el límite térmico y el margen entre relés.
- Normas IEC 60617 (símbolos del unifilar), ANSI/IEEE C37.2 (números de función de los relés), IEC 60255 (curvas de tiempo inverso), IEEE 80 (malla de tierra) e IEC 60071 (niveles de aislamiento): se usaron como referencia técnica general.
- IEC 61936-1 (instalaciones de más de 1 kV en c.a.): referencia para la altura mínima de partes vivas en las cotas.
- Simulaciones PhET, Universidad de Colorado Boulder: idea de experimentos guiados de predecir, probar y explicar.

## Regla para lo que se agregue

Antes de agregar código, modelos o texturas de otra persona, revisar la licencia en su repositorio oficial. Solo usar MIT, Apache 2.0, BSD, CC0 o CC-BY (con atribución), y anotarlo en esta tabla. Nada de recursos propietarios. No poner precios de proveedores ni inventados.

## Derechos sobre el trabajo propio

Todo lo que no es de terceros: Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados (ver LICENSE). Las licencias de esta lista cubren solo los componentes de terceros.
