# Auditoría de funciones de Sunflower Land en AlarmaSFL

**Revisión:** 23–24 de diciembre de 2026  
**Referencia funcional:** herramientas públicas de PrimerasCripto para Sunflower Land.  
**Alcance:** se incluyen las páginas de juego y granja, pero se excluye deliberadamente **Finanzas**. Las tres herramientas propias de AlarmaSFL se documentan aparte.

## Criterio de estado

- **Integrado:** existe una función conectada a datos disponibles; todavía requiere prueba real de uso para considerarse validada al 100%.
- **Parcial:** hay una parte funcional, pero faltan datos, reglas, integraciones o casos.
- **Manual:** el usuario introduce los datos; no equivale a una calculadora alimentada automáticamente por las reglas de SFL.
- **Pendiente:** la página o el botón existe, pero falta implementar o verificar la función principal.

La presencia de una página no se considera prueba de que su función esté completa.

## Páginas de granja

| Página | Cómo funciona la herramienta de referencia | Situación del código AlarmaSFL | Trabajo necesario |
|---|---|---|---|
| Resumen | Centraliza granja, producción, inventario, mercado, estado y accesos rápidos. | Parcial: perfil, mercado y actividad local. | Conectar módulos y mostrar estados de datos faltantes sin depender de la carga del mercado. |
| Guía | Detecta la etapa de la granja y prioriza requisitos de la siguiente expansión, isla o reputación. | Parcial: campos de perfil y checklist local. | Motor de progreso y requisitos oficiales por isla, nivel y ruta. |
| Mapa | Dibuja la isla con cultivos, árboles, nodos, edificios y decoraciones en sus posiciones; muestra detalles y tiempos. | Parcial: lector de colocaciones y mapa desde el perfil. | Validar formatos de ubicación, coordenadas, capas, rotación, timers y objetos nuevos. |
| Animales y mascotas | Lee los animales reales, calcula comida, producción y rentabilidad con mejoras activas. | Parcial: referencia animal; mascotas siguen manuales. | Resolver esquema real del roster, cantidades, boosts, enfermedades, ciclos y coste por alimento. |
| Entregas | Carga pedidos diarios; valora ingredientes y compara recompensa en FLOWER, Coins o tickets. | Manual/parcial: formulario y lectura opcional de pedidos en el perfil. | Fuente viva de pedidos; separar monedas y valorar cada ingrediente con su comisión. |
| Excavación | Usa pistas del tablero/cueva para deducir casillas seguras y tesoros; puede calcular probabilidades cuando no hay solución determinista. | Parcial: tablero manual y propagación determinista. | Añadir análisis global/probabilístico y reglas de cueva/Myco Bin solo después de validar sus probabilidades. |
| Capítulo | Controla tickets diarios/semanales, tareas, pedidos y artículos de Stella. | Parcial/manual: campos, objetivos y ranking Community API. | Sincronizar tareas, recompensas, fechas, tienda y pedidos de temporada. |
| Producción | Calcula producción diaria de cultivos, árboles, invernadero, máquina, flores y nodos con skills, NFTs, wearables y buffs. | Parcial: tiempos de cultivos y ciclos 24 h; faltan rendimientos/costes. | Catálogo completo de yields, desbloqueos, boosts, cosechas y coste de replantación. |
| Aging Shed | Desglosa recetas y costes de cebos, fermentados, pickles, fertilizantes y especias; compara producir y comprar/vender. | Manual: calcula lote con coste y precio introducidos. | Recetas, tiempos, rendimientos, ingredientes y multiplicadores verificables. |
| Facciones | Muestra marks, rango, progreso a recompensas y tienda de Eldric. | Parcial: perfil, proyección, registro de artículos y ranking. | Tabla de rangos, objetivos, tienda y recompensas sincronizada con temporada. |
| Inventario | Valora inventario a precio P2P y compara vender, conservar o fabricar; guarda cambios entre visitas. | Parcial: inventario de perfil, precios, impuestos, snapshots y comparador. | Mejorar cantidades compuestas, objetos no comerciables, coste de oportunidad y persistencia entre dispositivos. |
| Simulador | Activa/desactiva skills, NFTs, wearables, coleccionables y buffs para comparar FLOWER/día y retorno por temporada. | Manual/parcial: compara multiplicadores introducidos por el usuario. | Motor por efecto, stacking, incompatibilidades, duración, temporada y retorno. |
| Skills | Planifica puntos por árbol, desbloqueos de tiers y progreso. | Parcial: calcula presupuesto; no incluye todavía un árbol completo interactivo. | Catálogo de skills, dependencias, costes, tiers, efectos y validación por nivel/ascensión. |

## Páginas del juego

| Página | Cómo funciona la herramienta de referencia | Situación del código AlarmaSFL | Trabajo necesario |
|---|---|---|---|
| Eventos | Lista eventos vigentes, fecha de cierre, tienda, minijuegos y estrategias/builds. | Parcial: consulta anuncios de Discord; no modela mecánicas del evento. | Eventos activos con expiración, tiendas, tareas, minijuegos y efectos comprobados. No mostrar eventos expirados como actuales. |
| Animales | Tabla de niveles 0–15, XP, comida, producción y comparación de alimentación. | Parcial: niveles 1–15, comida favorita, piensos y escarabajos. | Validar progresión/costes; completar alternativas por animal; resolver discrepancias de coste. |
| Subastas | Calendario, lotes, fechas y resultados. | Parcial: endpoint Community API y vista conectados por código. | Validar respuesta real, paginación, zona horaria, lotes y resultados. |
| Edificios | Costes de construcción y mejora por nivel, materiales, Coins y tiempo. | Manual: requisitos editables y coste P2P de faltantes. | Catálogo completo por edificio/nivel con requisitos oficiales. |
| Nivel Bumpkin | XP acumulada, nivel objetivo, desbloqueos y ascensiones. | Manual/parcial: calcula XP restante y días con XP diaria introducida. | Curva oficial, desbloqueos y costes de ascensión versionados. |
| Cofres | Probabilidades y recompensas de cofres/cajas del capítulo y otras fuentes. | Parcial: valor esperado con probabilidades introducidas a mano. | Datos de premios/probabilidades de la versión actual y coste de llaves. |
| Conversor de monedas | Convierte FLOWER y Coins y compara opciones con tasas conocidas. | Manual: permite indicar tasa de conversión. | Verificar tasa y habilidades aplicables; no mezclar conversión con precio NPC o P2P. |
| Coleccionables | Catálogo por categoría, temporada, boost, búsqueda, filtros de comerciabilidad y disponibilidad para retirar. | Parcial: lista P2P de collectibles, wearables, buds y pets. | Conectar assets de la granja, temporadas, boosts, withdrawal status, filtros y metadatos oficiales. |
| Cocina | Recetas por estación, tiempos, XP, raciones y coste con mejoras activas. | Manual: guarda recetas y calcula ingredientes/coste introducidos. | Base completa por estación, desbloqueo, tiempo, XP, yield y boosts. |
| Crafteo | Recetas con ingredientes, cantidades, forma/posición y coste P2P de entradas. | Parcial/manual: captura ingredientes, salida y layout; no hay catálogo completo. | Catálogo versionado y motor de coste de oportunidad/compra, con inputs no comerciables separados. |
| Expansiones | Requisitos por isla, terreno, nivel, ruta y materiales. | Manual: calcula faltantes desde el inventario y floor P2P. | Tabla completa y validada de expansiones y condiciones. |
| Pesca | Cebos/chum, especies, probabilidades, costes y valor esperado. | Parcial: conserva la calculadora manual de captura esperada e integra la guía de ChuckFresco con 38 peces, temporadas, cebos aceptados, gustos, cebos de mercado y 8 Marine Marvels; búsqueda y filtros funcionales. | Añadir recetas garantizadas de Fish Market, crustáceos, fuentes de mapas, drop rates y boosts desde sus páginas específicas. No asignar probabilidades sin fuente. |
| Flores | Semillas, temporadas, tipos de flor, cruces y combinaciones de padres. | Parcial/manual: campos de semilla, estación, tiempo y coste. | Grafo genético, disponibilidad estacional, resultados de cruce y reglas actuales. |
| Mercado | Cotizaciones y evolución histórica del mercado P2P. | Parcial: Worker, floor, última venta, mejor oferta, Sequence e historial. | Prueba de todas las categorías, frescura, paginación, cobertura y consistencia. |
| Novedades | Noticias y anuncios oficiales del juego. | Parcial: comparte cargador de anuncios con Eventos. | Fecha, autor, enlace fuente y deduplicación; conservar la fuente original. |
| Entregas de NPC | Pedidos dinámicos, ingredientes y recompensas por tipo de moneda. | Manual/parcial: comparte calculadora de Entregas. | Catálogo diario real y reglas específicas por NPC/pedido. |
| Mascotas | Alimentación, energía, XP, razas, perks y recursos obtenidos. | Manual: campos libres; sin datos de razas ni ciclos. | Catálogo de mascotas, costes/beneficios y regeneración de energía. |
| Misiones de Pumpkin Pete | Búsqueda de respuestas y recompensas de misiones/preguntas. | Manual: registro local de preguntas y respuestas. | Base consultable/versionada de respuestas verificadas, sin fingir integración oficial. |
| Nodos de recursos | Producción por nodo, herramientas, recetas, stock y rentabilidad. | Parcial: materiales, tiempos, producción conocida, herramientas y recetas. | Confirmar yields, durabilidad/usos y coste de herramienta por uso; no calcular beneficio neto sin ellos. |
| Tiendas | Artículos, precios, stock y reposición. | Manual/parcial: proyección de stock y reposición introducidos. | Catálogo por tienda, inventario inicial, reposición, límites y precios actuales. |
| Estadísticas | Conteos del catálogo por clase/colección/objeto. | Parcial: conteos del catálogo y ranking. | Separar IDs existentes, objetos comerciables, oferta circulante y assets de granja. |
| Vídeos | Guías y tutoriales vinculados a funcionalidades concretas. | Pendiente: tabla genérica de referencias manuales. | Catálogo curado por tema, idioma, autor y fecha; no inventar enlaces. |

## Herramientas propias de AlarmaSFL

| Herramienta | Estado | Alcance actual |
|---|---|---|
| Alarmas | Parcial | Guarda límites locales P2P/Sequence. No equivale a vigilancia continua ni a notificaciones fiables con la web cerrada. |
| Calculadoras | Parcialmente integrado | Compra/venta, punto de equilibrio y beneficio de receta. El neto queda pendiente si falta comisión o dato esencial. |
| Auditoría | Integrado | Conserva entradas, pasos, fórmulas, resultados y advertencias; los cálculos incompletos no se convierten en cero. |

## Reutilización sin duplicar lógica

La implementación debe conservar una sola fuente de verdad para funciones compartidas:

- **Motor común:** cálculos puros y testeables de producción, nodos, impuestos, inventario, cestas, valor esperado y excavación.
- **Entregas:** una presentación/evaluador compartido para pedidos de granja y NPC; las fuentes de datos siguen diferenciadas.
- **Cocina y Crafteo:** estructura compartida de receta, pero catálogos y reglas propios separados.
- **Eventos y Novedades:** cargador de anuncios compartido; cada página puede filtrar/presentar el mismo origen.
- **Vídeos y referencias:** tabla genérica reutilizable, que no sustituye un catálogo oficial.
- **Mercado y cálculos:** impuestos, valoración de cesta, precio de compra y precio de venta deben seguir en un solo motor/adaptador.

## Verificaciones técnicas

- El workflow de Pages se separó en dos trabajos: validación/empaquetado y despliegue dependiente del primero.
- La ejecución 51491116781 publicó correctamente el artefacto github-pages.
- La ejecución Android 51491116790 generó AlarmaSFL-APK.
- El Worker permite auctions, discordAnnouncements, ticketLeaderboard, marksLeaderboard y statsLeaderboard; los tipos de esos botones coinciden con la lista permitida.
- Se detectaron discrepancias de costes de animales y falta de datos loopXP en la web; se añadieron salvaguardas y pruebas. La siguiente ejecución de CI debe confirmar esos cambios.

## Orden recomendado de implementación

1. Congelar contratos de API, catálogo, precios y forma del perfil; probar el arranque en navegador real.
2. Completar módulos con datos disponibles: mercado, inventario, animales, producción y nodos.
3. Incorporar datasets oficiales versionados: recetas, skills, edificios, expansiones, cocina, flores, pesca, mascotas y cofres.
4. Conectar módulos de Community API: mapa, entregas, capítulo, facciones, subastas, eventos y estadísticas.
5. Hacer pruebas de extremo a extremo por página y acción; verificar cálculos con escenarios conocidos.
6. Solo después de cerrar brechas funcionales, rediseñar la interfaz y repetir las pruebas en móvil y escritorio.

**Regla de calidad:** una función solo pasa a “integrada” cuando sus datos, fórmulas, errores, casos incompletos y comportamiento con el juego actual han sido comprobados.

## Implementación 1 — Skills y boosts NFT (1 de enero de 2027)

| Área | Estado actualizado | Qué hace | Límites explícitos |
|---|---|---|---|
| Catálogo de Skills | Integrado | Sincroniza 168 skills, 13 árboles, tiers, costes, requisitos, estado deshabilitado y efectos por rango desde `bumpkinSkills.ts`. | Los materiales de `requirements.items` se advierten, pero no se reservan ni compran. Las restricciones de isla se muestran; no se simula una expansión. |
| Planificador | Integrado | Importa rangos desde `bumpkin.skills` cuando el perfil los expone; permite modificar el build local y valida puntos, coste de rangos y desbloqueo de tiers. | El plan se guarda en el navegador y no modifica la granja ni el estado del juego. |
| Catálogo de boosts NFT | Integrado | Registra efectos por artículo y actividad, incluyendo cantidades, probabilidad, recortes de coste, tiempo, stock y XP. | Los efectos informativos no se convierten falsamente en FLOWER/día. La selección de actividad debe coincidir con el uso real del artículo. |
| ROI de skills/NFT | Integrado con alcance limitado | Aplica factores de crecimiento, yield, multiplicador, tasa de producción y costes de skills admitidos; calcula unidades adicionales, costes elegibles, comisión, payback y horizonte. | Solo monetiza los tipos de efecto modelados. El usuario debe introducir precio P2P, ritmo de eventos y costes elegibles; la comisión se toma de isla/VIP/Trading Shrine o se sustituye manualmente. |
| Auditoría | Integrado | Registra entradas, fórmulas, modificadores aplicados y advertencias del escenario. | El simulador no altera inventario, equipos, skills ni objetos colocados. |

### Fuentes de esta implementación

- Árbol oficial: `sunflower-land/sunflower-land/src/features/game/types/bumpkinSkills.ts`, sincronizado desde el commit registrado en `web/skills-data.js`.
- Reglas de asignación y rangos: `src/features/game/events/landExpansion/choseSkill.ts` y `upgradeSkill.ts`.
- Boosts Ascension Age: especificación final del repositorio oficial, issue [#7512](https://github.com/sunflower-land/sunflower-land/issues/7512).

No se marca como integración completa un efecto que dependa de probabilidades, duración, XP, stock o un valor de artículo que el simulador no pueda calcular con las entradas disponibles.


## Implementación 2 — Animales y abejas (1 de enero de 2027)

| Área | Estado | Qué quedó integrado | Límites explícitos |
|---|---|---|---|
| Progresión animal | Integrado | Niveles 1–15, XP por nivel, productos base por nivel y bucle del nivel 15 para gallinas, vacas, ovejas y cerdos. | Las recompensas se muestran como producción base; no se aplican objetos no detectados. |
| Alimentación P2P web | Integrado | Comparador por tramo que usa recetas de Kernel Blend, Hay, NutriBarley, Mixed Grain, Omnifeed, los cuatro Slops del cerdo y escarabajos; el coste usa floors P2P verificados de ingredientes. | Sin precio verificado el coste queda pendiente. Gemas y entradas no listadas no se convierten a FLOWER. |
| Modificadores de alimentación | Integrado con alcance limitado | Aplica al comparador Efficient Feeding, dietas por especie, Chonky Feed y Pig Onesie si la granja expone esos rangos/equipos. | No se estiman santuarios temporales ni efectos que la respuesta no identifique. |
| Estado de animales | Integrado | Lee los animales individuales de henHouse, barn y pigpen; muestra estado, XP, XP al siguiente nivel, awakeAt, comida activa y barro. | La hora real depende del estado/ventanas del juego; se usa awakeAt del perfil cuando existe. |
| Proyección por próxima reclamación | Integrado con alcance limitado | Muestra productos base al nivel actual, aplica las skills animales reconocidas y valora la venta con comisión P2P por producto. | Es valor neto de venta por reclamación, no beneficio final: excluye coste de comida y boosts de NFT/wearables de producción no modelados. |
| Colmenas | Integrado | Muestra el Honey acumulado como honey.produced dividido por 86.400.000 ms y estima el yield de cosecha con Bee Suit, Honeycomb Shield, Sweet Bonus, King of Bears y Ruins Flower cuando se reconocen activos. | No promete una hora de cosecha. Hyper Bees, Flowery Abode, flores, santuarios y clima afectan el trabajo acumulado; no se aplican dos veces. |
| Costes Android | Integrado con referencias separadas | La tabla conserva costes históricos y añade coste de ingredientes P2P verificados para el alimento más rentable; la ganancia usa el coste P2P solo cuando está completo. | Las recetas alternativas de Slop se comparan en detalle en web; se muestra el menor ingrediente cotizado con una advertencia de las alternativas sin precio. Android deja el coste pendiente cuando no hay floor para todas las alternativas, para no presentar un mínimo parcial como definitivo. |
| Descanso Android | Integrado | Muestra awakeAt cuando el perfil lo expone, el estado de reclamación y el progreso normalizado de Honey en colmenas. | No se fuerza una estimación de tiempo restante cuando la API no trae awakeAt. |

### Reglas verificadas con el juego

- Descanso base de animales: 24 horas. La reducción por skills/objetos solo se usa en la proyección si se reconoce en la granja.
- XP de escarabajos: Green 100, Blue 200, Pink 400 y Amber 800.
- El cerdo usa los umbrales de XP de la vaca y su producción es Truffle: 1 (niveles 1–3), 2 (4–7), 3 (8–14) y 4 (nivel 15). Bristles no se incluye como producción por cosecha; se obtiene por intercambio.
- Las porciones para completar un nivel se redondean hacia arriba a acciones enteras.
- El coste de referencia 0→15 del cerdo se corrige de 0,779 a 1,534 FLOWER porque la suma de las cuatro etapas es 1,534. El total anterior no se mantiene como dato válido.

### Fuentes oficiales sincronizadas el 1 de enero de 2027

- sunflower-land/sunflower-land/src/features/game/types/animals.ts
- src/features/game/lib/animals.ts
- src/features/game/types/pigFeeds.ts (#7721)
- src/features/game/lib/updateBeehives.ts
- src/features/game/events/landExpansion/harvestBeehive.ts
- src/features/game/types/bumpkinSkills.ts

El comparador no utiliza precios inventados: solo monetiza los ingredientes/productos para los que el catálogo devuelve un precio P2P utilizable.


## Implementación 3 — Producción: cultivos, Fruit Patch e invernadero (1 de enero de 2027)

| Área | Estado | Qué quedó integrado | Límites explícitos |
|---|---|---|---|
| Cultivos | Integrado con alcance explícito | 25 cultivos con tiempos oficiales, precio oficial de semilla en FLOWER, producción base por parcela y proyección de ciclos completos/24 h. Se aplica Green Thumb, Strong Roots, Young/Experienced/Old Farmer, Acre Farm y Hectare Farm cuando el perfil expone sus rangos. | Una parcela por fila; no presupone cuántas parcelas están plantadas. Excluye efectos de fertilizante, clima, posición/AOE, ventanas temporales y drops aleatorios. |
| Fruit Patch | Integrado con ciclo vital esperado | 9 frutas, coste/tiempo oficial de semilla, 3–5 cosechas por árbol (4 esperadas; el máximo del randomInt es exclusivo) y 4 cosechas fijas para Celestine/Lunara/Duskberry. Aplica Catchup, Long/Short Pickings, Fruitful Fumble, Zesty Vibes y varios boosts equipados/colocados que el perfil permite detectar. | El margen es explícitamente previo a tala: no deduce Axe ni valora Wood final. Los modificadores probabilísticos de Generous Orchard y weather no se convierten en cosechas garantizadas. |
| Invernadero | Integrado con costes separados | Grape/Rice/Olive, tiempos, cuatro macetas máximas, precio oficial de semilla, Oil por ciclo y skills Glass Room, Seeded Bounty, Greasy Plants, Slick Saver, Rice and Shine y crecimiento específico. Rice Shirt y varios boosts concretos son reconocidos si aparecen activos. | La rentabilidad 24 h queda pendiente si falta precio P2P verificable de Oil/producto o comisión. No incluye fertilizante, clima, ventanas temporales ni críticos aleatorios. |
| Auditoría | Integrada | Fórmulas, cotizaciones, cantidades, costes de semilla/Oil, skills aplicadas y advertencias por módulo se guardan en Auditoría. | Los ciclos de 24 h son completos y presuponen replantación inmediata; no equivalen a actividad real observada. |
| Android | Referencia compartida actualizada | La aplicación muestra el mismo catálogo oficial de semillas/tiempos y extiende el cálculo nativo de producción con venta neta, semilla y margen cuando hay datos suficientes. | No se infiere una tasa entre Coins y FLOWER; datos de Oil/mercado ausentes permanecen pendientes. |

### Fuentes oficiales contrastadas

- `src/features/game/types/crops.ts`: cultivo, precio y tiempo de semilla; Rice/Olive y semilla de invernadero.
- `src/features/game/types/fruits.ts`: frutas, semillas, coste y tiempo del Fruit Patch; Grape seed.
- `src/features/game/events/landExpansion/fruitPlanted.ts`: rango aleatorio 3–6 y ciclo de regrowth.
- `src/features/game/events/landExpansion/fruitHarvested.ts`: producción de frutas y efectos activos.
- `src/features/game/events/landExpansion/fruitTreeRemoved.ts`: tala, Axe y recompensa de Wood.
- `src/features/game/events/landExpansion/plantGreenhouse.ts`: Oil/cycle, Seeded Bounty, Slick Saver, Greasy Plants, Rice Shirt y tiempos.
- `src/features/game/events/landExpansion/harvestGreenHouse.ts`: yield base y boosts de Glass Room, Seeded Bounty, Greasy Plants y wearables.
- `src/features/game/events/landExpansion/plant.ts` y `harvest.ts`: tiempo/rendimiento de cultivos y skills de cosecha.

Los costes de semilla publicados en la tabla oficial se conservan en FLOWER; Oil solo se monetiza con una cotización P2P verificable. Las ventas se netean con la comisión de la isla/VIP/Trading Shrine y no se mezclan monedas.


**Corrección de rango aleatorio (revisión de código fuente):** `randomInt(min, max)` usa `Math.floor(Math.random() * (max - min) + min)`, con máximo exclusivo. `randomInt(3, 6)` produce 3, 4 o 5; la media exacta es 4. Se ha corregido el ciclo de Fruit Patch en las proyecciones y pruebas.

**Disponibilidad temporal de cultivos:** Saltwort y Crystal Leaf se mantienen como filas del catálogo porque forman parte de Chapter Crop Week, pero la web ya no los presenta como margen permanente: se identifican como cultivos de evento y el beneficio queda fuera del ranking operativo general. Android ya los mostraba como no disponibles fuera del evento.


## Implementación 4 — Nodos de recursos y herramientas (1 de enero de 2027)

| Área | Estado | Qué quedó integrado | Límites explícitos |
|---|---|---|---|
| Nodos colocados | Integrado con datos del perfil | Lee trees, stones, iron, gold, crimstones y sunstones; cuenta solo nodos con coordenadas y convierte nodos mejorados a equivalentes base (×4/×16). | Sin perfil o sin coordenadas no inventa cantidades colocadas. |
| Ciclos y producción | Integrado con alcance base | Recuperaciones oficiales de 2h/4h/8h/24h/72h; yield base con +20% esperado de Native para Wood/Stone/Iron/Gold; Crimstone incorpora media de racha de +2 cada quinta mina. | No aplica otros skills, boosts AOE, NFTs, clima ni eventos. Oil queda pendiente por ciclo/rendimiento variable de la reserva. |
| Herramientas | Integrado | Cada acción consume una herramienta. Catálogo oficial de Axe/Pickaxe/Stone Pickaxe/Iron Pickaxe/Gold Pickaxe, recetas de materiales y precio en Coins; stock y reposición separados. | Coins nunca se convierten a FLOWER. El margen FLOWER se muestra antes del coste Coins. |
| Coste de receta | Integrado con cobertura de mercado | Ingredientes de herramienta valorados por floor P2P verificado; faltantes dejan el margen pendiente. | No se resta el coste de la herramienta como si tuviera durabilidad; cada acción consume una unidad. |
| Auditoría | Integrada | Registra nodos colocados, equivalentes, ciclos, producción, ventas netas, usos de herramienta, receta, FLOWER y Coins. | Los boosts no modelados quedan explícitamente excluidos. |
| Android | En actualización | El informe nativo debe usar nodos colocados del perfil y separar receta FLOWER de coste Coins. | No se proyecta Oil sin estado suficiente. |

### Fuentes oficiales contrastadas
- `src/features/game/types/tools.ts`: precios Coins, recetas y stock de herramientas.
- `src/features/game/types/resources.ts`: familias, nodos avanzados y equivalencias 1/4/16.
- `src/features/game/lib/constants.ts`: recuperación base de árboles, piedra, hierro, oro, Crimstone y Sunstone.
- `src/features/game/lib/resourceNodes.ts`: nodos colocados, equivalencias y tiempos de recuperación.
- `src/features/game/events/landExpansion/chop.ts`, `stoneMine.ts`, `ironMine.ts`, `mineGold.ts`, `mineCrimstone.ts`: rendimiento, consumo de herramienta y modificadores.

**Corrección de alcance:** los conteos estáticos anteriores no se asignan a la granja. La web y Android leen nodos colocados del perfil; si el campo no está presente, producción y usos quedan pendientes. El promedio Native se presenta como esperado, no como cosecha garantizada.

**Corrección de alcance:** los conteos estáticos anteriores no se asignan a la granja. La web y Android leen nodos colocados del perfil; si el campo no está presente, producción y usos quedan pendientes. El promedio Native se presenta como esperado, no como cosecha garantizada.
