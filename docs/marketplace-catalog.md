# Alarma SFL — clasificación del catálogo de mercado

La clasificación se basa en la sección/filtro de Sunflower Land Marketplace que muestra las capturas aportadas por el usuario. No se deduce por el nombre, aspecto o tipo aparente del objeto.

| Sección visible en las capturas | Filtro del Marketplace | Categoría en Alarma SFL |
|---|---|---|
| Resources | `resources` | Recursos |
| Power ups | `collectibles, wearables, utility` | NFTs |
| Cualquier colección que no corresponda a esos filtros | Otra colección | Otros / pendiente de clasificación |

Reglas:
- Todo objeto que aparece mientras está seleccionado Resources se conserva como Recurso, incluso cuando su nombre sugiera flor, pez, animal, decoración, herramienta o cualquier otro tipo.
- Todo objeto que aparece dentro de Power ups se conserva como NFT. No se crea una categoría de mascotas a partir de sus nombres.
- No se excluye ningún objeto visible en las capturas por heurísticas de nombre.
- Los objetos que no pertenecen a los dos filtros anteriores no se fuerzan dentro de Recursos o NFTs; se muestran en Otros hasta que se identifique su sección real.
- Los datos y claves únicas de cada objeto se conservan para precios e historiales.
