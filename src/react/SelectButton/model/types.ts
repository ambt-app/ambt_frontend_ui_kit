import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import type { SelectButtonSize } from '../../../core';

export type { SelectButtonSize };

/**
 * `aria-haspopup` и `aria-expanded` компонент ставит сам: кнопка открывает
 * меню, открытость приходит в `expanded`. Переданные напрямую, они молча
 * перетирались бы — поэтому их нет в типе, как у `FieldButton`.
 */
export interface SelectButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children' | 'prefix' | 'type' | 'aria-haspopup' | 'aria-expanded'
  > {
  /** Подпись в поле перед значением: «Сортировка:». */
  prefix?: ReactNode;
  /** Значение: «Название, А → Я». */
  children: ReactNode;
  /** `small` — строка счёта от 768, `default` — ряд фильтров на 375 во всю ширину. */
  size?: SelectButtonSize;
  /** Значение не по умолчанию: рамка `--accT`, как у применённого фильтра. */
  active?: boolean;
  /** Меню этой кнопки открыто: рамка `--accT` и `aria-expanded="true"`. */
  expanded?: boolean;
  /** Кнопка — якорь меню: по ней `Menu` считает геометрию и возвращает фокус. */
  ref?: Ref<HTMLButtonElement>;
}
