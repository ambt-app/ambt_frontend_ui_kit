import { describe, expect, it } from 'vitest';
import { wikiPageChipClassNames } from '../classNames';
import { resolveWikiPageChipLabel, resolveWikiPageChipView } from '../logic';

/** Чип страницы вики в задаче (AMBT-171). */
describe('resolveWikiPageChipView', () => {
  it('shows the page icon, the title and the space of an available page', () => {
    const view = resolveWikiPageChipView({ hasSpace: true, className: 'extra' });

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} extra`);
    expect(view).toMatchObject({
      icon: 'page',
      showTitle: true,
      showSpace: true,
      showState: false,
    });
  });

  it('hides the space when it is unknown', () => {
    expect(resolveWikiPageChipView({ hasSpace: false }).showSpace).toBe(false);
  });

  it.each([
    ['denied', wikiPageChipClassNames.denied, 'lock'],
    ['deleted', wikiPageChipClassNames.deleted, 'trash'],
  ] as const)('draws %s without the title and the space', (unavailable, className, icon) => {
    const view = resolveWikiPageChipView({ unavailable, hasSpace: true });

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} ${className}`);
    expect(view).toMatchObject({ icon, showTitle: false, showSpace: false, showState: true });
  });
});

describe('resolveWikiPageChipLabel', () => {
  it('reads the title and the space', () => {
    expect(resolveWikiPageChipLabel({ title: 'Регламент релиза', space: 'Разработка' })).toBe(
      'Регламент релиза · Разработка',
    );
  });

  it('never reads the title of an unavailable page', () => {
    expect(
      resolveWikiPageChipLabel({
        title: 'Секрет',
        space: 'Закрытое',
        unavailable: 'denied',
        unavailableLabel: 'Нет доступа',
      }),
    ).toBe('Нет доступа');
  });
});
