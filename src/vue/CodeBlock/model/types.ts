import type { CopyButtonLabels, CopyResult } from '../../../core';

export type { CopyResult };

/** Прочие атрибуты (`class`, `data-*`, …) ложатся на корневой `div`. */
export interface CodeBlockProps extends CopyButtonLabels {
  /** Код как есть: строки — через `\n`, без переноса, длинная прокручивается вбок. */
  code: string;
  /** Подпись в шапке — «~/.cursor/mcp.json», «Терминал». */
  caption?: string;
}
