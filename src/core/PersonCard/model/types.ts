/**
 * Состояние карточки человека (ADR-074, решение 9): `ready` — данные есть,
 * `loading` — грузятся, `former` — бывший участник (нет в организации
 * вызывающего), `error` — не удалось загрузить.
 */
export type PersonCardStatus = 'ready' | 'loading' | 'former' | 'error';

/** Строка сведений: подпись и значение; пустое значение строку не рисует. */
export interface PersonCardFactInput {
  key: 'email' | 'department' | 'role' | 'joined';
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
  /** Карточка с данными или их заглушкой; иначе — общий вид состояния шторки. */
  showCard: boolean;
  /** Заглушки вместо имени и сведений. */
  loading: boolean;
  /** Ключ состояния шторки для `former` и `error`. */
  stateKind: 'former' | 'error' | null;
  /** Строки сведений с непустым значением — в порядке входа. */
  facts: PersonCardFactInput[];
  /** Блоки продуктов: только у готовой карточки. */
  showBlocks: boolean;
}
