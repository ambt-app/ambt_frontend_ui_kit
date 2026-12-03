import type { HTMLAttributes } from 'react';
import type {
  CommentReactionCode,
  CommentReactionSummary,
  CommentReactionsLabels,
  SheetPresentation,
} from '../../../core';

export type { CommentReactionCode, CommentReactionSummary, CommentReactionsLabels };

/** Подписи потребителя поверх английских; подписи кодов — по одной. */
export type CommentReactionsLabelsInput = Partial<Omit<CommentReactionsLabels, 'reactions'>> & {
  reactions?: Partial<Record<CommentReactionCode, string>>;
};

/**
 * Атрибуты (`id`, `data-*`, `className`) ложатся на корень: ряд чипов или, когда
 * реакций нет, кнопку «Добавить реакцию». Роль и подпись компонент ставит сам.
 */
export interface CommentReactionsProps
  extends Omit<HTMLAttributes<HTMLElement>, 'role' | 'aria-label' | 'onToggle' | 'children'> {
  /**
   * Сводка реакций комментария в порядке сервера (по времени первой реакции
   * эмодзи). Незнакомый код и число 0 не рисуются.
   */
  reactions: readonly CommentReactionSummary[];
  /**
   * Поставить (`reacted: true`) или снять свою реакцию — щелчок по чипу или по
   * клетке меню. Оптимистичный показ и откат — у потребителя. Нет обработчика —
   * только чтение (задача в архиве, NF-21.14): чипы неактивны (`aria-disabled`),
   * кнопки «Добавить реакцию» нет.
   */
  onToggle?: (code: CommentReactionCode, reacted: boolean) => void;
  /** Подписи: кит без i18n, умолчания английские (ADR-083, решение 9). */
  labels?: CommentReactionsLabelsInput;
  /**
   * Меню — панель у кнопки или лист снизу (ADR-058): `auto` (по умолчанию) — лист
   * уже 768; `panel` / `sheet` — задано потребителем.
   */
  presentation?: SheetPresentation;
}
