import {
  COMMENT_REACTION_CODES,
  COMMENT_REACTION_EMOJI,
  COMMENT_REACTION_LABELS_EN,
  COMMENT_REACTION_PEOPLE_MAX,
} from './consts';
import type {
  CommentReactionChip,
  CommentReactionCode,
  CommentReactionSummary,
  CommentReactionsLabels,
} from './model/types';

const KNOWN = new Set<string>(COMMENT_REACTION_CODES);

/** Код из набора ли: незнакомый (сервер новее кита) не рисуется (ADR-083, решение 1). */
export const isCommentReactionCode = (code: string): code is CommentReactionCode => KNOWN.has(code);

/**
 * Чипы ряда: знакомые коды с числом больше нуля, в порядке сервера (по времени
 * первой реакции этим эмодзи — чипы не прыгают, ADR-083, решение 6).
 */
export const resolveCommentReactionChips = (
  reactions: readonly CommentReactionSummary[],
): CommentReactionChip[] =>
  reactions.flatMap((reaction) =>
    isCommentReactionCode(reaction.code) && reaction.count > 0
      ? [{ ...reaction, code: reaction.code, emoji: COMMENT_REACTION_EMOJI[reaction.code] }]
      : [],
  );

/**
 * Есть ли что показать рядом: нет — ряда нет, и кнопка «Добавить реакцию»
 * встаёт к действиям комментария (`Comment reactionsInActions`, NF-22).
 */
export const hasCommentReactionChips = (reactions: readonly CommentReactionSummary[]): boolean =>
  resolveCommentReactionChips(reactions).length > 0;

/**
 * Нужны ли чипу имена: показанных меньше, чем должно быть (все, но не больше
 * `COMMENT_REACTION_PEOPLE_MAX`), и запрос ещё не идёт. Чат отдаёт в выдаче три
 * идентификатора, остальных подгружают по требованию — на этом и держится запрос.
 */
export const needsCommentReactionPeople = (
  reaction: Pick<CommentReactionSummary, 'count' | 'people' | 'peopleLoading'>,
): boolean =>
  !reaction.peopleLoading &&
  (reaction.people?.length ?? 0) < Math.min(reaction.count, COMMENT_REACTION_PEOPLE_MAX);

/** «A, B and 3 more»: два первых имени по времени реакции, остальные — числом. */
const whoEn = (people: readonly string[], count: number): string => {
  const shown = people.slice(0, 2);
  const rest = count - shown.length;
  return rest > 0 ? `${shown.join(', ')} and ${rest} more` : shown.join(', ');
};

const whoAllEn = (people: readonly string[], count: number): string => {
  const rest = count - people.length;
  return rest > 0 ? `${people.join(', ')} and ${rest} more` : people.join(', ');
};

/** Подписи по умолчанию — английские тексты ADR-083 (решение 9). */
export const COMMENT_REACTIONS_LABELS_EN: CommentReactionsLabels = {
  group: 'Reactions',
  add: 'Add reaction',
  reactions: COMMENT_REACTION_LABELS_EN,
  more: (count) => `Show ${count} more reactions`,
  chip: (label, count, mine) => `${label}: ${count}${mine ? ', including you' : ''}`,
  who: whoEn,
  whoAll: whoAllEn,
  whoDialog: 'Reactions to the message',
  loading: 'Loading…',
  close: 'Close',
  expand: 'Expand',
  collapse: 'Collapse',
};

/** Подписи потребителя поверх английских; подписи кодов — тоже по одной. */
export const resolveCommentReactionsLabels = (
  labels: Partial<Omit<CommentReactionsLabels, 'reactions'>> & {
    reactions?: Partial<Record<CommentReactionCode, string>>;
  } = {},
): CommentReactionsLabels => ({
  ...COMMENT_REACTIONS_LABELS_EN,
  ...labels,
  // Своя подпись листа «кто» — иначе имя ряда потребителя, а не английское по умолчанию.
  whoDialog: labels.whoDialog ?? labels.group ?? COMMENT_REACTIONS_LABELS_EN.whoDialog,
  reactions: { ...COMMENT_REACTIONS_LABELS_EN.reactions, ...labels.reactions },
});

/**
 * Куда встать фокусу в сетке меню по клавише (NF-22.1): ← → — по строке, через
 * край строки — на соседнюю, ↑ ↓ — на ту же клетку соседней строки (у края
 * сетки остаётся на месте), Home / End — первая и последняя клетка. Другая
 * клавиша — `null`: её сетка не берёт.
 */
export const resolveReactionGridTarget = (
  index: number,
  key: string,
  total: number,
  columns: number,
): number | null => {
  const last = total - 1;
  switch (key) {
    case 'ArrowRight':
      return index >= last ? 0 : index + 1;
    case 'ArrowLeft':
      return index <= 0 ? last : index - 1;
    case 'ArrowDown':
      return index + columns <= last ? index + columns : index;
    case 'ArrowUp':
      return index - columns >= 0 ? index - columns : index;
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return null;
  }
};
