import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOPBAR_EVENT, type TopbarEventDetail } from '../model/events';
import { clearTopbarCrumbs, setTopbarCrumbs } from '../utils/setTopbarCrumbs';

/** Крошки топбара от ремоута (ADR-070, AMBT-129): кит отправляет, хост проверяет. */
describe('topbar crumbs dispatcher', () => {
  const listener = vi.fn();
  window.addEventListener(TOPBAR_EVENT, listener);
  afterEach(() => listener.mockClear());

  const lastDetail = (): TopbarEventDetail =>
    (listener.mock.calls.at(-1)?.[0] as CustomEvent<TopbarEventDetail> | undefined)
      ?.detail as TopbarEventDetail;

  it('sends the whole tail of a product on window', () => {
    setTopbarCrumbs('wiki', [{ label: 'Разработка', to: '/wiki/s/12' }, { label: 'svc-tracker' }]);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toBeInstanceOf(CustomEvent);
    expect(lastDetail()).toStrictEqual({
      product: 'wiki',
      crumbs: [{ label: 'Разработка', to: '/wiki/s/12' }, { label: 'svc-tracker' }],
    });
  });

  // Хост хранит хвост как состояние: мутация массива ремоутом после вызова не
  // должна менять уже показанный путь.
  it('copies the crumbs it sends', () => {
    const crumbs = [{ label: 'Разработка' }];
    setTopbarCrumbs('wiki', crumbs);
    crumbs[0] = { label: 'Подменено' };

    expect(lastDetail().crumbs).toStrictEqual([{ label: 'Разработка' }]);
  });

  it('clears the tail with an empty list', () => {
    clearTopbarCrumbs('wiki');

    expect(lastDetail()).toStrictEqual({ product: 'wiki', crumbs: [] });
  });

  // Подпись экрана для заголовка вкладки (ADR-070, решения 1 и 5, AMBT-310).
  it('sends the screen title next to the tail', () => {
    setTopbarCrumbs('wiki', [{ label: 'Разработка', to: '/wiki/s/12' }], { title: 'Онбординг' });

    expect(lastDetail()).toStrictEqual({
      product: 'wiki',
      crumbs: [{ label: 'Разработка', to: '/wiki/s/12' }],
      title: 'Онбординг',
    });
  });

  // Экран без крошек после раздела: настройки вики, общий поиск.
  it('sends a title with an empty tail', () => {
    setTopbarCrumbs('wiki', [], { title: 'Настройки вики' });

    expect(lastDetail()).toStrictEqual({ product: 'wiki', crumbs: [], title: 'Настройки вики' });
  });

  it.each([
    ['no options', undefined],
    ['options without title', {}],
    ['an empty title', { title: '' }],
    ['a blank title', { title: '   ' }],
    ['a non-string title', { title: 42 as unknown as string }],
  ])('omits title for %s', (_name, options) => {
    setTopbarCrumbs('wiki', [{ label: 'Разработка' }], options);

    expect(lastDetail()).toStrictEqual({ product: 'wiki', crumbs: [{ label: 'Разработка' }] });
    expect(Object.hasOwn(lastDetail(), 'title')).toBe(false);
  });

  // Сброс хвоста сбрасывает и подпись: хост хранит их вместе.
  it('clears without a title', () => {
    setTopbarCrumbs('wiki', [{ label: 'Разработка' }], { title: 'Онбординг' });
    clearTopbarCrumbs('wiki');

    expect(Object.hasOwn(lastDetail(), 'title')).toBe(false);
  });
});
