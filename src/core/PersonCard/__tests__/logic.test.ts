import { describe, expect, it } from 'vitest';
import { resolvePersonCardView } from '../logic';

const FACTS = [
  { key: 'email', value: 'd.sokolova@example.com' },
  { key: 'department', value: '' },
  { key: 'role', value: 'Администратор' },
  { key: 'joined', value: undefined },
] as const;

/** Карточка человека (ADR-074, решение 9). */
describe('resolvePersonCardView', () => {
  it('keeps only the facts with a value, in order', () => {
    const view = resolvePersonCardView({ facts: FACTS, hasBlocks: true });

    expect(view.showCard).toBe(true);
    expect(view.facts.map((fact) => fact.key)).toStrictEqual(['email', 'role']);
    expect(view.showBlocks).toBe(true);
  });

  it('shows placeholders without facts and blocks while loading', () => {
    expect(
      resolvePersonCardView({ status: 'loading', facts: FACTS, hasBlocks: true }),
    ).toMatchObject({ showCard: true, loading: true, facts: [], showBlocks: false });
  });

  it.each(['former', 'error'] as const)('hands %s over to the drawer state', (status) => {
    expect(resolvePersonCardView({ status, facts: FACTS, hasBlocks: true })).toMatchObject({
      showCard: false,
      stateKind: status,
      facts: [],
      showBlocks: false,
    });
  });
});
