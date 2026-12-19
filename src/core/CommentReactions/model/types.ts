import type { COMMENT_REACTION_CODES } from '../consts';

/** Код реакции из набора ADR-083 (решение 1): сервер хранит код, символ — в ките. */
export type CommentReactionCode = (typeof COMMENT_REACTION_CODES)[number];

/**
 * Сводка одной реакции комментария — как её отдаёт сервер (ADR-083, решение 6),
 * с именами вместо идентификаторов: справочник людей — у потребителя.
 */
export interface CommentReactionSummary {
  /** Код реакции. Незнакомый (сервер новее кита) не рисуется. */
  code: string;
  /** Сколько людей поставили эту реакцию. */
  count: number;
  /** Своя реакция стоит: чип нажат. */
  reactedByMe: boolean;
  /**
   * Подписи поставивших по времени реакции (до 20): «Д. Соколова», «Бывший
   * участник». Остальные — «и ещё N» по `count`.
   */
  people?: readonly string[];
  /**
   * Имена сейчас запрашиваются (после `onPeopleRequest`): подсказка и лист «кто»
   * показывают «Loading…», а повторного запроса кит не шлёт. Ведёт потребитель.
   */
  peopleLoading?: boolean;
}

/** Чип ряда — сводка знакомой реакции с символом. */
export interface CommentReactionChip extends CommentReactionSummary {
  code: CommentReactionCode;
  emoji: string;
}

/** Подписи компонента: кит без i18n, умолчания английские. */
export interface CommentReactionsLabels {
  /** Имя ряда чипов. По умолчанию: `Reactions`. */
  group: string;
  /** Кнопка и меню. По умолчанию: `Add reaction`. */
  add: string;
  /** Подписи реакций по коду: «Нравится», «Ура». По умолчанию — английские. */
  reactions: Record<CommentReactionCode, string>;
  /** «+12» в листе: `Show 12 more reactions`. */
  more: (count: number) => string;
  /** Доступное имя чипа: «Нравится: 3, вы среди них» / `Like: 3, including you`. */
  chip: (label: string, count: number, mine: boolean) => string;
  /** Подсказка «кто»: «Д. Соколова, К. Кузнецова и ещё 3» / `A, B and 3 more`. */
  who: (people: readonly string[], count: number) => string;
  /** «Кто» в листе — все имена: «Д. Соколова, …, П. Никитин» (и «и ещё N» сверх 20). */
  whoAll: (people: readonly string[], count: number) => string;
  /**
   * Имя листа «кто» без сетки (`whoOnTap`, CH-6.6.2): «Реакции на сообщение». Без
   * своей подписи берётся `group`. По умолчанию: `Reactions to the message`.
   */
  whoDialog: string;
  /** Имена ещё грузятся (`peopleLoading`): в подсказке и листе «кто». По умолчанию: `Loading…`. */
  loading: string;
  /** Выход из листа для скринридера. По умолчанию: `Close`. */
  close: string;
  /** Ручка листа. По умолчанию: `Expand` / `Collapse`. */
  expand: string;
  collapse: string;
}
