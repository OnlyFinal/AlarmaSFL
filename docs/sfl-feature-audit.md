# Auditoría de funciones de Sunflower Land en AlarmaSFL

**Revisión:** 23–24 de diciembre de 2026  
**Referencia funcional:** herramientas públicas de PrimerasCripto para Sunflower Land.  
**Alcance:** las 36 secciones públicas de PrimerasCripto (14 de granja y 22 del juego), incluida **Finanzas**, más las herramientas propias de AlarmaSFL. Esta auditoría diferencia paridad visual, funcional, datos disponibles y comportamiento realmente validado.

## Criterio de estado

- **Integrado:** existe una función conectada a datos disponibles; todavía requiere prueba real de uso para considerarse validada al 100%.
- **Parcial:** hay una parte funcional, pero faltan datos, reglas, integraciones o casos.
- **Manual:** el usuario introduce los datos; no equivale a una calculadora alimentada automáticamente por las reglas de SFL.
- **Pendiente:** la página o el botón existe, pero falta implementar o verificar la función principal.

La presencia de una página no se considera prueba de que su función esté completa.

## Páginas de granja

| Página | Cómo funciona la herramienta de referencia | Situación del código AlarmaSFL | Trabajo necesario |
|---|---|---|---|
| Resumen | Centraliza granja, producción, inventario, mercado, estado y accesos rápidos. | Panel de isla/ascensión, terrenos y Bumpkin desde el perfil; siguiente terreno con recursos, Coins, tiempo y coste P2P faltante; próximos edificios; catálogo de mercado con cobertura de última venta/floor; valor bruto/neto parcial y coste de reposición de inventario; actividad local y accesos por tarea. Los datos sin cobertura quedan pendientes. | Añadir señales de salud de conectividad/Worker y sincronización multi-dispositivo; extender el resumen con estados de pedidos/eventos una vez exista fuente validada. |
| Guía | Detecta la etapa de la granja y prioriza requisitos de la siguiente expansión, isla o reputación. | Perfil y checklist local más objetivo automático del siguiente terreno: normaliza isla, lee nivel y contador disponibles, consulta el catálogo oficial de expansiones, descuenta inventario conectado y valora faltantes con floor P2P; al alcanzar el límite propone la transición de isla/ascensión por separado. Los contadores no disponibles se dejan manuales/pendientes, no se inventan. | Añadir requisitos vivos de reputación, rutas específicas y otras condiciones de expansión no incluidas en la tabla de terrenos; validar los distintos esquemas de contador en perfiles reales. |
| Mapa | Dibuja la isla con cultivos, árboles, nodos, edificios y decoraciones en sus posiciones; muestra detalles y tiempos. | Parser de posiciones x/y de recursos, cultivos, frutas, flower beds, beehives, greenhouse pots y colocaciones anidadas de edificios; filtros por capa, búsqueda, celdas con múltiples objetos y detalle de coordenadas/cantidad/readyAt. No inventa posiciones: los objetos sin coordenadas se excluyen. | Completar capas de decoraciones, Buds, mascotas y otros objetos nuevos; validar rotación/offsets y cronómetros específicos en perfiles reales. |
| Animales y mascotas | Lee los animales reales, calcula comida, producción y rentabilidad con mejoras activas. | Parcial: referencia animal; mascotas siguen manuales. | Resolver esquema real del roster, cantidades, boosts, enfermedades, ciclos y coste por alimento. |
| Entregas | Carga pedidos diarios; valora ingredientes y compara recompensa en FLOWER, Coins o tickets. | Manual/parcial: formulario y lectura opcional de pedidos en el perfil. | Fuente viva de pedidos; separar monedas y valorar cada ingrediente con su comisión. |
| Excavación | Usa pistas del tablero/cueva para deducir casillas seguras y tesoros; puede calcular probabilidades cuando no hay solución determinista. | Parcial: tablero manual y propagación determinista. | Añadir análisis global/probabilístico y reglas de cueva/Myco Bin solo después de validar sus probabilidades. |
| Capítulo | Controla tickets diarios/semanales, tareas, pedidos y artículos de Stella. | Parcial/manual: campos, objetivos y ranking Community API. | Sincronizar tareas, recompensas, fechas, tienda y pedidos de temporada. |
| Producción | Calcula producción diaria de cultivos, árboles, invernadero, máquina, flores y nodos con skills, NFTs, wearables y buffs. | Catálogo versionado con 25 cultivos, 9 frutas y 3 productos de invernadero; tiempos de crecimiento, niveles y temporadas oficiales; cosechas completas/24 h, rendimiento base sin boosts, estimación de consumo de semillas de fruta con 3–5 cosechas (media 4), ingresos netos desde ventas P2P y coste de semilla por floor P2P. Se separan resultado de caja (solo faltantes a comprar, requiere inventario real) y margen económico (reposición de todas las semillas). La cola de Crop Machine se lee del perfil cuando viene incluida. | Completar efectos de skills/NFTs/wearables/buds/fertilizantes/clima por parcela, floración y cosecha; validar producción de Fruit Patch con duración aleatoria, invernadero con boosts y Crop Machine con combustible/colas completas. Si falta inventario o floor P2P, el resultado dependiente queda pendiente; no se usan precios NPC. |
| Aging Shed | Desglosa recetas y costes de cebos, fermentados, pickles, fertilizantes y especias; compara producir y comprar/vender. | Catálogo oficial de 38 peces; 171 recetas iniciables de Fermentation Rack y 108 históricas; 4 recetas iniciables de Spice Rack y 2 históricas. La calculadora del Aging Rack incluye XP Aged/Prime, costes de sal, tiempo y boosts. Las tres colas se muestran con estado/tiempo restante y la ETA asigna los nuevos lotes a los slots que se liberan primero, teniendo en cuenta trabajos existentes. Costes e ingresos usan P2P propio y cada cálculo se audita. | Completar la detección automática de coleccionables/ropa colocados en todos los formatos de perfil y contrastar la ETA con granjas reales; las recetas históricas siguen ocultas para nuevos trabajos. |
| Facciones | Muestra marks, rango, progreso a recompensas y tienda de Eldric. | Parcial: perfil, proyección, registro de artículos y ranking. | Tabla de rangos, objetivos, tienda y recompensas sincronizada con temporada. |
| Inventario | Valora inventario a precio P2P y compara vender, conservar o fabricar; guarda cambios entre visitas. | Parcial: inventario de perfil, precios, impuestos, snapshots y comparador. | Mejorar cantidades compuestas, objetos no comerciables, coste de oportunidad y persistencia entre dispositivos. |
| Finanzas | Registra historial P2P, FLOWER ganado/gastado, contrapartes y cartera. | Proxy propio a `marketplaceProfile`, perfil, contadores de operaciones, profit, FLOWER semanal, trades, contrapartes, anuncios/ofertas, libro manual, snapshots y export/import local. | Requiere validar respuesta en una granja elegible (VIP + Bumpkin 50+); traducir IDs de objetos con catálogo completo y sincronizar registro entre dispositivos. |
| Simulador | Activa/desactiva skills, NFTs, wearables, coleccionables y buffs para comparar FLOWER/día y retorno por temporada. | Manual/parcial: compara multiplicadores introducidos por el usuario. | Motor por efecto, stacking, incompatibilidades, duración, temporada y retorno. |
| Skills | Árbol y planificador de habilidades, puntos, tiers, rangos, efectos y builds. | Catálogo oficial de 168 skills y 13 árboles; puntos y Shards por rango, desbloqueos por árbol, búsqueda/filtros, cinco builds guardadas, importación de granja e import/export JSON. | Falta comparar todos los efectos especiales con resultados reales en juego y validar estados de ascensión. |

## Páginas del juego

| Página | Cómo funciona la herramienta de referencia | Situación del código AlarmaSFL | Trabajo necesario |
|---|---|---|---|
| Eventos | Lista eventos vigentes, fecha de cierre, tienda, minijuegos y estrategias/builds. | Parcial: consulta anuncios de Discord; no modela mecánicas del evento. | Eventos activos con expiración, tiendas, tareas, minijuegos y efectos comprobados. No mostrar eventos expirados como actuales. |
| Animales | Tabla de niveles 0–15, XP, comida, producción y comparación de alimentación. | Progresión por nivel, XP acumulada, productos y bucle de nivel 15; comparativa de Kernel Blend/Hay/NutriBarley/Mixed Grain/Omnifeed, slops de cerdo y cuatro escarabajos. El cálculo conserva raciones fraccionarias para comidas y unidades completas para escarabajos; prioriza floor P2P actual y etiqueta el coste de referencia usado cuando falta cotización. | Validar en juego los costes/XP de cada tramo y ampliar cobertura de precios cuando el mercado publique esos alimentos; confirmar boosts y frecuencia real de ciclos. |
| Subastas | Calendario, lotes, fechas y resultados. | Parcial: endpoint Community API y vista conectados por código. | Validar respuesta real, paginación, zona horaria, lotes y resultados. |
| Edificios | Costes de construcción y mejora por nivel, materiales, Coins y tiempo. | Catálogo de 21 edificios con requisitos por nivel, niveles Bumpkin y rutas conocidas; calculadora que descuenta inventario, valora faltantes con floor P2P propio y mantiene Coins separados. Incluye recetas estacionales de Compost Bin/Turbo/Premium Composter y Pozo de Lava para Obsidian/Sunstone. | Validar requisitos y tiempos de mejora en juego; completar tiempos no publicados y comprobar en una granja real los niveles y rutas disponibles. La cotización de Coins no se convierte automáticamente a FLOWER. |
| Nivel Bumpkin | Proyecta niveles, experiencia, ascensiones y tiempo a objetivos. | Tabla oficial de XP 1–200, bandas de ascensión, XP al siguiente nivel y a objetivo, días estimados por XP/día e importación de XP desde granja. | Falta validar el campo de ascensión exacto del perfil y casos reales de varias ascensiones. |
| Cofres | Probabilidades y recompensas de cofres/cajas del capítulo y otras fuentes. | Parcial: valor esperado con probabilidades introducidas a mano. | Datos de premios/probabilidades de la versión actual y coste de llaves. |
| Conversor de monedas | Convierte FLOWER y Coins y compara opciones con tasas conocidas. | Manual: permite indicar tasa de conversión. | Verificar tasa y habilidades aplicables; no mezclar conversión con precio NPC o P2P. |
| Coleccionables | Catálogo por categoría, temporada, boost, búsqueda, filtros de comerciabilidad y disponibilidad para retirar. | Parcial: lista P2P de collectibles, wearables, buds y pets. | Conectar assets de la granja, temporadas, boosts, withdrawal status, filtros y metadatos oficiales. |
| Cocina | Recetas por estación, tiempos, XP, raciones y coste con mejoras activas. | 89 recetas de datos oficiales: Fire Pit (21), Kitchen (29), Bakery (18), Deli (9) y Smoothie Shack (12); cálculo de coste de compra P2P y coste de oportunidad por receta. | Completar outputs/raciones, boosts, aceite y efectos de skills/NFTs; contrastar tiempos y XP en todos los edificios. |
| Crafteo | Recetas con ingredientes, cantidades, forma/posición y coste P2P de entradas. | Catálogo local de 48 objetos (26 dolls, 14 ingredientes y 8 camas), cantidades, formas de nueve casillas cuando la referencia las muestra, búsqueda/filtros y cálculo con precios P2P propios. Formas o ingredientes no publicados quedan pendientes; no se usan precios NPC. | Validar en juego las formas marcadas como conocidas, completar las recetas con forma/ingredientes no publicados y contrastar el catálogo con cambios de temporada. |
| Expansiones | Requisitos por isla, terreno, nivel, ruta y materiales. | Catálogo oficial de 82 filas estáticas (64 activas y 18 legacy/refund) para Basic, Petal Paradise, Desert y Volcano; caps oficiales 9/16/25/30. Fórmula dinámica de ascensión para terrenos 31–42 con costes por ascensión, nivel y tiempo. Planificador de ruta suma pasos, descuenta inventario conectado, valora faltantes con floor P2P y separa Coins/SFL/Gem. Incluye escenarios de descuentos oficiales documentados. Calculador separado de transición entre islas: 9 upgrades, requisitos de terrenos, Gold/Crimstone/Oil y fórmula de costes de ascensión (Crimstone/Oil/Obsidian/Coins ×1,4 por nivel). | Conectar automáticamente todos los estados de skills/equipo/monumentos y validar límites/recursos en perfiles reales; el catálogo se mantiene versionado y las monedas no P2P quedan separadas, sin conversiones supuestas. |
| Pesca | Cebos/chum, especies, probabilidades, costes y valor esperado. | Parcial: conserva la calculadora manual de captura esperada e integra la guía de ChuckFresco con 38 peces, temporadas, cebos aceptados, gustos, cebos de mercado y 8 Marine Marvels; búsqueda y filtros funcionales. | Añadir recetas garantizadas de Fish Market, crustáceos, fuentes de mapas, drop rates y boosts desde sus páginas específicas. No asignar probabilidades sin fuente. |
| Flores | Semillas, temporadas, tipos de flor, cruces y combinaciones de padres. | Codex de 53 flores y 7 semillas más planificador oficial con crossbreeds exactos, temporada, niveles y tiempos. Resuelve la flor por el historial de descubrimientos de la granja y marca el resultado dirty/no identificado si falta. Calcula crecimiento con Flower Crown, Flower Fox, Blooming Boost, Flower Power y Flowery Abode; simula Blossom Hourglass/Moth Shrine como cobertura temporal completa y Legendary Shrine como +1 garantizado. Costes de cruce y venta usan P2P propio; semillas de tienda en Coins excluidas. | Importar automáticamente wearables/collectibles activos y ventanas temporales reales; añadir probabilidades critical-hit solo cuando estén verificadas. No se modela como genética aleatoria de padres porque la mecánica oficial es un cruce determinista por recurso + descubrimientos. |
| Mercado | Cotizaciones y evolución histórica del mercado P2P. | Parcial: Worker, floor, última venta, mejor oferta, Sequence e historial. | Prueba de todas las categorías, frescura, paginación, cobertura y consistencia. |
| Novedades | Noticias y anuncios oficiales del juego. | Parcial: comparte cargador de anuncios con Eventos. | Fecha, autor, enlace fuente y deduplicación; conservar la fuente original. |
| Entregas de NPC | Pedidos dinámicos, ingredientes y recompensas por tipo de moneda. | Manual/parcial: comparte calculadora de Entregas. | Catálogo diario real y reglas específicas por NPC/pedido. |
| Mascotas | Planifica alimentación, XP, energía, perks, búsquedas y rentabilidad de mascotas. | Tipos/razas oficiales, 67 alimentos/recetas, solicitudes por nivel y clase común/NFT, XP/energía/boosts, coste por ingredientes P2P, rendimiento de búsquedas, 15 santuarios y configuraciones import/export. | Falta validar la extracción de mascotas reales de todos los formatos de granja y contrastar efectos de XP/energía en vivo. |
| Misiones de Pumpkin Pete | Búsqueda de respuestas y recompensas de misiones/preguntas. | Manual: registro local de preguntas y respuestas. | Base consultable/versionada de respuestas verificadas, sin fingir integración oficial. |
| Nodos de recursos | Producción por nodo, herramientas, recetas, stock y rentabilidad. | Producción base 24 h y coste de herramienta por acción; descuenta herramientas presentes en el inventario y calcula faltantes, materiales de reposición a floor P2P y Coins de tienda separados. Casos fuente: Foreman Beaver elimina Axe, Logger reduce Axe a 0,5; Quarry elimina Pickaxe de Stone; Crimstone Spikes Hair elimina Gold Pickaxe en Crimstone. Ingresos desde última venta P2P neta de comisión; margen FLOWER antes de Coins. | Añadir importación automática de colocación/equipamiento para activar Foreman Beaver, Quarry y Crimstone Spikes; validar yield esperado de boosts por nodo, streak/charges de Crimstone, Sunstone y Oil. No convertir Coins sin tasa verificada. |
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