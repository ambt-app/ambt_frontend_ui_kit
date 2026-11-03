/**
 * Состояние карточки человека (K-40, NF-16): `ready` — данные есть,
 * `loading` — скелет, `former` — бывший участник (заглушка и подпись, без
 * данных и сырого id), `noAccess` — нет доступа (вызывающий не в организации),
 * `error` — не удалось загрузить.
 */
export type PersonCardStatus = 'ready' | 'loading' | 'former' | 'noAccess' | 'error';

/** Строка сведений: подпись и значение; пустое значение строку не рисует. */
export interface PersonCardFactInput {
  key: 'email' | 'role' | 'department' | 'joined';
  value?: string;
}

export interface PersonCardViewInput {
  status?: PersonCardStatus;
  facts: readonly PersonCardFactInput[];
  hasBlocks: boolean;
  className?: string;
}

export interface PersonCardView {
  rootClassName: string;
  /** Шапка и тело карточки; иначе — общий вид состояния шторки (`stateKind`). */
  showCard: boolean;
  /** Ключ состояния шторки: `loading`, `noAccess`, `error`. */
  stateKind: 'loading' | 'noAccess' | 'error' | null;
  /** Бывший участник: заглушка вместо аватара, без должности, сведений и блоков. */
  former: boolean;
  /** Сведения с непустым значением — в порядке кадра. */
  facts: PersonCardFactInput[];
  showBlocks: boolean;
}
