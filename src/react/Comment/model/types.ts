import type { AnchorHTMLAttributes, HTMLAttributes, ReactNode, Ref } from 'react';

export interface CommentProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'title' | 'aria-label'> {
  /** Имя автора («Д. Соколова») или «Бывший участник» — подпись потребителя. */
  author: string;
  /**
   * Метка после подписи автора — Badge neutral кита: «К. Кузнецова [AI] · 5 мин
   * назад» (K-32). Подпись и метка не разрываются переносом. Правка комментария
   * метку не меняет: её ставит потребитель по каналу записи, а не по правке.
   */
  authorBadge?: string;
  /**
   * Как метка звучит в доступном имени комментария: «через AI-агента» →
   * «К. Кузнецова через AI-агента, 10 октября 2026, 14:07». Без неё — сама метка.
   */
  authorBadgeLabel?: string;
  /** Инициалы для плашки 28. */
  initials?: string;
  /** Автор ушёл из организации: имя и плашка --sub. */
  former?: boolean;
  /** Время для глаз: «12 мин назад», «сегодня, 14:32». Формат — у потребителя. */
  time: string;
  /**
   * Точное время («5 октября 2026, 14:20»): системная подсказка над временем и
   * доступное имя комментария. На таче подсказки нет — только имя.
   */
  timeTitle?: string;
  /** Комментарий менялся: «· изменён» после времени. */
  edited?: boolean;
  /** Подпись отметки правки, без точки. По умолчанию: `edited`. */
  editedLabel?: string;
  /** Чужой комментарий, пришедший живьём: подсветка (NF-07). */
  highlighted?: boolean;
  /** «Изменить» — только автору. Нет обработчика — нет действия. */
  onEdit?: () => void;
  /** По умолчанию: `Edit`. */
  editLabel?: string;
  /** «Удалить» — автору и администратору пространства. Подтверждение — у потребителя. */
  onDelete?: () => void;
  /** По умолчанию: `Delete`. */
  deleteLabel?: string;
  /**
   * Правка на месте: вместо текста `Textarea` кита и «Отмена / Сохранить».
   * Текст правки держит потребитель (`draft`, `onDraftChange`).
   */
  editing?: boolean;
  draft?: string;
  onDraftChange?: (value: string) => void;
  /** Сохранить. Пустым — нельзя: кнопка погашена. */
  onSave?: () => void;
  /** Отменить: кнопка «Отмена» и Esc в поле. */
  onCancel?: () => void;
  /** Сохранение идёт: кнопка в загрузке. */
  saving?: boolean;
  /**
   * Ошибка правки под полем («Не длиннее 10 000 символов.»). Пока она есть,
   * «Сохранить» погашена: такой текст потребитель всё равно не отправит.
   */
  editError?: string;
  /**
   * Ссылка на `<textarea>` правки — подсказке упоминаний (`MentionSuggest
   * anchor`): «@» в правке своего комментария.
   */
  editFieldRef?: Ref<HTMLTextAreaElement>;
  /** Предел роста поля правки в строках (`Textarea maxRows`). */
  editMaxRows?: number;
  /** По умолчанию: `Save`, `Cancel`, `Esc — cancel`, `Edit comment`. */
  saveLabel?: string;
  cancelLabel?: string;
  editHint?: string;
  editFieldLabel?: string;
  /** Текст комментария — текстовые узлы, упоминания и ссылки (`CommentMention`, `CommentLink`). */
  children?: ReactNode;
}

/**
 * Тип прежний — атрибуты `span` и `onClick` (ревью #124: сужение ломало
 * потребителей без мажора). Атрибуты ложатся на корень в любом виде — текст,
 * ссылка или кнопка; `onClick` потребителя зовётся первым, и его
 * `preventDefault()` отменяет открытие карточки.
 */
export interface CommentMentionProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * Адрес карточки человека — упоминание становится ссылкой (ADR-074,
   * решение 2): `entityDrawerHref({ kind: 'user', ref: id })`. Ctrl/Cmd/Shift и
   * средняя кнопка — новая вкладка, обычный клик — `onOpen`.
   */
  href?: string;
  /**
   * Обычный клик — карточка человека (`openEntityDrawer`). С `href` упоминание —
   * ссылка, без него — кнопка. Нет ни того, ни другого — текст (бывший участник).
   */
  onOpen?: () => void;
  /**
   * Вид: `plain` (по умолчанию) — акцент без подложки, как в комментарии
   * (NF-07.32); `tint` — тон 12 % --accent, как в описании задачи (TW-14.53).
   */
  tone?: 'plain' | 'tint';
  /** Бывший участник: --sub (у `tint` — плашка --s2), не ссылка и не кнопка (K-41). */
  former?: boolean;
  children?: ReactNode;
}

export interface CommentLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> {
  /** Только `http://` и `https://` становятся ссылкой; иначе — текст (ADR-064). */
  href: string;
  children?: ReactNode;
}
