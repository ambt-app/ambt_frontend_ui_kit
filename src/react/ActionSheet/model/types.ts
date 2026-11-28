import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import type { CheckRole } from '../../../core';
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
  /**
   * Пункт списка выбора (K-07, K-17): `false` — пустая колонка 8 слева, `true` —
   * в ней точка 7 `--accent` и подпись 600. Без пропа колонки нет и раскладка
   * прежняя. Передавайте всем пунктам списка, иначе подписи встанут неровно.
   * Выбранное несёт только вид, как у `PopupItem`: роль остаётся `menuitem`,
   * `menuitemradio` с `aria-checked` — этап А (`MenuItem.checked`).
   */
  selected?: boolean;
  /**
   * Пункт выбора меню (K-53): `false` / `true` — роль `menuitemradio` с
   * `aria-checked`, колонка 16 слева и ✓ 14 `--accT` у отмеченного. Без пропа —
   * обычный `menuitem`. Передавайте всем пунктам группы выбора (`MenuGroup`),
   * иначе подписи встанут неровно.
   */
  checked?: boolean;
  /**
   * Роль пункта выбора: `radio` — `menuitemradio`, один из группы; `checkbox` —
   * `menuitemcheckbox`, отмечено может быть несколько (фильтр «Приоритет», K-53).
   * Вид у обеих один — колонка 16 и ✓. Без `checked` не действует. Флажок в
   * `Menu` меню по выбору не закрывает.
   *
   * По умолчанию: `radio`.
   */
  checkRole?: CheckRole;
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
