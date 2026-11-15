/**
 * Вид прогресса чек-листа (K-56): `badge` — значок «3/5» на карточке доски и у
 * названия в «Задачах»; `bar` — строка «3 из 5» с полосой у подписи «Описание»
 * в шторке.
 */
export type ChecklistProgressVariant = 'badge' | 'bar';

export interface ChecklistProgressViewInput {
  done: number;
  total: number;
  variant?: ChecklistProgressVariant;
  className?: string;
}

export interface ChecklistProgressView {
  /** Пунктов нет — компонент ничего не рисует и места не держит. */
  visible: boolean;
  /** Все отмечены — тон «готово». */
  complete: boolean;
  done: number;
  total: number;
  /** Доля отмеченных 0…100 — ширина заливки полосы. */
  percent: number;
  className: string;
}
