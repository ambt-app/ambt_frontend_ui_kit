import type { HTMLAttributes, RefObject } from 'react';
import type { PopoverCloseReason } from '../../../core';

export type { PopoverCloseReason };

/**
 * Атрибуты ложатся на панель (`role="dialog"`): `id`, `data-*`, `className`,
 * `aria-describedby` нужны именно там.
 *
 * Роль, подпись, `tabIndex` и стиль панели компонент ставит сам: координаты
 * приходят из плана, а фокус по умолчанию уходит на саму панель. Раскладка
 * `{...rest}` идёт до них, поэтому одноимённые пропы молча терялись бы — вместо
 * этого их нет в типе вовсе. Так же устроен `DrawerProps`.
 */
export interface PopoverProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label' | 'tabIndex' | 'style'> {
  /** Намерение потребителя. Без якоря поповер не показывается: встать не от чего. */
  open: boolean;
  /**
   * Элемент, у которого встаёт панель; на него же возвращается фокус при
   * закрытии. Узел, а не ref: потребитель обычно берёт его из события щелчка
   * (`event.currentTarget`), как прототип (:2626).
   */
  anchor: HTMLElement | null;
  /** Ширина панели в px: 280 у списка, 300 у календаря (прототип :2627). */
  width: number;
  /** Подпись панели для скринридера (`aria-label`). Кит без i18n, поэтому проп. */
  label: string;
  /**
   * Просьба закрыть: щелчок мимо панели (`outside`) или Esc (`escape`).
   * Закрывает потребитель, переводя `open` в `false`.
   */
  onClose: (reason: PopoverCloseReason) => void;
  /**
   * Куда поставить фокус при открытии. Без него фокус уходит на саму панель
   * (`tabindex="-1"`), как у шторки: у первого органа управления при
   * программном фокусе загоралось бы кольцо. Список передаёт сюда строку
   * поиска (прототип :2066, `_focusRef`).
   */
  initialFocus?: RefObject<HTMLElement | null>;
}
