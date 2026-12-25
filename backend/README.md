# API propia de AlarmaSFL (Cloudflare Workers + D1)

Backend de Plaza (P2P) alimentado por **Sunflower Land Community API → Marketplace Activity + Tradeable**.

## Fuente y seguridad
- Endpoints oficiales: `https://api.sunflower-land.com/community/data?type=marketplaceActivity`, `type=marketplaceProfile` y los conjuntos de datos permitidos documentados en Sunflower Land Community API.
- Autenticación de servidor mediante la cabecera `x-api-key`.
- La clave se guarda en Cloudflare como secreto `SFL_COMMUNITY_API_KEY`; nunca se incluye en el APK, GitHub Pages ni se devuelve en las respuestas. La Community API exige una cuenta con VIP y Bumpkin nivel 50 o superior; verifica los requisitos actuales en la documentación oficial antes de depender de un conjunto de datos.
- El catálogo se captura cada 5 minutos. El escaneo de ventas individuales se ejecuta cada minuto y consulta hasta 3 objetos por ejecución, separando las solicitudes al menos 8 segundos para respetar el límite de Community API.
- El estado de autenticación y el último error se exponen sin revelar la clave en `/v1/health`.

## Datos e historial
- El informe completo más reciente se guarda como una única fila para evitar miles de escrituras por captura.
- Incluye precio mínimo anunciado (`floor`), mejor oferta de compra (`bestOffer`), mínimo/máximo de ventas, volumen, operaciones, cantidad, anuncios, ofertas y precio USD de FLOWER.
- Para el precio de referencia consulta `type=tradeable` en las cuatro colecciones admitidas (`collectibles`, `wearables`, `buds` y `pets`). Usa la venta completada más reciente y calcula el precio unitario como `sfl / quantity`. Si un objeto no tiene ventas válidas, su precio queda en `null`.
- El escaneo rota por el catálogo y conserva el último precio verificado en D1, sin exigir cientos de solicitudes en una sola ejecución.
- Los nombres de items se traducen desde los identificadores del catálogo oficial de Sunflower Land. Los IDs desconocidos se conservan como clave del mercado.
- El catálogo actual se actualiza cada 5 minutos.
- El historial detallado por item se guarda cada 15 minutos y se conserva durante 365 días.
- Los registros históricos de `price_history` anteriores a la migración no se borran; `/v1/prices/history` combina el historial antiguo y el nuevo.
- Los precios se denominan en FLOWER. El `volume` y los contadores informados por Marketplace Activity son los totales que entrega el informe acumulado; no deben interpretarse automáticamente como actividad de los últimos cinco o quince minutos.

## Endpoints públicos de solo lectura
- `GET /v1/health`
- `GET /v1/prices/current` — mapa compatible con la app Android; usa la última venta completada por unidad en FLOWER como precio de referencia.
- `GET /v1/prices/history?crop=Pepper&range=24h` — conserva compatibilidad con el cliente Android.
- `GET /v1/marketplace/current` — informe completo, incluyendo estadísticas y datos del libro de órdenes.
- `GET /v1/marketplace/history?item=Pepper&metric=floor&range=24h` — historial por métrica.
- `GET /v1/community-data?type=marketplaceProfile&farmId=123` — perfil de mercado de una granja, con historial de trades, anuncios, ofertas y contrapartes, si lo devuelve la Community API. Métricas: `floor`, `bestOffer`, `latest`, `low`, `high`, `volume`, `trades`, `quantity`, `listingCount`, `offerCount`, `referencePrice`.

Rangos disponibles: `1h`, `6h`, `24h`, `7d`, `30d`, `1y`.

## Despliegue o actualización

1. En Cloudflare, conserva el secreto `SFL_COMMUNITY_API_KEY` en Workers & Pages → `alarmasfl-api` → Settings → Variables and Secrets.
2. Aplica la migración nueva a la base D1 `alarmasfl-history`:
   `npx wrangler d1 execute alarmasfl-history --remote --file=./migrations/0002_marketplace.sql`
   También puede ejecutarse el contenido de ese archivo desde la consola SQL de D1.
3. Despliega el Worker desde la carpeta `backend`:
   `npx wrangler deploy`
4. Comprueba `https://alarmasfl.finalshadovv.workers.dev/v1/health`. Debe indicar `community_api_key_configured: true` y, tras una captura correcta, `last_error: null`.
5. Comprueba `/v1/marketplace/current` y `/v1/prices/current`.

La configuración del cron continúa en `wrangler.toml` con una ejecución cada minuto. El catálogo se renueva cada cinco minutos y el escaneo incremental consulta hasta tres objetos por minuto. La app Android usa el Worker para Plaza; Sequence conserva su fuente actual.
