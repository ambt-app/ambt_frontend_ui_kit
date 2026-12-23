import type { HTMLAttributes } from 'react';
import type { RichTextJSON, RichTextProfile } from '../../../core/RichText';
import type { MessageChipProps } from '../../MessageChip';
import type { TaskChipProps } from '../../TaskChip';
import type { WikiPageChipProps } from '../../WikiPageChip';

/** Человек упоминания `@[uuid]` — та же форма, что `RichTextPerson` редактора. */
export interface RichTextViewPerson {
  label: string;
  /** Ушёл: «@Бывший участник» на --s2, не ссылка. */
  former?: boolean;
  /**
   * Это я (CH-8.3.1): упоминание меня — заливка --accent, текст --accInk. Признак человека, а не
   * отдела и не @канал; бывшему участнику не ставится.
   */
  self?: boolean;
  /** Адрес карточки человека: упоминание — ссылка (ADR-074, решение 2). */
  href?: string;
  /** Доступное имя упоминания-ссылки: «Открыть карточку: Д. Соколова». */
  ariaLabel?: string;
}

/** Отдел упоминания `@[dept:<uuid>]` (ADR-104): название; `deleted` или `null` — «@Удалённый отдел». */
export interface RichTextViewDepartment {
  label: string;
  deleted?: boolean;
  /** Доступное имя чипа-кнопки: «Участники отдела: Бэкенд». */
  ariaLabel?: string;
}

/** Сводка задачи для чипа K-25; `null` от потребителя — ключ текстом. */
export type RichTextViewTask = Omit<TaskChipProps, 'taskKey'>;

/** Сводка страницы для чипа K-38; `null` от потребителя — токен текстом. */
export type RichTextViewPage = Omit<WikiPageChipProps, 'number'>;

/** Сводка сообщения для чипа K-63; `null` от потребителя — токен `[[chat:<uuid>]]` текстом. */
export type RichTextViewMessage = MessageChipProps;

/**
 * Флажки чек-листа (K-55): `interactive` — отмечаются (`onToggleTaskItem`);
 * `readOnly` — только показ (чужой комментарий, нет права), без заливки,
 * отмеченный — --sub; `disabled` — то же бледнее, .55 (задача в архиве).
 */
export type RichTextViewTaskItems = 'interactive' | 'readOnly' | 'disabled';

/**
 * Картинка-вложение для показа: адрес оригинала и имя файла — та же форма, что
 * `RichTextImage` редактора. `null` от потребителя — файла нет («Картинка
 * удалена», без запроса за байтами; ADR-090, решение 7).
 */
export interface RichTextViewImage {
  src: string;
  name: string;
}

export interface RichTextViewLabels {
  /** Упоминание человека, которого нет: «Бывший участник». */
  formerPerson: string;
  /** Упоминание удалённого отдела: «Удалённый отдел» (без «@»). */
  deletedDepartment: string;
  /** `@канал`: «канал» / «channel» (без «@»). */
  channelMention: string;
  /** Имя области блока кода с прокруткой: «Блок кода». */
  codeBlock: string;
  /** Имя флажка пустого пункта, к нему — номер пункта: «Пустой пункт» → «Пустой пункт 5». */
  emptyTaskItem: string;
  /** Картинка, файла которой нет: «Картинка удалена». */
  imageMissing: string;
  /** Начало имени кнопки картинки, к нему — имя файла: «Открыть картинку вход-502.png». */
  openImage: string;
}

export interface RichTextViewProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'content'> {
  /**
   * Документ — JSON ProseMirror. Старый текст без документа — через
   * `richTextFromPlainText` (ADR-078, решение 3). `null` — пусто.
   */
  content: RichTextJSON | null;
  /**
   * Профиль: `wiki` (по умолчанию) — размеры страницы вики; `tracker` — плотный
   * текст шторки и комментария 13.5 (TW-14.81…14.89, NF-07.44); `chat` — сообщение
   * чата, оформление то же, что у `tracker` (ADR-099, решение 2).
   */
  profile?: RichTextProfile;
  resolvePerson?: (id: string) => RichTextViewPerson | null;
  /** Отдел по `id` упоминания `@[dept:<uuid>]` (профиль `chat`); `null` — «@Удалённый отдел». */
  resolveDepartment?: (id: string) => RichTextViewDepartment | null;
  /**
   * Нажатие на упоминание отдела — список участников (поповер у чипа на 1440 и 768, лист на 375):
   * `anchor` — сам чип. Удалённый отдел и `@канал` не кликаются.
   */
  onOpenDepartment?: (id: string, anchor: HTMLElement) => void;
  resolveTask?: (key: string) => RichTextViewTask | null;
  resolvePage?: (number: string) => RichTextViewPage | null;
  resolveMessage?: (id: string) => RichTextViewMessage | null;
  /**
   * Картинка по `attachmentId` (ADR-090, решение 7): в трекере — по списку
   * готовых файлов задачи. Без резолвера и на `null` — «Картинка удалена».
   */
  resolveImage?: (attachmentId: string) => RichTextViewImage | null;
  /** Нажатие по картинке — просмотр K-30 (`ImageViewer`) у потребителя. */
  onOpenImage?: (attachmentId: string) => void;
  /** Обычный клик по упоминанию — карточка человека; с модификатором — `href`. */
  onOpenPerson?: (id: string) => void;
  /**
   * Отметка пункта (ADR-078, решение 8): `index` — порядковый номер пункта в
   * документе с нуля, `checked` — новое состояние, `text` — проекция пункта без
   * маркера (`richTextTaskItems`), её сверяет сервер. Документ меняет потребитель.
   */
  onToggleTaskItem?: (index: number, checked: boolean, text: string) => void;
  /**
   * Вид флажков. По умолчанию `interactive`, если есть `onToggleTaskItem`, иначе
   * `readOnly`.
   */
  taskItems?: RichTextViewTaskItems;
  /**
   * Хвост доступного имени флажка, который не отмечается: «отмечает только
   * автор», «задача в архиве».
   */
  taskItemsNote?: string;
  labels?: Partial<RichTextViewLabels>;
  /**
   * Текст в своём пузыре чата (фон --accSoft): упоминания без подложки 12 % — на ней контраст --accT
   * падает до 4,3 : 1 (CH-8.3). Упоминание меня остаётся заливкой.
   */
  ownBubble?: boolean;
}
