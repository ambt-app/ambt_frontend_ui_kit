export const GRANTS_CHANGED_EVENT = 'ambt:grants:v1';

declare global {
  interface WindowEventMap {
    /**
     * Гранты на продукты изменились.
     *
     * Событие без снапшота: слушатель перезапрашивает своё состояние сам, а не
     * читает его из `detail`. Состояние через канал событий не передаётся
     * (ADR-006, решение 3; ADR-011).
     */
    'ambt:grants:v1': CustomEvent<null>;
  }
}
