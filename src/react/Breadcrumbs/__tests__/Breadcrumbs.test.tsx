import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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
