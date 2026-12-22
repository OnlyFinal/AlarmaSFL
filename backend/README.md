# API propia de AlarmaSFL (Cloudflare Workers + D1)

Backend de Plaza (P2P) alimentado por **Sunflower Land Community API → Marketplace Activity**.

## Fuente y seguridad
- Endpoint oficial: `https://api.sunflower-land.com/community/data?type=marketplaceActivity`.
- Autenticación de servidor mediante la cabecera `x-api-key`.
- La clave se guarda en Cloudflare como secreto `SFL_COMMUNITY_API_KEY`; nunca se incluye en el APK ni se devuelve en las respuestas.
- El Worker captura el informe cada 5 minutos. Respeta el límite de Community API (una consulta cada cinco segundos aproximadamente).
- El estado de autenticación y el último error se exponen sin revelar la clave en `/v1/health`.

## Datos e historial
- El informe completo más reciente se guarda como una única fila para evitar miles de escrituras por captura.
- Incluye precio mínimo anunciado (`floor`), mejor oferta de compra (`bestOffer`), última venta (`latest`), mínimo/máximo de ventas, volumen, operaciones, cantidad, anuncios, ofertas y precio USD de FLOWER.
- Los nombres de items se traducen desde los identificadores del catálogo oficial de Sunflower Land. Los IDs desconocidos se conservan como clave del mercado.
- El catálogo actual se actualiza cada 5 minutos.
- El historial detallado por item se guarda cada 15 minutos y se conserva durante 365 días.
- Los registros históricos de `price_history` anteriores a la migración no se borran; `/v1/prices/history` combina el historial antiguo y el nuevo.
- Los precios se denominan en FLOWER. El `volume` y los contadores informados por Marketplace Activity son los totales que entrega el informe acumulado; no deben interpretarse automáticamente como actividad de los últimos cinco o quince minutos.

## Endpoints públicos de solo lectura
- `GET /v1/health`
- `GET /v1/prices/current` — mapa compatible con la app Android; usa `floor → bestOffer → latest` como precio de referencia.
- `GET /v1/prices/history?crop=Pepper&range=24h` — conserva compatibilidad con el cliente Android.
- `GET /v1/marketplace/current` — informe completo, incluyendo estadísticas y datos del libro de órdenes.
- `GET /v1/marketplace/history?item=Pepper&metric=floor&range=24h` — historial por métrica. Métricas: `floor`, `bestOffer`, `latest`, `low`, `high`, `volume`, `trades`, `quantity`, `listingCount`, `offerCount`, `referencePrice`.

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

La configuración del cron continúa en `wrangler.toml` con una ejecución cada cinco minutos. La app Android usa el Worker para Plaza; Sequence conserva su fuente actual.
