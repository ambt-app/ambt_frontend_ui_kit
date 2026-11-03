import { describe, expect, it } from 'vitest';
import { resolvePersonCardView } from '../logic';

const FACTS = [
  { key: 'email', value: 'd.sokolova@taiga.team' },
  { key: 'role', value: 'Участник' },
  { key: 'department', value: '' },
  { key: 'joined', value: undefined },
] as const;

/** Карточка человека (K-40, NF-16). */
describe('resolvePersonCardView', () => {
  it('keeps only the facts with a value, in the frame order', () => {
    const view = resolvePersonCardView({ facts: FACTS, hasBlocks: true });

    expect(view).toMatchObject({
      showCard: true,
      stateKind: null,
      former: false,
      showBlocks: true,
    });
    expect(view.facts.map((fact) => fact.key)).toStrictEqual(['email', 'role']);
  });

  it('shows a former member without facts and blocks', () => {
    expect(
      resolvePersonCardView({ status: 'former', facts: FACTS, hasBlocks: true }),
    ).toMatchObject({
      showCard: true,
      former: true,
      facts: [],
      showBlocks: false,
    });
  });

  it.each(['loading', 'noAccess', 'error'] as const)(
    'hands %s over to the drawer state',
    (status) => {
      expect(resolvePersonCardView({ status, facts: FACTS, hasBlocks: true })).toMatchObject({
        showCard: false,
        stateKind: status,
      });
    },
  );
});
