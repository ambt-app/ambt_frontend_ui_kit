import type { HTMLAttributes, ReactNode } from 'react';

export interface EntityDrawerFrameProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Сведения о сущности слева в шапке: `EntityDrawerHeading`, скелет или
   * ничего — тогда в шапке только действия и «Закрыть ✕».
   */
  header?: ReactNode;
  /** Действия перед «Закрыть ✕»: «Открыть в вики» (WK-32.1). */
  actions?: ReactNode;
  /** Закрыть шторку — «Закрыть ✕» справа в шапке. */
  onClose: () => void;
  /** Видимая подпись закрытия. Кит без словаря — по умолчанию `Close`. */
  closeLabel?: string;
  /** Имя кнопки, если видимая подпись его не заменяет. */
  closeAriaLabel?: string;
}

export interface EntityDrawerHeadingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Заголовок h2 19/1.35: до 200 знаков переносится, длинное слово — тоже. */
  title: ReactNode;
  /** Надзаголовок 12.5 --sub: иконка 14 и пространство, доска (NF-15, WK-32). */
  overline?: ReactNode;
  /** Строка под заголовком 12.5 --sub: «автор · изменена …». */
  meta?: ReactNode;
  /** id заголовка — для `aria-labelledby` панели вокруг. */
  titleId?: string;
}
