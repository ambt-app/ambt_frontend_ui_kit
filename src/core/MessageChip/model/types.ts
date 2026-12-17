/**
 * Сообщение недоступно читателю (ADR-099, решение 7; K-63): `deleted` — сводка
 * `deleted`, сообщение удалено, ссылка остаётся и открывает беседу на строке
 * «Сообщение удалено»; `notFound` — нет доступа к беседе или нет такого сообщения
 * (сводка `not_found`, ответ один и тот же), замок и не ссылка; `noGrant` — `402` /
 * `403` на всю пачку (нет гранта чата или чата в лицензии), «Сообщение» без беседы
 * и не ссылка.
 */
export type MessageChipUnavailable = 'deleted' | 'notFound' | 'noGrant';

export interface MessageChipViewInput {
  unavailable?: MessageChipUnavailable;
  className?: string;
}

export interface MessageChipView {
  rootClassName: string;
  iconClassName: string;
  authorClassName: string;
  textClassName: string;
  noteClassName: string;
  /** Иконка 13: чат, замок у «недоступно», «удалено» у удалённого. */
  icon: 'chat' | 'lock' | 'deleted';
  /** Чип — ссылка: у «недоступно» и «нет гранта» нет, даже если адрес передан. */
  interactive: boolean;
  /** Автор и начало текста; у недоступного вместо них слово «Сообщение». */
  showExcerpt: boolean;
}

export interface MessageChipNoteInput {
  /** Где: «#Релиз 1.6», у ЛС — «Личные сообщения»; подпись приносит потребитель. */
  note?: string;
  unavailable?: MessageChipUnavailable;
  labels: {
    deleted: string;
    notFound: string;
  };
}
