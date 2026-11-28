import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import type { CheckRole } from '../../../core';
import type { PopupItemTone } from '../../../core/Popup';

export type { PopupItemTone };

export interface PopupProps extends HTMLAttributes<HTMLDivElement> {}

export interface PopupItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * Тон подписи. `disabled` из оси Tone в макете живёт отдельным пропом —
   * как у Button, где состояния макета тоже разложены на variant + disabled.
   */
  tone?: PopupItemTone;
  disabled?: boolean;
  /**
   * Выключенный пункт остаётся в фокусе: вместо нативного `disabled` на кнопке
   * `aria-disabled="true"`, а щелчок и Enter/пробел гасятся — `onClick` не
   * зовётся. Нужен меню с клавиатурой (WAI-ARIA APG): стрелки встают и на
   * погашенный пункт, скринридер читает «недоступно». `MenuItem` ставит его сам.
   */
  focusableWhenDisabled?: boolean;
  /** Иконка 16 слева. Берётся у потребителя: внутрь пункта глифы не зашиты. */
  icon?: ReactNode;
  /** Точка категории колонки слева от подписи. */
  dot?: boolean;
  /**
   * Пункт списка выбора (K-07, K-17): `false` — пустая колонка 8 слева, `true` —
   * в ней точка 7 `--accent` и подпись 600. Без пропа колонки нет и раскладка
   * прежняя. Передавайте всем пунктам списка, иначе подписи встанут неровно.
   * Выбранное несёт только вид: роль остаётся `menuitem`; выбор с ролью — `checked`,
   * поэтому `MenuItem` ось `selected` не берёт.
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
  /** Счётчик задач справа. */
  counter?: number | string;
  /** Ключ доски моноширинным. Не `key`: в React это служебный проп. */
  keyLabel?: string;
  /** Стрелка подменю справа. */
  trailing?: ReactNode;
  /**
   * Подсказка второй строкой под подписью, с переносом: почему пункт погашен
   * («В доске нет колонок — задачу принять некуда»). Читается
   * описанием пункта (`aria-describedby`), в том числе у погашенного, и не
   * гаснет вместе с ним — мелкий текст держит 4.5:1 (ADR-034).
   */
  hint?: ReactNode;
  /** Подпись пункта. */
  children?: ReactNode;
}
