/**
 * Набор реакций (ADR-083, решение 1, редакция 03.12): восемнадцать кодов тремя
 * смысловыми рядами по шесть — оценка и решение; поддержка; лица и ожидание.
 * Порядок — порядок сетки меню (NF-22.1) и листа (NF-22.12): пары рядом —
 * 👍 👎, ✅ ❌, 👀 ⏳. Расширить набор — правка белого списка сервера и этого списка.
 */
export const COMMENT_REACTION_CODES = [
  'thumbs_up',
  'thumbs_down',
  'ok_hand',
  'hundred',
  'check',
  'x',
  'heart',
  'pray',
  'clap',
  'tada',
  'fire',
  'rocket',
  'smile',
  'open_mouth',
  'cry',
  'thinking',
  'eyes',
  'hourglass',
] as const;

/** Символы кодов. ❤️ — с селектором вариантов U+FE0F, как в кадре. */
export const COMMENT_REACTION_EMOJI = {
  thumbs_up: '👍',
  thumbs_down: '👎',
  ok_hand: '👌',
  hundred: '💯',
  check: '✅',
  x: '❌',
  heart: '❤️',
  pray: '🙏',
  clap: '👏',
  tada: '🎉',
  fire: '🔥',
  rocket: '🚀',
  smile: '😄',
  open_mouth: '😮',
  cry: '😢',
  thinking: '🤔',
  eyes: '👀',
  hourglass: '⏳',
} as const satisfies Record<(typeof COMMENT_REACTION_CODES)[number], string>;

/** Сколько имён «кто» держит чип: остальные — «и ещё N» по числу (ADR-083, решение 6). */
export const COMMENT_REACTION_PEOPLE_MAX = 20;

/** Клеток в ряду сетки: ряд — смысловая группа (6×3). */
export const COMMENT_REACTIONS_COLUMNS = 6;

/** Подписи кодов по умолчанию — английские тексты ADR-083 (решение 9). */
export const COMMENT_REACTION_LABELS_EN = {
  thumbs_up: 'Like',
  thumbs_down: 'Dislike',
  ok_hand: 'OK',
  hundred: '100 percent',
  check: 'Done',
  x: 'No',
  heart: 'Love',
  pray: 'Thanks',
  clap: 'Applause',
  tada: 'Hooray',
  fire: 'Fire',
  rocket: 'Let’s go',
  smile: 'Laugh',
  open_mouth: 'Wow',
  cry: 'Sad',
  thinking: 'Thinking',
  eyes: 'Looking',
  hourglass: 'Waiting',
} as const satisfies Record<(typeof COMMENT_REACTION_CODES)[number], string>;
