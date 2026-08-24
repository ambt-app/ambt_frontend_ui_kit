/** Диаметр повторяет Figma Avatar / Initials → Size (36 / 40 px). */
export type AvatarSize = 36 | 40;

/** `on-color` — белые инициалы: для бренд-подложек и тёмных карточек. */
export type AvatarTone = 'secondary' | 'on-color';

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
