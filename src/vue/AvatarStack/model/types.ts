import type { AvatarStackPerson, AvatarStackRing, AvatarStackSize } from '../../../core';

export type { AvatarStackPerson, AvatarStackRing, AvatarStackSize };

/**
 * Зеркало React-пропсов. Стопка — кнопка, когда на неё повешен `@click`
 * (открывает список наблюдателей, NF-08.5); без слушателя — `role="img"`.
 */
export interface AvatarStackProps {
  /** Люди по порядку: первые `max` — плашками, остальные — «+N». */
  people: readonly AvatarStackPerson[];
  /** Сколько плашек до «+N». По умолчанию 3 (K-13). */
  max?: number;
  /** Сторона плашек. По умолчанию 26 (NF-08). */
  size?: AvatarStackSize;
  /** Подложка под стопкой — цвет кольца. По умолчанию `panel` (`--sfM`, шторка). */
  ring?: AvatarStackRing;
  /** Подпись доступного имени: «Наблюдатели» → «Наблюдатели: К. Кузнецова, …». */
  label?: string;
  /** Текст пустой стопки: «Никто не следит» (NF-08.3). */
  emptyText?: string;
  /** Хвост доступного имени за именами. По умолчанию `and N more`. */
  formatOverflow?: (count: number) => string;
}
