import type { HTMLAttributes } from 'react';
import type { CopyButtonLabels, CopyResult } from '../../../core';

export type { CopyResult };

/** Прочие атрибуты ложатся на корневой `div`. */
export interface CopyFieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    CopyButtonLabels {
  /** Значение только для чтения: токен, адрес MCP-сервера. */
  value: string;
  /** Подпись над полем («Токен»), как у `Input`; она же доступное имя значения. */
  label?: string;
  /**
   * Строка над полем, когда буфер недоступен: «Буфер обмена недоступен.
   * Скопируйте токен вручную — второй раз он не покажется.» (NF-13.17),
   * `role="alert"`. Без пропа строки нет — только выделенный текст.
   */
  clipboardErrorText?: string;
  /** Чем кончилось нажатие «Копировать»: `copied` или `failed` (буфер недоступен). */
  onCopyResult?: (result: CopyResult) => void;
}
