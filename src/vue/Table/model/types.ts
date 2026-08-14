export interface TableRowProps {
  /** Курсор pointer — клик по строке остаётся на потребителе. */
  interactive?: boolean;
}

export interface TableEmptyProps {
  /** Заголовок empty. Слот `#title` перекрывает prop. */
  title?: string;
  /** Подпись empty. Слот `#description` перекрывает prop. */
  description?: string;
}
