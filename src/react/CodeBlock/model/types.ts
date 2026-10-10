import type { HTMLAttributes } from 'react';
import type { CopyButtonLabels, CopyResult } from '../../../core';

export type { CopyResult };

/** Прочие атрибуты ложатся на корневой `div`. */
export interface CodeBlockProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    CopyButtonLabels {
  /** Код как есть: строки — через `\n`, без переноса, длинная прокручивается вбок. */
  code: string;
  /** Подпись в шапке — «~/.cursor/mcp.json», «Терминал». */
  caption?: string;
  /** Чем кончилось нажатие «Копировать»: `copied` или `failed` (буфер недоступен). */
  onCopyResult?: (result: CopyResult) => void;
}
