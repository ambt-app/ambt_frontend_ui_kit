import type {
  MentionOption,
  MentionSuggestCloseReason,
  MentionSuggestStatus,
  SheetPresentation,
} from '../../../core';

export type { MentionOption, MentionSuggestCloseReason, MentionSuggestStatus };

export interface MentionSuggestProps {
  /** Подсказка открыта. Открывает и закрывает потребитель: он разбирает «@». */
  open: boolean;
  /**
   * Поле, у каретки которого стоит подсказка. Фокус остаётся в нём: пока
   * подсказка открыта, она забирает у поля стрелки, Enter, Tab и Esc и ставит
   * ему `aria-controls`, `aria-activedescendant` и `aria-autocomplete="list"`.
   */
  anchor: HTMLTextAreaElement | HTMLInputElement | null;
  /**
   * Номер символа «@» в значении поля: от 768 левый край панели встаёт под
   * ним (K-14). Ниже 768 подсказка над полем во всю ширину, номер не нужен.
   */
  caretIndex: number;
  /** Участники — уже отфильтрованные по набранному. */
  options: readonly MentionOption[];
  /** Выбран участник: Enter, Tab или нажатие на строку. */
  onSelect: (option: MentionOption) => void;
  /** Просьба закрыть: Esc (`escape`) или уход фокуса из поля (`blur`). */
  onClose: (reason: MentionSuggestCloseReason) => void;
  /** Справочник: `ready`, `loading`, `error`. По умолчанию `ready`. */
  status?: MentionSuggestStatus;
  /**
   * Имя списка для скринридера: «Упомянуть участника». Умолчание кита
   * английское — передавайте подпись из своего i18n. По умолчанию: `Mention`.
   */
  label?: string;
  /** Пустая выдача (NF-07.16). По умолчанию: `No matches`. */
  emptyText?: string;
  /** Справочник не загрузился (NF-07.17). По умолчанию: `Could not load the list`. */
  errorText?: string;
  /** Справочник грузится. По умолчанию: `Loading…`. */
  loadingText?: string;
  /**
   * Вид: `auto` — у каретки от 768 и над полем во всю ширину уже (ADR-058);
   * `panel` / `sheet` — задан потребителем. По умолчанию `auto`.
   */
  presentation?: SheetPresentation;
  className?: string;
  /** Основа `id` списка и строк. По умолчанию — свой `useId`. */
  id?: string;
}
