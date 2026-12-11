/** Субъект прав: человек или отдел организации (ADR-067, решение 3; ADR-091, решение 1). */
export type MemberSubjectKind = 'user' | 'department';

/** Строка выдачи пикера: человек или отдел справочника организации. */
export interface MemberCandidate {
  kind: MemberSubjectKind;
  /** `userId` человека или id отдела. */
  id: string;
  /** «Д. Соколова», «Продукт». Имени нет — почта. */
  name: string;
  /** Вторая строка: почта или «Отдел · 2 чел.». */
  note?: string;
  /** Инициалы плашки человека; нет — по имени. */
  initials?: string;
  /** Фотография человека (AMBT-481); нет или не загрузилась — инициалы. */
  avatarSrc?: string;
  /** Уже в списке (NF-31.3): «уже в списке», выбрать нельзя. */
  added?: boolean;
  /**
   * Бейдж после имени — Badge neutral кита: метка «Гость» (ADR-093 р. 7,
   * NF-33.4). В выдаче пикера — словом и на 375. Текст — из i18n потребителя.
   */
  badge?: string;
}

/** Пункт выдачи после группировки: заголовок группы или кандидат. */
export type MemberPickerItem =
  | { type: 'group'; kind: MemberSubjectKind }
  | { type: 'candidate'; candidate: MemberCandidate };
