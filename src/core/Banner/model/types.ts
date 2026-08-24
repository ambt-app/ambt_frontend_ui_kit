/** Тон повторяет Figma Banner → Tone. */
export type BannerTone = 'info' | 'warning' | 'danger';

/** Всё, что нужно ядру для расчёта вида баннера, без типов конкретного фреймворка. */
export interface BannerViewInput {
  tone?: BannerTone;
  hasIcon?: boolean;
  hasTitle?: boolean;
  hasDescription?: boolean;
  hasAction?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface BannerView {
  rootClassName: string;
  iconClassName: string;
  copyClassName: string;
  titleClassName: string;
  descriptionClassName: string;
  actionClassName: string;
  showIcon: boolean;
  showTitle: boolean;
  showDescription: boolean;
  showAction: boolean;
  /** `danger` сообщает об уже случившемся отказе — его читают немедленно. */
  role: 'status' | 'alert';
}
