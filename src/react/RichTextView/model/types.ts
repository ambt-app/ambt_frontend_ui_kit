import type { HTMLAttributes } from 'react';
import type { RichTextJSON, RichTextProfile } from '../../../core/RichText';
import type { TaskChipProps } from '../../TaskChip';
import type { WikiPageChipProps } from '../../WikiPageChip';

/** Человек упоминания `@[uuid]` — та же форма, что `RichTextPerson` редактора. */
export interface RichTextViewPerson {
  label: string;
  /** Ушёл: «@Бывший участник» на --s2, не ссылка. */
  former?: boolean;
  /** Адрес карточки человека: упоминание — ссылка (ADR-074, решение 2). */
  href?: string;
  /** Доступное имя упоминания-ссылки: «Открыть карточку: Д. Соколова». */
  ariaLabel?: string;
}

/** Сводка задачи для чипа K-25; `null` от потребителя — ключ текстом. */
export type RichTextViewTask = Omit<TaskChipProps, 'taskKey'>;

/** Сводка страницы для чипа K-38; `null` от потребителя — токен текстом. */
export type RichTextViewPage = Omit<WikiPageChipProps, 'number'>;

/**
 * Флажки чек-листа (K-55): `interactive` — отмечаются (`onToggleTaskItem`);
 * `readOnly` — только показ (чужой комментарий, нет права), без заливки,
 * отмеченный — --sub; `disabled` — то же бледнее, .55 (задача в архиве).
 */
export type RichTextViewTaskItems = 'interactive' | 'readOnly' | 'disabled';

export interface RichTextViewLabels {
  /** Упоминание человека, которого нет: «Бывший участник». */
  formerPerson: string;
  /** Имя области блока кода с прокруткой: «Блок кода». */
  codeBlock: string;
  /** Имя флажка пустого пункта, к нему — номер пункта: «Пустой пункт» → «Пустой пункт 5». */
  emptyTaskItem: string;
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
   * текст шторки и комментария 13.5 (TW-14.81…14.89, NF-07.44).
   */
  profile?: RichTextProfile;
  resolvePerson?: (id: string) => RichTextViewPerson | null;
  resolveTask?: (key: string) => RichTextViewTask | null;
  resolvePage?: (number: string) => RichTextViewPage | null;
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
}
