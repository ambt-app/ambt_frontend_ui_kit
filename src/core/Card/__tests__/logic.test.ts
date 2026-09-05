import { describe, expect, it } from 'vitest';
import { cardClassNames } from '../classNames';
import { resolveCardView } from '../logic';

describe('resolveCardView', () => {
  it('defaults to the root class without sections', () => {
    const view = resolveCardView({});

    expect(view.className).toBe(cardClassNames.root);
    expect(view.showHeader).toBe(false);
    expect(view.showTitle).toBe(false);
    expect(view.showActions).toBe(false);
    expect(view.showContent).toBe(false);
    expect(view.titleTag).toBe('p');
  });

  it('appends the consumer className last', () => {
    const view = resolveCardView({ className: 'dashboard-card' });

    expect(view.className).toBe(`${cardClassNames.root} dashboard-card`);
  });

  it('shows title and content when present', () => {
    const view = resolveCardView({ hasTitle: true, hasContent: true });

    expect(view.showHeader).toBe(true);
    expect(view.showTitle).toBe(true);
    expect(view.showActions).toBe(false);
    expect(view.showContent).toBe(true);
  });

  it('shows only the title when content is absent', () => {
    const view = resolveCardView({ hasTitle: true });

    expect(view.showHeader).toBe(true);
    expect(view.showTitle).toBe(true);
    expect(view.showContent).toBe(false);
  });

  it('shows only content when title is absent', () => {
    const view = resolveCardView({ hasContent: true });

    expect(view.showHeader).toBe(false);
    expect(view.showTitle).toBe(false);
    expect(view.showContent).toBe(true);
  });

  it('shows the header when only actions are present', () => {
    const view = resolveCardView({ hasActions: true });

    expect(view.showHeader).toBe(true);
    expect(view.showTitle).toBe(false);
    expect(view.showActions).toBe(true);
  });

  it('adds the interactive modifier only when asked', () => {
    expect(resolveCardView({}).className).toBe(cardClassNames.root);
    expect(resolveCardView({ interactive: true }).className).toBe(
      `${cardClassNames.root} ${cardClassNames.interactive}`,
    );
  });

  it('adds the compact modifier only when asked', () => {
    expect(resolveCardView({}).className).toBe(cardClassNames.root);
    expect(resolveCardView({ compact: true }).className).toBe(
      `${cardClassNames.root} ${cardClassNames.compact}`,
    );
  });

  // Оси независимы: карточка задачи и плотная, и интерактивная одновременно.
  it('combines the interactive and compact axes', () => {
    expect(resolveCardView({ interactive: true, compact: true }).className).toBe(
      `${cardClassNames.root} ${cardClassNames.interactive} ${cardClassNames.compact}`,
    );
  });

  // Порядок важен не косметически: класс потребителя перекрывает классы кита
  // только стоя последним.
  it('keeps the consumer className last after every axis', () => {
    const view = resolveCardView({ interactive: true, compact: true, className: 'board-card' });

    expect(view.className).toBe(
      `${cardClassNames.root} ${cardClassNames.interactive} ${cardClassNames.compact} board-card`,
    );
  });

  it('uses titleAs for the title tag and defaults to p', () => {
    expect(resolveCardView({ hasTitle: true, titleAs: 'div' }).titleTag).toBe('div');
    expect(resolveCardView({ hasTitle: true }).titleTag).toBe('p');
  });
});
