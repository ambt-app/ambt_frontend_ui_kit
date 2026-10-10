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
  bodyClassName: string;
  editClassName: string;
  editFooterClassName: string;
  editHintClassName: string;
  showEdited: boolean;
  /** Действия текстом — пока нет правки и есть хоть одно. */
  showActions: boolean;
  showEdit: boolean;
  showDelete: boolean;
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
}
