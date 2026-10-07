/** Отрезок полосы K-12: готово, в работе, к выполнению — в этом порядке слева направо. */
export type ProgressSegmentKind = 'done' | 'inProgress' | 'todo';

/** Счёт задач по трём отрезкам. Доли считает ядро — потребитель отдаёт числа как есть. */
export interface ProgressCounts {
  done: number;
  inProgress: number;
  todo: number;
}

/** Всё, что нужно ядру для расчёта вида полосы, без типов конкретного фреймворка. */
export interface ProgressViewInput extends ProgressCounts {
  className?: string;
}

/** Отрезок с ненулевым счётом. Пустых в модели нет: зазор у пустого остался бы дырой. */
export interface ProgressSegmentView {
  kind: ProgressSegmentKind;
  className: string;
  /** Доля ширины — сам счёт: `flex-grow` делит длину полосы за вычетом зазоров. */
  grow: number;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ProgressView {
  className: string;
  /** Полоса — одна картинка: имя ей даёт `aria-label` потребителя, отрезки молчат. */
  role: 'img';
  segments: ProgressSegmentView[];
  /** `false` при нуле задач: полосы нет вовсе, а не пустая серая дорожка. */
  visible: boolean;
}
