import { describe, expect, it } from 'vitest';
import { wikiPageChipClassNames } from '../classNames';
import { resolveWikiPageChipNote, resolveWikiPageChipView } from '../logic';

const LABELS = {
  noAccess: 'нет доступа',
  deleted: 'удалена',
  trashed: 'в корзине',
  archived: 'в архиве',
};

/** Чип страницы вики (K-38, PageChip). */
describe('resolveWikiPageChipView', () => {
  it('links an available page with the page icon', () => {
    const view = resolveWikiPageChipView({ className: 'extra' });

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} extra`);
    expect(view).toMatchObject({ icon: 'page', interactive: true, showNumber: false });
  });

  it.each([
    ['trashed', { trashed: true }],
    ['archived', { archived: true }],
  ] as const)('keeps the link of a %s page and dashes it', (_name, input) => {
    const view = resolveWikiPageChipView(input);

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} ${wikiPageChipClassNames.off}`);
    expect(view).toMatchObject({ icon: 'page', interactive: true, showNumber: false });
  });

  it.each([
    ['noAccess', 'lock'],
    ['deleted', 'deleted'],
  ] as const)('shows a %s page by its number without a link', (unavailable, icon) => {
    const view = resolveWikiPageChipView({ unavailable, trashed: true });

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} ${wikiPageChipClassNames.off}`);
    expect(view).toMatchObject({ icon, interactive: false, showNumber: true });
  });
});

describe('resolveWikiPageChipNote', () => {
  it.each([
    [{ space: 'Разработка' }, 'Разработка'],
    [{ space: 'Разработка', trashed: true }, 'в корзине'],
    [{ space: 'Разработка', archived: true }, 'Разработка · в архиве'],
    [{ space: 'Закрытое', unavailable: 'noAccess' as const }, 'нет доступа'],
    [{ space: 'Закрытое', unavailable: 'deleted' as const }, 'удалена'],
    [{}, ''],
  ])('%j → %s', (input, expected) => {
    expect(resolveWikiPageChipNote({ ...input, labels: LABELS })).toBe(expected);
  });
});

describe('resolveWikiPageChipView — size', () => {
  it('adds the compact class before the state', () => {
    expect(
      resolveWikiPageChipView({ size: 'compact', unavailable: 'noAccess' }).rootClassName,
    ).toBe(
      `${wikiPageChipClassNames.root} ${wikiPageChipClassNames.compact} ${wikiPageChipClassNames.off}`,
    );
  });
});
