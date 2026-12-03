export interface CommentViewInput {
  /** Чужой комментарий, пришедший живьём (NF-07): подсветка. */
  highlighted?: boolean;
  /** Автор — бывший участник: имя и плашка --sub. */
  former?: boolean;
  /** Идёт правка на месте: вместо текста поле и «Отмена / Сохранить». */
  editing?: boolean;
  /** «· изменён» после времени. */
  edited?: boolean;
  /** Действие «Изменить» — только автору. */
  canEdit?: boolean;
  /** Действие «Удалить» — автору и администратору пространства. */
  canDelete?: boolean;
  /** Действие «Ответить» (ADR-082, NF-21): у живого комментария незаархивированной задачи. */
  canReply?: boolean;
  /** Ответ в ветке (NF-21.1): сдвиг под текст корня, поля ответа. */
  reply?: boolean;
  /**
   * Заглушка удалённого корня с ответами (ADR-082, решение 3; NF-21.10):
   * «Комментарий удалён» без автора, времени, действий и реакций.
   */
  deleted?: boolean;
  /**
   * Узкая ширина (< 768, кадр NF-21.3): действия — отдельной строкой под текстом
   * и реакциями, в шапке только имя и время.
   */
  narrow?: boolean;
  /** Слот реакций передан. */
  hasReactions?: boolean;
  /**
   * Реакций ещё нет: слот — одна кнопка «Добавить реакцию», и встаёт она в строку
   * действий перед «Ответить» (NF-22, NF-21.1), а не рядом под текстом.
   */
  reactionsInActions?: boolean;
  className?: string;
}

export interface CommentView {
  rootClassName: string;
  avatarClassName: string;
  mainClassName: string;
  headerClassName: string;
  authorClassName: string;
  authorGroupClassName: string;
  timeClassName: string;
  editedClassName: string;
  actionsClassName: string;
  actionsRowClassName: string;
  bodyClassName: string;
  reactionsClassName: string;
  editClassName: string;
  editFooterClassName: string;
  editHintClassName: string;
  showEdited: boolean;
  /** Шапка с автором и временем — у всех, кроме заглушки. */
  showHeader: boolean;
  /** Действия текстом в шапке — пока нет правки, есть хоть одно и ширина не узкая. */
  showActions: boolean;
  /**
   * Строка действий под текстом и реакциями — на узкой ширине (NF-21.3): действия
   * и кнопка реакции, если реакций нет.
   */
  showActionsRow: boolean;
  showReply: boolean;
  showEdit: boolean;
  showDelete: boolean;
  /** Слот реакций — в шапке перед действиями (широкая, реакций нет). */
  showHeaderReactions: boolean;
  /** Слот реакций — в строке действий (узкая, реакций нет). */
  showRowReactions: boolean;
  /** Слот реакций — рядом под текстом (реакции есть). */
  showBodyReactions: boolean;
  /** Правка на месте вместо текста. */
  showEditor: boolean;
}

export interface CommentLabelInput {
  author: string;
  /**
   * Как метка автора звучит в доступном имени: «через AI-агента» →
   * «К. Кузнецова через AI-агента, 10 октября 2026, 14:07».
   */
  authorBadgeLabel?: string;
  time: string;
  /** Точное время («5 октября 2026, 14:20»): в имени оно важнее относительного. */
  timeTitle?: string;
  /**
   * Приставка ответа: «Ответ» → «Ответ · Т. Алиев, 5 октября 2026, 14:23»
   * (NF-21). Без неё — корень.
   */
  replyPrefix?: string;
}
