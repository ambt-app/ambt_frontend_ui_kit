export const LICENSE_EVENT = 'ambt:license:v1';

declare global {
  interface WindowEventMap {
    /**
     * Запрос с сессионной cookie получил `402`.
     *
     * Как и `ambt:unauthorized:v1`, это **подозрение, а не приговор**: `402`
     * приходит и когда лицензия истекла (`license_expired`), и когда кончились
     * места (`license_seats_exceeded`), и когда продукт в лицензию не входит
     * (`product_not_enabled`). Вердикт выносит host, перезапросив
     * `GET /api/license` (ADR-040, решение 5); отправитель код не разбирает.
     *
     * Событие без снапшота: состояние лицензии через канал событий не
     * передаётся (ADR-006, решение 3; ADR-011).
     */
    'ambt:license:v1': CustomEvent<null>;
  }
}
