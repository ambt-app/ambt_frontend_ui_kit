import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import type { ActionSheetItemTone } from '../../../core/ActionSheet';

export type { ActionSheetItemTone };

export interface ActionSheetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Ключ и название задачи над пунктами. Без заголовка лист начинается сразу с них. */
  title?: ReactNode;
  children?: ReactNode;
}

export interface ActionSheetItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Тон подписи (зеркало оси Tone макета без значения Disabled). По умолчанию `normal`. */
  tone?: ActionSheetItemTone;
  /**
   * В макете «Disabled» — третье значение оси Tone, но выключенность ортогональна
   * тону: красный пункт тоже бывает выключен. Поэтому здесь отдельный булев проп,
   * как в Button, — заодно на `<button>` уезжает нативный `disabled`.
   */
  disabled?: boolean;
  /**
   * Выключенный пункт остаётся в фокусе: `aria-disabled="true"` вместо нативного
   * `disabled`, щелчок и Enter/пробел гасятся — `onClick` не зовётся. Как у
   * `PopupItem`; `MenuItem` ставит его сам.
   */
  focusableWhenDisabled?: boolean;
  icon?: ReactNode;
  /** Правый слот: галочка выбранной колонки, стрелка подменю. */
  trailing?: ReactNode;
  /**
   * Подсказка второй строкой под подписью — как у `PopupItem`: описание пункта
   * (`aria-describedby`), с переносом; пункт с ней растёт от высоты 56.
   */
  hint?: ReactNode;
  children?: ReactNode;
}
