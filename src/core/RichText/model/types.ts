/** Уровень заголовка в документе (ADR-067, решение 6): 1–3. */
export type RichTextHeadingLevel = 1 | 2 | 3;

/** Тег заголовка в DOM: под заголовком страницы (h1) — h2…h4 (решение 7). */
export type RichTextHeadingTag = 'h2' | 'h3' | 'h4';

export interface RichTextViewInput {
  editable: boolean;
  /** Документ вне схемы: показываем сбой без правки, а не обрезаем молча. */
  invalid: boolean;
  className?: string;
  /** Профиль: у `tracker` — плотный текст полей трекера. По умолчанию `wiki`. */
  profile?: RichTextProfile;
  /** Только `chat` в правке: текст длиннее предела потребителя — рамка поля `--err`. */
  overLimit?: boolean;
  /**
   * Текст в своём пузыре чата (фон `--accSoft`): упоминания без подложки 12 % — на ней контраст
   * `--accT` падает до 4,3 : 1 (CH-8.3). Упоминание меня остаётся заливкой.
   */
  ownBubble?: boolean;
  /** Только `chat` в правке: потребитель показывает счётчик — поле ужато (с `overLimit` — тоже). */
  counterShown?: boolean;
}

export interface RichTextView {
  rootClassName: string;
  contentClassName: string;
  errorClassName: string;
  showError: boolean;
  /** Править можно: документ в схеме и правка разрешена. */
  editable: boolean;
}

/** Ширина картинки в тексте: во всю колонку или меньше (WK-15). */
export type RichTextImageWidth = 'full' | 'small';

/** Метка текста в JSON ProseMirror. */
export interface RichTextMarkJSON {
  type: string;
  attrs?: Record<string, unknown>;
}

/**
 * Узел документа в JSON ProseMirror — форма `getJSON` редактора. Ядро
 * держит свой тип, чтобы не зависеть от TipTap: он живёт только в `./editor`.
 */
export interface RichTextJSON {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextJSON[];
  marks?: RichTextMarkJSON[];
  text?: string;
}

/** Нарушение белого списка: где (`content[2].attrs.level`) и что (`heading.level`). */
export interface RichTextIssue {
  path: string;
  construct: string;
}

/**
 * Профиль схемы (ADR-078, решение 2): `wiki` — весь белый список ADR-067;
 * `tracker` — описание и комментарий задачи, тот же список (с ADR-090, решение 7,
 * и с картинкой); профили расходятся потолками. `chat` — строка набора и сообщение чата
 * (ADR-099, решение 2): абзацы, списки, цитата и блок кода, без заголовков, чек-листов, таблиц,
 * картинок и линии.
 */
export type RichTextProfile = 'wiki' | 'tracker' | 'chat';
