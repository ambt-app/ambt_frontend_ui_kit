import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { drawerClassNames } from '../../../core';
import { Drawer } from '../Drawer';
import { DrawerContent } from '../DrawerContent';

/**
 * Раскладка шторки без слоя (ADR-074, решение 3): экспоз продукта кладёт её в
 * панель `flush` шторки хоста.
 */
describe('DrawerContent (react)', () => {
  it('lays out the header, the body, the dock and the footer of a drawer', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(
      <DrawerContent
        title="Починить импорт CSV"
        subtitle="Разработка"
        overline={<span>DEV-14</span>}
        closeLabel="Закрыть"
        onClose={onClose}
        dock={<textarea aria-label="Комментарий" />}
        actionsStart={<button type="button">В архив</button>}
        actions={<button type="button">Сохранить</button>}
      >
        <p>Описание</p>
      </DrawerContent>,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(drawerClassNames.content);
    expect(Array.from(root.children).map((child) => child.className)).toStrictEqual([
      `${drawerClassNames.header} ${drawerClassNames.headerOverline}`,
      drawerClassNames.body,
      drawerClassNames.dock,
      drawerClassNames.actions,
    ]);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Починить импорт CSV' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Закрыть/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('names the flush panel around it by the given title id', () => {
    render(
      <Drawer open flush title="Задача" closeLabel="Закрыть" onClose={vi.fn()}>
        <DrawerContent
          title="Починить импорт CSV"
          titleId="task-title"
          closeLabel="Закрыть"
          onClose={vi.fn()}
        >
          Описание
        </DrawerContent>
      </Drawer>,
    );

    expect(document.getElementById('task-title')).toHaveTextContent('Починить импорт CSV');
    const panel = screen.getByRole('dialog', { name: 'Задача' });
    expect(panel).toHaveClass(drawerClassNames.panelFlush);
    expect(panel.firstElementChild).toHaveClass(drawerClassNames.content);
  });

  // NF-07.4: с полосой в панели `flush` слой поднимает сама раскладка — шторка
  // вокруг о полосе не знает.
  it('lifts the drawer layer over the keyboard when it has a dock inside a flush panel', () => {
    const listeners = new Map<string, () => void>();
    const viewport = {
      height: 500,
      offsetTop: 0,
      addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    try {
      const { unmount } = render(
        <Drawer open flush title="Задача" closeLabel="Закрыть" onClose={vi.fn()}>
          <DrawerContent
            title="Задача"
            closeLabel="Закрыть"
            onClose={vi.fn()}
            dock={<textarea aria-label="Комментарий" />}
          >
            Описание
          </DrawerContent>
        </Drawer>,
      );

      expect(listeners.has('resize')).toBe(true);
      unmount();
      expect(listeners.has('resize')).toBe(false);
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
    }
  });
});
