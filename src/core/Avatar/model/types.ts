/** Диаметр из прототипа: 20 (×24), 24 (×19), 30. Кегль инициалов — 8 / 9 / 10. */
export type AvatarSize = 20 | 24 | 30;

/**
 * `primary` — чернильная плашка со светлым текстом: так набраны 42 аватара из
 * 44 в прототипе, это состояние «человек назначен».
 * `secondary` — та же геометрия приглушёнными красками: состояние «не назначен».
 * `on-color` — инициалы цветом чернил акцента: для бренд-подложек.
 */
export type AvatarTone = 'primary' | 'secondary' | 'on-color';

/** Всё, что нужно ядру для расчёта вида аватара, без типов конкретного фреймворка. */
export interface AvatarViewInput {
  size?: AvatarSize;
  tone?: AvatarTone;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface AvatarView {
  className: string;
}
