# Guía del simulador de subestación

© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.

## La subestación modelada

Subestación de distribución con una línea de entrada (69, 138 o 230 kV), un transformador de potencia de 10 a 50 MVA con OLTC y enfriamiento ONAN/ONAF, una barra de 34,5 kV y de 2 a 6 alimentadores. La configuración se cambia en el botón de ajustes.

Escala de la escena: 1 unidad equivale a 10 m.

## Escenarios

| Escenario | Qué muestra |
|---|---|
| Operación normal | Cuatro alimentadores al 60 % de carga, ventiladores apagados. |
| Hora pico | Carga al 110 %: arrancan los ventiladores y el OLTC sube los taps. |
| Cortocircuito temporal | Falla trifásica a 3 km: dispara el 50, el 79 recierra y el servicio vuelve. |
| Falla a tierra permanente | Falla a tierra con 20 Ω: dispara el 51N, el recierre no la quita y el alimentador queda bloqueado. |
| Tormenta eléctrica | Rayos en la línea de entrada. Con pararrayos la tensión llega a unas 2 veces la normal; sin ellos supera el nivel básico de aislamiento, se forma un arco y actúa el 87T. |
| Mantenimiento | Secuencia correcta para aislar el transformador: interruptores, seccionadores y puesta a tierra. |

## Protecciones

- 50/51: sobrecorriente de fase, instantánea y de tiempo inverso (IEC inversa normal).
- 50N/51N: sobrecorriente de tierra, con arranque al 30 % y 50 % de los ajustes de fase.
- 79: un recierre; si la falla sigue, el alimentador queda bloqueado.
- 87T: diferencial del transformador, con bloqueo 86T.

Una falla de alta impedancia puede quedar por debajo del arranque del 51N y no detectarse. Es una de las lecciones.

## Cotizar

La lista se arma con la configuración elegida y muestra la especificación típica de cada equipo (corriente nominal, corriente de cortocircuito, tensión máxima y BIL, relaciones de TC, tensión del pararrayos). Precios y marcas están vacíos.

- **A mano:** en cada partida se escribe cantidad, precio unitario, marca y modelo, y proveedor o nota.
- **Pegando una cotización:** en "Pegar una cotización" se pegan las líneas de un Excel, un PDF o un correo. Se reconocen columnas con encabezado (descripción, cantidad, precio unitario, total, marca) y también texto libre, donde se toma la cantidad que va antes del precio y se comprueba con el total. Cada línea se compara con las partidas de la lista (sinónimos como apartarrayos, breaker, cuchilla, recloser, CT y PT incluidos). Antes de llenar nada se muestra qué partida encontró para cada línea; se puede cambiar, agregarla como partida nueva o no usarla. Las líneas de subtotal, impuestos y condiciones se ignoran.
- **Cotización tipo:** se copia para Excel o correo (con columna de código, que permite volver a pegarla ya llena y que cada línea caiga en su partida), se descarga en CSV o se imprime.

El total suma solo las partidas con precio y dice cuántas faltan. Acepta números escritos como 1,234.56 o 1.234,56.

Las especificaciones son valores normalizados para orientar; el diseño final debe verificarse con estudios de cortocircuito, coordinación de protecciones y malla de tierra.

## Armar desde un unifilar

Botón **Subir unifilar**, junto a las pestañas Simular y Cotizar, o **Cargar un unifilar** dentro de Cotizar. También se abre con la dirección terminada en `#unifilar`.

1. Elegir una imagen o un PDF. Un PDF hecho en computadora trae su texto y se lee directo. Una imagen se lee con **Leer el texto de la imagen** (OCR), que puede equivocarse.
2. El texto leído queda en **Texto del diagrama**, donde se puede corregir o escribir a mano (por ejemplo "138/34,5 kV, 2 transformadores de 25 MVA, Z 10 %, alimentadores 1 al 8, enlace, banco de capacitores 3 Mvar") y volver a buscar. Cada dato encontrado muestra el pedazo de texto de donde salió.
3. En **Revisa antes de construir** se ve el unifilar que se va a armar y se corrige lo que no coincida.
4. **Construir** recarga la página con esa subestación. Los precios y marcas ya escritos se quedan en las partidas que sigan en la lista. **Volver a la subestación tipo** regresa a la de 25 MVA.

Busca: tensiones en kV (pares como 138/34,5 kV o sueltas), MVA (de "25/33 MVA" toma el mayor), impedancia en %, transformadores (T-1, TR-2, "2 transformadores"), alimentadores (ALIM, CIRCUITO, FEEDER, SALIDA, 52-F1…), líneas (LÍNEA, LT, 52-L1…), enlace o acople de barras, capacitores y Mvar, y reconectadores. Los relés que aparezcan se anotan pero no cambian el armado.
