import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { drawerClassNames } from '../../../core/Drawer';
import { Drawer } from '../Drawer';

const renderDrawer = (open: boolean, onClose = vi.fn()) => {
  const view = render(
    <Drawer open={open} title="Организация" closeLabel="Закрыть" onClose={onClose}>
      <p>Содержимое</p>
    </Drawer>,
  );
  return { ...view, onClose };
};

describe('Drawer (react)', () => {
  it('renders the panel and its content when open', () => {
    renderDrawer(true);

    expect(screen.getByRole('heading', { name: 'Организация' })).toBeInTheDocument();
    expect(screen.getByText('Содержимое')).toBeInTheDocument();
  });

  // Слой `fixed` перехватывает щелчки по всей странице, поэтому закрытая шторка
  // обязана исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    const { container } = renderDrawer(false);

    expect(container.firstChild).toBeNull();
  });

  // НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
  // закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
  // модальным диалогом, селектор находил бы её.
  it('is not built on a native dialog', () => {
    const { container } = renderDrawer(true);

    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector(`.${drawerClassNames.layer}`)).toBeInTheDocument();
  });

  it('names the panel by its heading', () => {
    const { container } = renderDrawer(true);
    const panel = container.querySelector(`.${drawerClassNames.panel}`);
    const heading = screen.getByRole('heading', { name: 'Организация' });

    expect(panel).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('asks to close from the header button', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.click(screen.getByRole('button', { name: /Закрыть/ }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('asks to close on a backdrop click', async () => {
    const onClose = vi.fn();
    const { container } = renderDrawer(true, onClose);

    await userEvent.click(container.querySelector(`.${drawerClassNames.layer}`) as HTMLElement);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Щелчок внутри панели — не по затемнению: без проверки цели любая правка
  // внутри шторки закрывала бы её.
  it('keeps open on a click inside the panel', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.click(screen.getByText('Содержимое'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks to close on Escape', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Фокус уходит на саму панель, а не на первый орган управления: элемент при
  // программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при
  // каждом открытии мышью.
  it('moves the focus onto the panel', () => {
    const { container } = renderDrawer(true);

    expect(container.querySelector(`.${drawerClassNames.panel}`)).toHaveFocus();
  });

  it('shows the subtitle only when it is given', () => {
    const { container, rerender } = renderDrawer(true);
    expect(container.querySelector(`.${drawerClassNames.subtitle}`)).toBeNull();

    rerender(
      <Drawer
        open
        title="Организация"
        subtitle="Организация · 12 человек"
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByText('Организация · 12 человек')).toBeInTheDocument();
  });

  // Слот, а не строка: у карточки задачи здесь ключ, копия ссылки и селект
  // колонки — то есть интерактивные органы управления.
  it('renders the overline slot above the title', () => {
    render(
      <Drawer
        open
        title="Починить импорт CSV"
        overline={<button type="button">DEV-14</button>}
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByRole('button', { name: 'DEV-14' })).toBeInTheDocument();
  });

  it('renders the actions footer only when given', () => {
    render(
      <Drawer
        open
        title="Починить импорт CSV"
        closeLabel="Закрыть"
        actions={<button type="button">Сохранить</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeInTheDocument();
  });
});
