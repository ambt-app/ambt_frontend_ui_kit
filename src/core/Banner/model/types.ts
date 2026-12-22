/**
 * Тон повторяет макет Banner → Tone. `neutral` — справочная плашка без статуса
 * (срок хранения архива, прототип :328): читается вежливо, как `info`.
 * `warning` — плашка предупреждения на --s2 с рамкой --warn (предел колонок,
 * :1854). `danger` — плашка отказа в форме модалки на --s2 с рамкой --err
 * (:1746, :1780, :1798), читается сразу. Глиф «!» у обеих передаёт потребитель.
 * `notice` — плашка над страницей вики (K-26): кто правит, передача правки,
 * старая версия, пространство в архиве. Слева аватар 24 или иконка 18, справа
 * кнопки; узко кнопки уходят второй строкой. Рамка --warn — `attention`.
 * `unread` — плашка новых сообщений над лентой чата (ADR-105, решение 3; CH-10.4.2,
 * CH-10.4.3): «Новые сообщения с 09:12 · Перейти · Отметить прочитанным». Заливка акцентом 12%,
 * рамка --line, справа текстовые кнопки (`Button variant="link"`); узко кнопки уходят
 * второй строкой.
 */
export type BannerTone = 'info' | 'warning' | 'danger' | 'neutral' | 'notice' | 'unread';

/** Всё, что нужно ядру для расчёта вида баннера, без типов конкретного фреймворка. */
export interface BannerViewInput {
  tone?: BannerTone;
  /**
   * Только у `notice`: рамка --warn вместо --line — «К. Кузнецова не правит
   * с 14:20» (K-26, WK-17.4). Смысл несут слова, рамка его лишь подчёркивает.
   */
  attention?: boolean;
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
