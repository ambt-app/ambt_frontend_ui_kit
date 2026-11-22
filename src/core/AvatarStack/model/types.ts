/**
 * Сторона плашек стопки — только малое семейство `Avatar`: стопка стоит в
 * строке (шапка шторки, K-13), крупная плашка в ней не встречается. Кадр
 * NF-08 рисует 26.
 */
export type AvatarStackSize = 20 | 24 | 26 | 28 | 30;

/**
 * Кольцо 2 px вокруг каждой плашки — цвета подложки под стопкой: оно отделяет
 * соседей, а не обводит их. `panel` — `--sfM`, шторка и лист (NF-08.6);
 * `page` — `--bgS`, фон страницы (NF-08.1…08.4 на подложке страницы);
 * `surface` — `--surface`, карточка.
 */
export type AvatarStackRing = 'panel' | 'page' | 'surface';

/** Человек в стопке. Сведения приносит потребитель: кит в API не ходит. */
export interface AvatarStackPerson {
  /** Стабильный ключ (`users.id`). Без него — индекс. */
  id?: string;
  /** Имя для доступного имени стопки: «К. Кузнецова». */
  name: string;
  /** Инициалы на плашке: «КК». */
  initials?: string;
  /** Фотография вместо инициалов (K-46). */
  src?: string;
  /** Бывший участник (K-46): заглушка с иконкой человека. */
  former?: boolean;
}

export interface AvatarStackLayoutInput {
  /** Сколько людей всего. */
  count: number;
  /** Сколько плашек рисуется, дальше «+N». По умолчанию 3 (K-13). */
  max?: number;
}

export interface AvatarStackLayout {
  /** Сколько первых людей стоят плашками. */
  visible: number;
  /** N у «+N»; 0 — плашки «+N» нет. */
  overflow: number;
}

export interface AvatarStackLabelInput {
  /** Имена людей по порядку. */
  names: readonly string[];
  /** Подпись перед двоеточием: «Наблюдатели». Без неё — только имена. */
  label?: string;
  /** Сколько людей назвать по имени; остальные — `formatOverflow`. */
  max?: number;
  /** Пустая стопка: «Никто не следит». */
  emptyText?: string;
  /** Хвост за именами: «и ещё 2». Кит без словаря — по умолчанию `and 2 more`. */
  formatOverflow?: (count: number) => string;
}

export interface AvatarStackViewInput {
  /** Сторона плашек — нужна «+N»: она той же геометрии. По умолчанию 26. */
  size?: AvatarStackSize;
  ring?: AvatarStackRing;
  interactive?: boolean;
  className?: string;
}

export interface AvatarStackView {
  className: string;
  itemClassName: string;
  moreClassName: string;
  emptyClassName: string;
}
