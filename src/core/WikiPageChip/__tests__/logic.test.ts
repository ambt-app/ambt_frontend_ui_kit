import { describe, expect, it } from 'vitest';
import { wikiPageChipClassNames } from '../classNames';
import { resolveWikiPageChipLabel, resolveWikiPageChipView } from '../logic';

/** Чип страницы вики в задаче (ADR-074, решения 5–6). */
describe('resolveWikiPageChipView', () => {
  it('shows the page icon, the title and the space of an available page', () => {
    const view = resolveWikiPageChipView({ hasSpace: true, className: 'extra' });

    expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} extra`);
    expect(view).toMatchObject({
      icon: 'page',
      showPlaceholder: false,
      showTitle: true,
      showSpace: true,
      showState: false,
    });
  });

  it('hides the space when it is unknown', () => {
    expect(resolveWikiPageChipView({ hasSpace: false }).showSpace).toBe(false);
  });

  it.each([
    ['noAccess', wikiPageChipClassNames.noAccess, 'lock'],
    ['deleted', wikiPageChipClassNames.deleted, 'trash'],
  ] as const)(
    'draws %s without the title, the space and the trash mark',
    (unavailable, className, icon) => {
      const view = resolveWikiPageChipView({
        unavailable,
        trashed: true,
        loading: true,
        hasSpace: true,
      });

      expect(view.rootClassName).toBe(`${wikiPageChipClassNames.root} ${className}`);
      expect(view).toMatchObject({
        icon,
        showPlaceholder: false,
        showTitle: false,
        showSpace: false,
        showState: true,
      });
    },
  );

  it('keeps the title of a trashed page and adds the mark', () => {
    const view = resolveWikiPageChipView({ trashed: true, hasSpace: true });

    expect(view.rootClassName).toBe(
      `${wikiPageChipClassNames.root} ${wikiPageChipClassNames.trashed}`,
    );
    expect(view).toMatchObject({ icon: 'page', showTitle: true, showSpace: true, showState: true });
  });

  it('shows only the placeholder while loading', () => {
    expect(resolveWikiPageChipView({ loading: true, trashed: true, hasSpace: true })).toMatchObject(
      {
        rootClassName: wikiPageChipClassNames.root,
        showPlaceholder: true,
        showTitle: false,
        showSpace: false,
        showState: false,
      },
    );
  });
});

describe('resolveWikiPageChipLabel', () => {
  it('reads the title, the space and the trash mark', () => {
    expect(resolveWikiPageChipLabel({ title: 'Регламент релиза', space: 'Разработка' })).toBe(
      'Регламент релиза · Разработка',
    );
    expect(
      resolveWikiPageChipLabel({ title: 'Черновик', space: 'Разработка', stateLabel: 'в корзине' }),
    ).toBe('Черновик · Разработка · в корзине');
  });

  it('never reads the title of an unavailable page', () => {
    expect(
      resolveWikiPageChipLabel({
        title: 'Секрет',
        space: 'Закрытое',
        unavailable: 'noAccess',
        stateLabel: 'Нет доступа',
      }),
    ).toBe('Нет доступа');
  });
});
