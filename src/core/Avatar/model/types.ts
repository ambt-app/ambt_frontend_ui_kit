/** Диаметр повторяет Figma Design System (Верстак) → Size (20 / 24 / 30 px). */
export type AvatarSize = 20 | 24 | 30;

/** `on-color` — инициалы цветом чернил акцента: для бренд-подложек. */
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
