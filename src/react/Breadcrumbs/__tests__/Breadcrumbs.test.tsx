import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { breadcrumbsClassNames } from '../../../core';
import { Breadcrumbs } from '../Breadcrumbs';
import type { BreadcrumbItem } from '../model/types';

const PATH: BreadcrumbItem[] = [
  { id: 's', label: 'Разработка', href: '/wiki/s/dev' },
  { id: 'p1', label: 'Архитектура', href: '/wiki/p/12' },
  { id: 'p2', label: 'Сервисы', href: '/wiki/p/31' },
  { id: 'p3', label: 'svc-tracker' },
];

const renderCrumbs = (props: Partial<Parameters<typeof Breadcrumbs>[0]> = {}) =>
  render(
    <Breadcrumbs
      items={PATH}
      label="Путь к странице"
      moreLabel="Показать весь путь"
      menuLabel="Скрытая часть пути"
      onNavigate={() => undefined}
      collapse="never"
      {...props}
    />,
  );

describe('Breadcrumbs (react)', () => {
  it('lists the ancestors as links and marks the current page', () => {
    renderCrumbs();

    const nav = screen.getByRole('navigation', { name: 'Путь к странице' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(4);
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Разработка', 'Архитектура', 'Сервисы']);
    const current = within(nav).getByText('svc-tracker');
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current.tagName).toBe('SPAN');
    // Разделители скрыты от скринридера.
    expect(
      nav.querySelectorAll(`.${breadcrumbsClassNames.separator}[aria-hidden="true"]`),
    ).toHaveLength(3);
  });

  // Обычное нажатие — роутер потребителя; с модификатором — браузер по href.
  it('navigates on a plain press and leaves a modified one to the browser', () => {
    const onNavigate = vi.fn();
    renderCrumbs({ onNavigate });
    const link = screen.getByRole('link', { name: 'Архитектура' });

    expect(fireEvent.click(link)).toBe(false);
    expect(onNavigate).toHaveBeenCalledWith('p1');

    // Нажатие с модификатором крошки не гасят — его подхватит браузер. Сам переход
    // гасит слушатель документа: в jsdom его не исполнить.
    onNavigate.mockClear();
    let leftToBrowser = false;
    const browser = (event: MouseEvent): void => {
      leftToBrowser = !event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', browser);
    fireEvent.click(link, { metaKey: true });
    document.removeEventListener('click', browser);
    expect(leftToBrowser).toBe(true);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  // WK-05.2…05.3: «…» открывает меню скрытых страниц.
  it('folds the middle and opens the hidden pages from «…»', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderCrumbs({ collapse: 'always', onNavigate });

    expect(screen.queryByRole('link', { name: 'Архитектура' })).toBeNull();
    const more = screen.getByRole('button', { name: 'Показать весь путь' });
    expect(more).toHaveAttribute('aria-haspopup', 'menu');
    expect(more).toHaveAttribute('aria-expanded', 'false');

    await user.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(more).toHaveClass(breadcrumbsClassNames.moreOpen);
    const menu = screen.getByRole('menu', { name: 'Скрытая часть пути' });

    await user.click(within(menu).getByRole('menuitem', { name: 'Архитектура' }));
    expect(onNavigate).toHaveBeenCalledWith('p1');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('keeps a path of three whole even when folding', () => {
    render(
      <Breadcrumbs
        items={PATH.slice(1)}
        label="Путь к странице"
        onNavigate={() => undefined}
        collapse="always"
      />,
    );

    expect(screen.queryByRole('button', { name: 'Show the full path' })).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});

/**
 * WK-05: «Не помещается в строку — середина сворачивается»; правило не про
 * ширину окна (AMBT-105). jsdom раскладку не считает: ширины строки и списка
 * подставлены — 200 на сегмент, строка `navWidth`.
 */
describe('Breadcrumbs overflow (react)', () => {
  const DEEP: BreadcrumbItem[] = [
    { id: 'l1', label: 'Уровень 1', href: '/wiki/p/39' },
    { id: 'l2', label: 'Уровень 2', href: '/wiki/p/40' },
    { id: 'l3', label: 'Уровень 3', href: '/wiki/p/41' },
    { id: 'l4', label: 'Уровень 4', href: '/wiki/p/42' },
    { id: 'l5', label: 'Уровень 5', href: '/wiki/p/43' },
    { id: 'l6', label: 'Уровень 6' },
  ];
  let navWidth = 0;
  const observers = new Set<() => void>();
  const resize = (width: number): void => {
    navWidth = width;
    act(() => {
      for (const callback of observers) {
        callback();
      }
    });
  };

  beforeEach(() => {
    navWidth = 1000;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.tagName === 'NAV' ? navWidth : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.tagName === 'OL' ? this.children.length * 200 : 0;
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly callback: () => void;
        constructor(callback: () => void) {
          this.callback = callback;
        }
        observe(): void {
          observers.add(this.callback);
        }
        disconnect(): void {
          observers.delete(this.callback);
        }
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    observers.clear();
  });

  const renderDeep = (props: Partial<Parameters<typeof Breadcrumbs>[0]> = {}) =>
    render(
      <Breadcrumbs
        items={DEEP}
        label="Путь к странице"
        moreLabel="Показать весь путь"
        onNavigate={() => undefined}
        {...props}
      />,
    );

  it('folds the middle of a path that does not fit the line', () => {
    renderDeep();

    expect(screen.getByRole('button', { name: 'Показать весь путь' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('keeps a path that fits whole', () => {
    navWidth = 1400;
    renderDeep();

    expect(screen.queryByRole('button', { name: 'Показать весь путь' })).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  // Место появилось — путь разворачивается; снова тесно — сворачивается.
  it('follows the width of the line both ways', () => {
    renderDeep();

    resize(1300);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);

    resize(900);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  // Другой путь мерится заново, с середины во всю длину.
  it('measures a new path from scratch', () => {
    const { rerender } = renderDeep();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);

    rerender(
      <Breadcrumbs
        items={DEEP.slice(2)}
        label="Путь к странице"
        moreLabel="Показать весь путь"
        onNavigate={() => undefined}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'Показать весь путь' })).toBeNull();
  });

  // Нулевое правое поле стоит на последнем элементе последнего пункта (стили):
  // строку и целиком, и свёрнутой обязана заканчивать текущая, а не разделитель
  // или «…» — иначе выступ в 4 вернулся бы (AMBT-105).
  it('ends the line with the current segment whole and folded', () => {
    const lastSegment = () => screen.getAllByRole('listitem').at(-1)?.lastElementChild;

    renderDeep();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(lastSegment()).toHaveClass(breadcrumbsClassNames.current);
    expect(lastSegment()).toHaveAttribute('aria-current', 'page');

    resize(1300);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(lastSegment()).toHaveClass(breadcrumbsClassNames.current);
  });

  it('leaves the path whole with collapse never', () => {
    renderDeep({ collapse: 'never' });

    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });
});
