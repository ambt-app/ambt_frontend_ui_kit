import type {
  MenuAnchor,
  MenuCloseReason,
  MenuItemTone,
  MenuPoint,
  MenuPresentation,
} from '../../../core';

export type { MenuAnchor, MenuCloseReason, MenuItemTone, MenuPoint, MenuPresentation };

/**
 * Атрибуты (`class`, `id`, `data-*`) ложатся на поверхность меню: панель или
 * лист. Закрытие — событие `close` с причиной.
 */
export interface MenuProps {
  /** Намерение потребителя. Без источника позиции меню не показывается. */
  open: boolean;
  /**
   * Откуда встать: элемент-якорь (`event.currentTarget` кнопки «⋯») или точка
   * курсора (`useContextMenuPoint`). У якоря меню клавиатурное, у точки
   * клавиатуры нет вовсе.
   */
  anchor: MenuAnchor | null;
  /**
   * Имя меню для скринридера, пока у него нет заголовка. С заголовком меню
   * называется им — и в панели, и в листе, — так что в подменю имя меняется
   * вместе с `title`. Кит без i18n, поэтому проп.
   */
  label: string;
  /** Заголовок в шапке (прототип :2349, :2381, :2353). Слот `#title` перекрывает проп. */
  title?: string;
  /**
   * Возврат из подменю (`@back`). Передан — в шапке стоит «‹» (у листа — пункт
   * «Назад»). Объявлен пропом, а не событием: роль рисует «‹» только тогда,
   * когда слушатель есть, а наличие слушателя события Vue компоненту не
   * сообщает. Имя совпадает с React-адаптером.
   */
  onBack?: () => void;
  /** Подпись возврата: `aria-label` у «‹», текст пункта у листа. */
  backLabel?: string;
  /** Пояснение под пунктами (прототип :812, :2362). Слот `#note` перекрывает проп. */
  note?: string;
  /** Панель, лист снизу или по ширине окна (по умолчанию). */
  presentation?: MenuPresentation;
  /** Подпись затемнения листа: оно — кнопка «закрыть». */
  closeLabel?: string;
}

export interface MenuItemProps {
  /** Тип нативной кнопки — как у `PopupItem`. */
  type?: 'button' | 'submit' | 'reset';
  /** Тон подписи. `muted` у пункта меню нет: в листе его не нарисовать. */
  tone?: MenuItemTone;
  disabled?: boolean;
  /** Точка категории колонки слева от подписи — только в панели. */
  dot?: boolean;
  /** Счётчик справа — только в панели. */
  counter?: number | string;
  /** Ключ доски моноширинным — только в панели. */
  keyLabel?: string;
  /**
   * Пункт открывает подменю: стрелка «›» справа, `aria-haspopup="menu"` и
   * `aria-expanded="false"`, и выбор такого пункта меню не закрывает.
   */
  submenu?: boolean;
}
