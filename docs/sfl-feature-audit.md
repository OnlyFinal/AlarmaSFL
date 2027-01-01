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
| Mapa | Dibuja la isla con cultivos, árboles, nodos, edificios y decoraciones en sus posiciones; muestra detalles y tiempos. | Parser x/y de cultivos, árboles, recursos, frutas, flower beds, beehives, greenhouse, buildings, collectibles de Farm/Home/Interior, Buds, Pet House placements y pets NFT con coordenadas. Incluye filtros por capa, búsqueda, celdas con múltiples objetos, estado/createdAt/readyAt. Las etiquetas de capas están declaradas explícitamente y nunca se inventan posiciones: objetos sin coordenadas se excluyen. | Validar rotación/offsets, categorías nuevas y cronómetros específicos en perfiles reales; mostrar efectos de boosts solo desde metadatos dinámicos confiables. |
| Animales y mascotas | Lee animales reales y mascotas; calcula capacidad, alimentación, producción y rentabilidad con mejoras activas. | Importa animales por type/id/experience y calcula capacidad oficial; separa `pets.common`/`pets.nfts` de los arrays de colocación `petHouse.pets`. Añade plan de alimentación del roster real para el siguiente nivel o bucle 15, comparando comidas normales/slops con raciones fraccionarias y escarabajos por unidades completas, usando floor P2P o referencia etiquetada. El módulo de referencia incluye 4 animales, 10 alimentos/medicina, 3 edificios × 3 niveles, 15 niveles de cariño y 75 boosts filtrables. | Completar boosts de producción/readyAt de animales, aplicar efectos activos con sus condiciones verificadas y validar roster/mascotas en perfiles reales. |
| Entregas | Carga pedidos diarios; valora ingredientes y compara recompensa en FLOWER, Coins o tickets. | Lee los pedidos `delivery.orders`/`activeOrders` incluidos en el perfil, separa listos/en preparación/entregados, valora ingredientes con última venta P2P neta de comisión y también objetos de recompensa; suma objetos cotizados con SFL para mostrar diferencia FLOWER conocida. Coins y tickets permanecen separados, y el evaluador manual sigue disponible cuando el perfil no expone pedidos. | Confirmar formatos alternativos del endpoint y la sincronización de pedidos diarios cuando el juego no incluya `delivery.orders`; no crear pedidos ficticios ni convertir monedas sin tasa válida. |
| Excavación | Usa pistas del tablero/cueva para deducir casillas seguras y tesoros; puede calcular probabilidades cuando no hay solución determinista. | Tablero persistente hasta 10×10; reglas ortogonales confirmadas (cangrejo ≥1 tesoro entre vecinos; arena =0); propagación determinista y conteo exacto de configuraciones válidas por componente con límite de búsqueda; muestra celdas seguras/tesoros obligados y probabilidades lógicas bajo peso uniforme. Las celdas sin pistas o componentes que superan el límite no reciben porcentaje. | Contrastar el supuesto probabilístico con la distribución real del juego o un total de tesoros conocido; añadir reglas específicas de cueva/Myco Bin solo después de validarlas. Los porcentajes actuales son estimaciones lógicas, no probabilidades oficiales de drop. |
| Capítulo | Controla tickets diarios/semanales, tareas, pedidos y artículos de Stella. | Calendario oficial de 16 capítulos con periodos, tickets, raffle tickets (cuando existen), artefactos y Marine Marvels; destaca capítulo vigente, días restantes, inicio de tareas si está publicado y saldo real de tickets/raffle tickets desde el inventario. Mantiene ranking Community API y tracker manual de tickets/objetivos de Stella. | Conectar fuentes estructuradas de tareas diarias/semanales, pedidos y tienda de Stella; no se inventan tareas, rewards o artículos cuando no hay endpoint/catálogo estable. |
| Producción | Calcula producción diaria de cultivos, árboles, invernadero, máquina, flores y nodos con skills, NFTs, wearables y buffs. | Catálogo versionado con 25 cultivos, 9 frutas y 3 productos de invernadero; tiempos de crecimiento, niveles y temporadas oficiales; cosechas completas/24 h, rendimiento base sin boosts, estimación de consumo de semillas de fruta con 3–5 cosechas (media 4), ingresos netos desde ventas P2P y coste de semilla por floor P2P. Se separan resultado de caja (solo faltantes a comprar, requiere inventario real) y margen económico (reposición de todas las semillas). La cola de Crop Machine se lee del perfil cuando viene incluida. | Completar efectos de skills/NFTs/wearables/buds/fertilizantes/clima por parcela, floración y cosecha; validar producción de Fruit Patch con duración aleatoria, invernadero con boosts y Crop Machine con combustible/colas completas. Si falta inventario o floor P2P, el resultado dependiente queda pendiente; no se usan precios NPC. |
| Aging Shed | Desglosa recetas y costes de cebos, fermentados, pickles, fertilizantes y especias; compara producir y comprar/vender. | Catálogo oficial de 38 peces; 171 recetas iniciables de Fermentation Rack y 108 históricas; 4 recetas iniciables de Spice Rack y 2 históricas. La calculadora del Aging Rack incluye XP Aged/Prime, costes de sal, tiempo y boosts. Las tres colas se muestran con estado/tiempo restante y la ETA asigna los nuevos lotes a los slots que se liberan primero, teniendo en cuenta trabajos existentes. Costes e ingresos usan P2P propio y cada cálculo se audita. | Completar la detección automática de coleccionables/ropa colocados en todos los formatos de perfil y contrastar la ETA con granjas reales; las recetas históricas siguen ocultas para nuevos trabajos. |
| Facciones | Muestra marks, rango, progreso a recompensas y tienda de Eldric. | Catálogo oficial de 85 artículos de Eldric (4 facciones, collectibles, wearables, keys y food), con precios/requisitos; tabla de premios semanales para puestos 1–100 en semana normal y bonus, calendario de 28 bonus weeks y semana actual detectada. Proyecta Marks y días al objetivo, calcula coste total y días para comprar artículo, mantiene Coins/SFL/Marks separados y conserva leaderboard Community API. | Importar automáticamente toda la facción y el ritmo medio personal desde historial; validar tienda y requisitos en perfiles reales. Las tasas de conversión siguen separadas; no se convierten Marks/Coins/SFL a FLOWER. |
| Inventario | Valora inventario a precio P2P y compara vender, conservar o fabricar; guarda cambios entre visitas. | Parcial reforzado: costes propios y valoraciones manuales por unidad separadas por Farm ID, cobertura bruta/neta/manual, búsqueda/filtros, cantidades de stacks/arrays y respaldo JSON portable que solo se importa en la misma granja. | Sincronización automática multi-dispositivo y mapear todos los formatos compuestos que pueda emitir la API oficial. |
| Finanzas | Registra historial P2P, FLOWER ganado/gastado, contrapartes y cartera. | Proxy propio a `marketplaceProfile`, perfil, contadores de operaciones, profit, FLOWER semanal, trades, contrapartes, anuncios/ofertas, libro manual, snapshots y export/import local. | Requiere validar respuesta en una granja elegible (VIP + Bumpkin 50+); traducir IDs de objetos con catálogo completo y sincronizar registro entre dispositivos. |
| Simulador | Activa/desactiva skills, NFTs, wearables, coleccionables y buffs para comparar FLOWER/día y retorno por temporada. | Comparador manual de escenario más panel de Skills activas: importa rangos desde bumpkin.skills, muestra effectKind, rankEffects/rankFields, descripción y debuff, filtrados por árbol. Los efectos especiales/contextuales se identifican, pero no se suman automáticamente; el ROI sigue usando multiplicadores que el usuario valida. | Modelar stacking, condiciones, duración, incompatibilidades y efectos de NFTs/wearables/coleccionables; convertir solo efectos con alcance verificado en multiplicadores aplicables al rendimiento por temporada. |
| Skills | Árbol y planificador de habilidades, puntos, tiers, rangos, efectos y builds. | Catálogo oficial de 168 skills y 13 árboles; puntos y Shards por rango, desbloqueos por árbol, búsqueda/filtros, cinco builds guardadas, importación de granja e import/export JSON. | Falta comparar todos los efectos especiales con resultados reales en juego y validar estados de ascensión. |

## Páginas del juego

| Página | Cómo funciona la herramienta de referencia | Situación del código AlarmaSFL | Trabajo necesario |
|---|---|---|---|
| Eventos | Lista eventos vigentes, fecha de cierre, tienda, minijuegos y estrategias/builds. | Consulta anuncios oficiales `discordAnnouncements`, ordena por publicación, muestra inicio/fin cuando el payload los expone y clasifica vigente/programado/finalizado solo con fechas explícitas; incluye enlace original si se recibe. Los anuncios sin fecha final quedan como “Fin no publicada”, nunca se presumen vigentes. | Añadir datos estructurados de tiendas, minijuegos, tareas y efectos cuando Community API publique esos campos o una fuente oficial verificable; el texto de Discord por sí solo no se convierte en mecánica calculable. |
| Animales | Tabla de niveles 0–15, XP, comida, producción y comparación de alimentación; pestañas de edificios, cariño y mejoras. | Progresión por nivel, XP acumulada, productos y bucle de nivel 15; comparativa de comidas y cuatro escarabajos (consumo entero); pestañas con 10 tarjetas de comida/medicina, 3 edificios con sus 3 niveles, 15 niveles de cariño y 75 boosts filtrables por efecto, animal y tipo. Los costes/ventas P2P existentes siguen separados de Coins y Gems. | Validar en juego los costes/XP de cada tramo; conectar los 75 efectos con los modificadores realmente activos del perfil y sus condiciones; ampliar cobertura de precios y comprobar ciclos de producción en granjas reales. |
| Subastas | Calendario, lotes, fechas y resultados. | Endpoint Community API con normalización de payload, orden cronológico, búsqueda, filtro de estado, campos condicionales de precio/cantidad/vendedor/ganador y enlaces fuente. Los lotes solo son “En curso” si hay inicio y fin confirmados; los que no tienen fin quedan “Fin no publicada”. | Verificar paginación/cursor y campos de resultado en payloads reales de distintas semanas; incorporar navegación por páginas si la API devuelve un cursor estable. |
| Edificios | Costes de construcción y mejora por nivel, materiales, Coins y tiempo. | Catálogo de 21 edificios con requisitos por nivel, niveles Bumpkin y rutas conocidas; calculadora que descuenta inventario, valora faltantes con floor P2P propio y mantiene Coins separados. Incluye recetas estacionales de Compost Bin/Turbo/Premium Composter y Pozo de Lava para Obsidian/Sunstone. | Validar requisitos y tiempos de mejora en juego; completar tiempos no publicados y comprobar en una granja real los niveles y rutas disponibles. La cotización de Coins no se convierte automáticamente a FLOWER. |
| Nivel Bumpkin | Proyecta niveles, experiencia, ascensiones y tiempo a objetivos. | Tabla oficial de XP 1–200, bandas de ascensión, XP al siguiente nivel y a objetivo, días estimados por XP/día e importación de XP desde granja. | Falta validar el campo de ascensión exacto del perfil y casos reales de varias ascensiones. |
| Cofres | Probabilidades y recompensas de cofres/cajas del capítulo y otras fuentes. | Catálogo oficial ponderado de 11 pools (Basic/Rare/Luxury Chest, Bud Box, Gift Giver, Pirate Chest, rachas del desierto, Maneki Neko, Festive Tree) y 19 RewardBoxes. Calcula probabilidades normalizadas, unidades esperadas, Coins/Gems/FLOWER/VIP separados y valor P2P neto para objetos con cotización; permite coste opcional de entrada y calcula neto conocido/ROI. Incluye filtro VIP completo verificado para Weekly Mega Box, regla dinámica Pet Egg, conversión de Fermented Fish a Surimi Rice Bowl y Fish Trap exclusiva del Luxury Chest vigente en Cave Dwellers. | Completar el filtro de Pet Egg con categorías reales del perfil y obtener cotizaciones para todos los premios; añadir costes de entrada específicos solo donde la mecánica consuma una llave/coste confirmado. No convertir monedas sin tasa explícita. |
| Conversor de monedas | Convierte FLOWER y Coins y compara opciones con tasas conocidas. | Integrado con una tasa única introducida/verificada por el usuario, persistencia local y conversión inversa coherente. | No hay tasa oficial de conversión sincronizada por AlarmaSFL; el usuario debe introducir la tasa verificada. |
| Coleccionables | Catálogo por categoría, temporada, boost, búsqueda, filtros de comerciabilidad y disponibilidad para retirar. | Lista P2P filtrable más vista de instancias de perfil en Farm, Home, Interior ground y level_one; muestra coordenadas, `readyAt`, `used`, estado listo/en preparación, cantidad en inventario y venta P2P neta conocida. Cooldowns oficiales de 25 temporales, con vencimiento `createdAt + cooldown + extendedMs`. | Integrar efectos numéricos de `COLLECTIBLE_BUFF_LABELS` con skills/capítulo/parejas y validar withdrawal status/disponibilidad de retiro; los boosts dinámicos no se deducen solo del nombre. |
| Cocina | Recetas por estación, tiempos, XP, raciones y coste con mejoras activas. | 89 recetas de datos oficiales: Fire Pit (21), Kitchen (29), Bakery (18), Deli (9) y Smoothie Shack (12); cálculo de coste de compra P2P y coste de oportunidad por receta. | Completar outputs/raciones, boosts, aceite y efectos de skills/NFTs; contrastar tiempos y XP en todos los edificios. |
| Crafteo | Recetas con ingredientes, cantidades, forma/posición y coste P2P de entradas. | Catálogo local de 48 objetos (26 dolls, 14 ingredientes y 8 camas), cantidades, formas de nueve casillas cuando la referencia las muestra, búsqueda/filtros y cálculo con precios P2P propios. Formas o ingredientes no publicados quedan pendientes; no se usan precios NPC. | Validar en juego las formas marcadas como conocidas, completar las recetas con forma/ingredientes no publicados y contrastar el catálogo con cambios de temporada. |
| Expansiones | Requisitos por isla, terreno, nivel, ruta y materiales. | Catálogo oficial de 82 filas estáticas (64 activas y 18 legacy/refund) para Basic, Petal Paradise, Desert y Volcano; caps oficiales 9/16/25/30. Fórmula dinámica de ascensión para terrenos 31–42 con costes por ascensión, nivel y tiempo. Planificador de ruta suma pasos, descuenta inventario conectado, valora faltantes con floor P2P y separa Coins/SFL/Gem. Incluye escenarios de descuentos oficiales documentados. Calculador separado de transición entre islas: 9 upgrades, requisitos de terrenos, Gold/Crimstone/Oil y fórmula de costes de ascensión (Crimstone/Oil/Obsidian/Coins ×1,4 por nivel). | Conectar automáticamente todos los estados de skills/equipo/monumentos y validar límites/recursos en perfiles reales; el catálogo se mantiene versionado y las monedas no P2P quedan separadas, sin conversiones supuestas. |
| Pesca | Cebos/chum, especies, probabilidades, costes y valor esperado. | Parcial reforzado: guía de ChuckFresco, 4 cebos garantizados, recetas estacionales de Fish Flake/Fish Stick/Fish Oil/Crab Stick con tiempos, 16 crustáceos/2 trampas, cantidades de chum y probabilidades de piezas Marine Marvel por capítulo; coste de compra con floor P2P y oportunidad con última venta neta de comisión. | Modelar boosts/colas del Fish Market y potenciadores de trampas desde colocación/perfil; no se asumen efectos no expuestos por el perfil. |
| Flores | Semillas, temporadas, tipos de flor, cruces y combinaciones de padres. | Codex de 53 flores y 7 semillas más planificador oficial con crossbreeds exactos, temporada, niveles y tiempos. Resuelve la flor por el historial de descubrimientos de la granja y marca el resultado dirty/no identificado si falta. Calcula crecimiento con Flower Crown, Flower Fox, Blooming Boost, Flower Power y Flowery Abode; simula Blossom Hourglass/Moth Shrine como cobertura temporal completa y Legendary Shrine como +1 garantizado. Costes de cruce y venta usan P2P propio; semillas de tienda en Coins excluidas. | Importar automáticamente wearables/collectibles activos y ventanas temporales reales; añadir probabilidades critical-hit solo cuando estén verificadas. No se modela como genética aleatoria de padres porque la mecánica oficial es un cruce determinista por recurso + descubrimientos. |
| Mercado | Cotizaciones y evolución histórica del mercado P2P. | Parcial: Worker, floor, última venta, mejor oferta, Sequence e historial. | Prueba de todas las categorías, frescura, paginación, cobertura y consistencia. |
| Novedades | Noticias y anuncios oficiales del juego. | Comparte `discordAnnouncements` con Eventos; orden cronológico, fecha legible, URL original cuando se expone y estado temporal solo si hay fecha fin. | Validar campos y paginación del payload real, deduplicar IDs y distinguir noticias generales de anuncios de evento cuando la API entregue el tipo. |
| Entregas de NPC | Pedidos dinámicos, ingredientes y recompensas por tipo de moneda. | Comparte la lectura de pedidos del perfil y el cálculo P2P de ingredientes/recompensas cuando se reciben en `delivery.orders`; el formulario manual se usa como respaldo para pedidos no expuestos. | Añadir fuente diaria estructurada y reglas por NPC cuando Community API o el perfil publiquen el catálogo; mantener sin convertir Coins/tickets. |
| Mascotas | Planifica alimentación, XP, energía, perks, búsquedas y rentabilidad de mascotas. | Tipos/razas oficiales, 67 alimentos/recetas, solicitudes por nivel y clase común/NFT, XP/energía/boosts, coste por ingredientes P2P, rendimiento de búsquedas, 15 santuarios y configuraciones import/export. El planificador usa el mismo roster de `pets.common`/`pets.nfts` que Animales, asocia mascotas comunes por `commonNames` y NFTs por `traits.type`, recupera colocaciones de `petHouse.pets` sin inventar XP y permite cargar la mascota real con «Usar mascota». Muestra si está colocada y conserva el XP/Nivel/Energía recibidos. | Validar los últimos campos de perfiles reales y efectos de XP/energía; automatizar boosts solo cuando colocación, equipamiento y ventanas estén verificadas. |
| Misiones de Pumpkin Pete | Búsqueda de respuestas y recompensas de misiones/preguntas. | Archivo local buscable de preguntas/respuestas, exportable/importable; enlaza la base pública de 45 misiones y el bot oficial. | Incluir base local versionada de las 45 respuestas y automatizar su actualización sin acceder a Telegram privado. |
| Nodos de recursos | Producción por nodo, herramientas, recetas, stock y rentabilidad. | Producción base 24 h y coste de herramienta por acción; descuenta herramientas presentes en el inventario y calcula faltantes, materiales de reposición a floor P2P y Coins de tienda separados. Casos fuente: Foreman Beaver elimina Axe, Logger reduce Axe a 0,5; Quarry elimina Pickaxe de Stone; Crimstone Spikes Hair elimina Gold Pickaxe en Crimstone. Ingresos desde última venta P2P neta de comisión; margen FLOWER antes de Coins. | Añadir importación automática de colocación/equipamiento para activar Foreman Beaver, Quarry y Crimstone Spikes; validar yield esperado de boosts por nodo, streak/charges de Crimstone, Sunstone y Oil. No convertir Coins sin tasa verificada. |
| Tiendas | Artículos, precios, stock y reposición. | Catálogo oficial de 44 semillas, 11 herramientas Workbench y 2 herramientas de tesoro con precios Coins, requisitos, ingredientes y stock base; lee el stock vivo de la granja y calcula coste de compra, faltantes de materiales a floor P2P, coste de oportunidad y máximo comprable. Muestra recargas oficiales de Betty (15 Gems), Blacksmith (10) y Jafar (5), además del restock general como 1 × BB_TO_GEM_RATIO. Conserva reposición diaria solo para cinco herramientas de minado confirmadas. | Importar automáticamente todos los modificadores de stock de edificios/skills en cualquier formato de perfil; añadir tiendas estacionales/eventos cuando exista una fuente actual verificable. |
| Estadísticas | Conteos del catálogo por clase/colección/objeto. | Resumen de cobertura P2P (floor de compra, última venta y ambas), cobertura por categoría, estado de la cotización y valoración bruta/neta del inventario conectado; incluye conteos de catálogos oficiales cargados. La valoración neta queda pendiente si falta comisión/precio. | Completar oferta circulante y conteos de IDs por estado de comerciabilidad cuando el endpoint proporcione ese dato; el total cargado no se confunde con el total existente en el juego. |
| Vídeos | Guías y tutoriales vinculados a funcionalidades concretas. | Biblioteca local buscable de enlaces guardados por el usuario y enlace al directorio público de tutoriales PrimerasCripto. | Curar entradas con título, idioma, autor y fecha de publicación comprobables. |

## Herramientas propias de AlarmaSFL

| Herramienta | Estado | Alcance actual |
|---|---|---|
| Alarmas | Parcial | Guarda límites locales P2P/Sequence, notifica en primer plano y reconsulta al actualizar/volver a la pestaña. No equivale a vigilancia continua con la web cerrada. |
| Calculadoras | Parcialmente integrado | Compra/venta, punto de equilibrio y beneficio de receta; la calculadora de Mercado resuelve comisión por objeto/perfil en vez de fijar 12,5%. El neto queda pendiente si falta comisión o dato esencial. |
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

## Pruebas de extremo a extremo — punto 5

**Estado: completado en CI el 1 de enero de 2027.**  
**Rama:** `feature/primerascripto-parity`  
**Commit validado:** `73f7f1acfc893145b24acbf9b167bcb26faae6bc`  
**Ejecución:** [GitHub Actions #171](https://github.com/OnlyFinal/AlarmaSFL/actions/runs/53202676434) — resultado `success`.

### Cobertura automatizada

Se añadió `web/tests/browser-smoke.cjs`, ejecutado con Chromium/Playwright desde el workflow `.github/workflows/parity-tests.yml`.

- Las **39 rutas** declaradas en la navegación se abren mediante clic real. Todas renderizan contenido y ninguna termina en la tarjeta de error de interfaz.
- Guía: edita y guarda el nivel y el objetivo; se comprueba la persistencia en el almacenamiento local.
- Excavación: en un tablero 3×3, una pista de arena en el centro obliga a que sus cuatro vecinas ortogonales estén vacías; el test comprueba las cuatro y después verifica que «Limpiar tablero» borre las marcas.
- Animales: cambia a la pestaña de comidas, vuelve al catálogo y filtra por Vaca; se comprueba que solo queda visible ese animal.
- Calculadora: inversión 10 FLOWER, compra 2, venta 2,5 y comisión 10%. El resultado conocido es 5 unidades, 11,25 FLOWER netos y 1,25 FLOWER de beneficio.
- Auditoría: se comprueba que la acción de compra/reventa quede registrada.
- Errores de ejecución: se comprueba que no se produzcan excepciones JavaScript sin controlar.

### Corrección detectada por E2E

El recorrido de navegación descubrió que `bindPets()` recorría los controles de comida y boosts mediante `$` (`querySelector`) como si fuera una colección. Se corrigieron ambos bucles a `$$` (`querySelectorAll`). La página de Mascotas y el recorrido completo pasaron después de la corrección.

El runner de CI se fijó en Ubuntu 24.04 porque la versión de Playwright utilizada no admitía la imagen Ubuntu 26.04 que resolvía `ubuntu-latest` en ese momento.

### Alcance y límites

En el navegador de CI se simulan las respuestas de APIs externas para mantener la prueba determinista. Por eso esta ejecución valida navegación, renderizado e interacciones locales, pero **no sustituye** una prueba con una granja real ni certifica que Community API, el Worker, cotizaciones actuales, datos VIP, permisos o perfiles específicos respondan correctamente. Tampoco equivale a una prueba manual en Android o en todos los tamaños de pantalla.

## Rediseño visual y validación responsive — punto 6

**Estado: completado el 1 de enero de 2027.**  
**Rama:** `feature/primerascripto-parity`  
**Commit validado:** `ac4b47439cba466d49e247347acb3633efa29004`  
**Ejecución:** [GitHub Actions #185](https://github.com/OnlyFinal/AlarmaSFL/actions/runs/53203849155) — resultado `success`.

### Cambios de interfaz

- En escritorio ancho, el sidebar permanece visible y el área de trabajo conserva el diseño de dos columnas.
- En pantallas de hasta 860 px, la navegación pasa a un menú compacto plegable. La búsqueda aparece dentro del menú y el panel se cierra al seleccionar una sección, al pulsar Escape o al volver a escritorio.
- En móvil, los grupos de navegación se muestran en una columna; en tablet se distribuyen en dos columnas.
- Se reajustaron encabezados, espacios, tarjetas, métricas, botones y controles para anchos pequeños.
- Las tablas conservan su anchura de lectura, pero el desplazamiento horizontal queda dentro de cada contenedor, no en toda la página.
- Los botones del contenido móvil tienen una altura mínima de 40 px.
- Se corrigió la cuadrícula de la sección Animales para que las tablas y tarjetas anidadas no impongan un ancho mínimo mayor que el viewport.
- Se actualizó la versión de estilos/scripts y se incrementó el caché offline al shell v55 para que el service worker no mantenga la interfaz anterior.

### Validación de navegador

La suite Playwright/Chromium ejecuta el shell real con respuestas JSON simuladas para las APIs externas y comprueba:

| Entorno | Viewport | Cobertura |
|---|---:|---|
| Escritorio | 1440 × 1000 | Las 39 rutas de navegación, renderizado y ausencia de desbordamiento horizontal |
| Tablet | 768 × 1024 | Menú compacto, apertura/cierre, selección de sección y ausencia de desbordamiento |
| Móvil | 390 × 844 | Menú plegable, selección de secciones representativas, ausencia de desbordamiento en producción, mercado, excavación, animales, skills, inventario y calculadoras; altura táctil mínima de botones |

La prueba detectó dos problemas durante el trabajo: el módulo Animales podía ensanchar el documento en móvil y algunos botones quedaban por debajo de 40 px. Ambos se corrigieron y la ejecución final #185 terminó correctamente.

### Alcance y límites

Los tamaños se validan con Chromium en un navegador automatizado, no con una colección de teléfonos físicos. Las respuestas de APIs externas se simulan para que la prueba sea determinista; no valida una granja real, las cotizaciones en vivo ni el comportamiento de la APK Android. El cierre de este punto certifica la interfaz web y su comportamiento responsive dentro de los viewports declarados, no una certificación de todos los dispositivos posibles.

## Inventario reforzado — punto 7

**Estado: completado en CI el 1 de enero de 2027.**  
**Rama:** `feature/primerascripto-parity`  
**Commit validado:** `14ac25add69297c5e172b7147831fe6484043b5f`  
**Ejecución:** [GitHub Actions #195](https://github.com/OnlyFinal/AlarmaSFL/actions/runs/53215438395) — resultado `success`.

### Cambios implementados

- El coste propio por unidad ahora es editable en cada fila, acepta valores numéricos iguales o mayores que cero, se guarda en el almacenamiento local y se puede borrar dejando el campo vacío.
- La modificación de costes propios se registra en Auditoría y no se presenta como precio NPC ni como cotización P2P.
- Se añadieron búsqueda por nombre y filtro por categoría.
- El resumen muestra cantidad de objetos, valor bruto conocido y cobertura de cotizaciones, valor neto conocido y cobertura de comisiones, además de capturas guardadas para la granja conectada.
- Los objetos sin cotización o sin comisión calculable permanecen visibles como pendientes y no se incorporan a los totales confirmados.
- Las capturas guardan fecha, cantidades y Farm ID. El historial mantiene hasta 50 registros y la comparación ignora capturas de otras granjas o capturas antiguas sin identificador.

### Validación automatizada

La suite Playwright/Chromium prueba un perfil simulado con Wood y Sunflower Seeds:

- Introduce un coste propio de 0,025 FLOWER/unidad para Wood y verifica que persiste tras recargar.
- Filtra por el nombre del objeto y comprueba que solo queda visible la fila correspondiente.
- Guarda una captura con 5 Wood, cambia la cantidad actual a 9 y compara el inventario.
- Inserta una captura ajena con 999 Wood de otro Farm ID y comprueba que no se mezcla; el cambio esperado para la granja activa es **+4 Wood**.

CI #195 también volvió a ejecutar los controles de sintaxis, regresión del backend, contratos/cálculos, instalación de Chromium, servidor local y pruebas E2E; todos finalizaron correctamente.

### Alcance y límites

La validación usa un perfil y respuestas de API simulados: no sustituye una prueba con una granja real ni verifica precios actuales en vivo. Los costes propios y capturas todavía se guardan en el navegador y no se sincronizan entre dispositivos. Por eso Inventario continúa clasificado como **Parcial** hasta completar formatos de cantidades compuestas, objetos no comerciables y coste de oportunidad automatizado.


## Cierre funcional adicional — punto 8

**Cambios preparados en `feature/primerascripto-parity`:**
- Inventario: valoración manual por unidad separada de cotizaciones, lectura de cantidades simples/arrays y respaldo JSON portable. El archivo contiene costes, valoraciones y capturas; las capturas solo se restauran para el mismo Farm ID.
- Conversor: tasa manual única para ambos sentidos; eliminada la tasa de ejemplo precargada y persistencia local de tasa/fecha.
- Mercado: la calculadora dejó de fijar 12,5% y consulta `currentFee()`, que resuelve comisión según objeto y perfil conectado.
- Pesca: catálogo local de 16 crustáceos, dos trampas, niveles, coste Coins, tiempos y opciones de chum; los materiales se valoran con floor P2P y las cotizaciones ausentes quedan pendientes. Se muestran también las cuatro familias de cebos garantizados del código oficial.
- Pumpkin Pete: archivo local buscable y exportable/importable para preguntas reales; enlace a la base pública de 45 misiones y al bot oficial, sin acceder a Telegram privado.
- Vídeos: biblioteca local buscable y enlace al directorio público PrimerasCripto.

**Límites no simulados:** no se inventa tasa oficial FLOWER/Coins; no se simula push con web cerrada; Pumpkin Pete no se conecta a mensajes privados; boosts/colas del Fish Market y modificadores de trampas solo se aplican cuando el perfil los expone; valoraciones manuales no se cuentan como ventas P2P; la copia entre dispositivos se realiza por archivo JSON, no por sincronización automática.

## Orden recomendado de implementación

1. Congelar contratos de API, catálogo, precios y forma del perfil; probar el arranque en navegador real.
2. Completar módulos con datos disponibles: mercado, inventario, animales, producción y nodos.
3. Incorporar datasets oficiales versionados: recetas, skills, edificios, expansiones, cocina, flores, pesca, mascotas y cofres.
4. Conectar módulos de Community API: mapa, entregas, capítulo, facciones, subastas, eventos y estadísticas.
5. **Completado:** pruebas E2E por las 39 rutas y acciones representativas; resultados y límites documentados en la sección anterior.
6. **Completado:** rediseño responsive y pruebas E2E en escritorio, tablet y móvil; resultados y límites documentados en la sección anterior.
7. **Completado:** inventario con costes propios, valoración manual, búsqueda/filtro, cobertura transparente y respaldo JSON limitado por Farm ID.
8. **Completado en código:** refuerzos del conversor, calculadora de Mercado, pesca/crustáceos, archivo local de Pumpkin Pete y vídeos; límites externos documentados arriba.

**Regla de calidad:** una función solo pasa a “integrada” cuando sus datos, fórmulas, errores, casos incompletos y comportamiento con el juego actual han sido comprobados.