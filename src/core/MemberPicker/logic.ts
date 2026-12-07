import type { MemberCandidate, MemberPickerItem } from './model/types';

/**
 * Выдача пикера (WK-28.5, NF-31.3): отделы первыми, затем люди. С группами —
 * заголовок «Отделы» и «Люди» перед каждой непустой группой; без них — тот же
 * порядок одним списком, как прежний пикер вики.
 */
export const groupMemberCandidates = (
  candidates: readonly MemberCandidate[],
  grouped: boolean,
): MemberPickerItem[] => {
  const items: MemberPickerItem[] = [];
  for (const kind of ['department', 'user'] as const) {
    const part = candidates.filter((candidate) => candidate.kind === kind);
    if (part.length === 0) {
      continue;
    }
    if (grouped) {
      items.push({ type: 'group', kind });
    }
    for (const candidate of part) {
      items.push({ type: 'candidate', candidate });
    }
  }
  return items;
};

/**
 * Инициалы по имени: «Д. Соколова» → «ДС». Имени нет и вместо него почта —
 * одна буква её локальной части: «anna@x.io» → «A» (как `initialsOf` вики).
 */
export const memberInitials = (name: string): string =>
  name.includes('@')
    ? (Array.from(name.trim())[0]?.toUpperCase() ?? '')
    : name
        .split(/[\s.]+/u)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => Array.from(part)[0]?.toUpperCase() ?? '')
        .join('');

/** Следующий выбираемый пункт по стрелке: уже добавленные пропускаются, края — по кругу. */
export const nextMemberOption = (
  candidates: readonly MemberCandidate[],
  from: number,
  step: 1 | -1,
): number => {
  const count = candidates.length;
  if (count === 0) {
    return -1;
  }
  let at = from;
  for (let i = 0; i < count; i += 1) {
    at = (at + step + count) % count;
    if (!candidates[at]?.added) {
      return at;
    }
  }
  return -1;
};
