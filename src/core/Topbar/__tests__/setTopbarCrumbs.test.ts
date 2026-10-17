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
});
