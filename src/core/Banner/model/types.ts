/**
 * Тон повторяет макет Banner → Tone. `neutral` — справочная плашка без статуса
 * (срок хранения архива, прототип :328): читается вежливо, как `info`.
 * `warning` — плашка предупреждения на --s2 с рамкой --warn (предел колонок,
 * :1854). `danger` — плашка отказа в форме модалки на --s2 с рамкой --err
 * (:1746, :1780, :1798), читается сразу. Глиф «!» у обеих передаёт потребитель.
 */
export type BannerTone = 'info' | 'warning' | 'danger' | 'neutral';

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
