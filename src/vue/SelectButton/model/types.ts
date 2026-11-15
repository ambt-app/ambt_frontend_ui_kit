import type { SelectButtonSize } from '../../../core';

export type { SelectButtonSize };

/** Значение — слот по умолчанию, подпись — `prefix` или слот `#prefix`. */
export interface SelectButtonProps {
  /** Подпись в поле перед значением: «Сортировка:». Слот `#prefix` перекрывает проп. */
  prefix?: string;
  /** `small` — строка счёта от 768, `default` — ряд фильтров на 375 во всю ширину. */
  size?: SelectButtonSize;
  /** Значение не по умолчанию: рамка `--accT`, как у применённого фильтра. */
  active?: boolean;
  /** Меню этой кнопки открыто: рамка `--accT` и `aria-expanded="true"`. */
  expanded?: boolean;
}
