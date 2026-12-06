import { describe, expect, it } from 'vitest';
import { groupMemberCandidates, memberInitials, nextMemberOption } from '../logic';
import type { MemberCandidate } from '../model/types';

const person = (id: string, added = false): MemberCandidate => ({
  kind: 'user',
  id,
  name: id,
  added,
});
const dept = (id: string, added = false): MemberCandidate => ({
  kind: 'department',
  id,
  name: id,
  added,
});

describe('MemberPicker core', () => {
  it('puts departments first, with group headers only when grouped', () => {
    const list = [person('a'), dept('d'), person('b')];
    expect(groupMemberCandidates(list, false).map((i) => i.type)).toEqual([
      'candidate',
      'candidate',
      'candidate',
    ]);
    const grouped = groupMemberCandidates(list, true);
    expect(grouped[0]).toEqual({ type: 'group', kind: 'department' });
    expect(grouped[2]).toEqual({ type: 'group', kind: 'user' });
    expect(groupMemberCandidates([person('a')], true)[0]).toEqual({ type: 'group', kind: 'user' });
  });

  it('skips added candidates with arrows and wraps around', () => {
    const list = [dept('x', true), dept('y'), person('z', true), person('w')];
    expect(nextMemberOption(list, -1, 1)).toBe(1);
    expect(nextMemberOption(list, 1, 1)).toBe(3);
    expect(nextMemberOption(list, 3, 1)).toBe(1);
    expect(nextMemberOption(list, 1, -1)).toBe(3);
    expect(nextMemberOption([person('a', true)], -1, 1)).toBe(-1);
    expect(nextMemberOption([], -1, 1)).toBe(-1);
  });

  it('makes initials from a name', () => {
    expect(memberInitials('Д. Соколова')).toBe('ДС');
    expect(memberInitials('anna')).toBe('A');
    // Имени нет — почта: одна буква локальной части, как `initialsOf` вики.
    expect(memberInitials('thekindone92@gmail.com')).toBe('T');
  });
});
