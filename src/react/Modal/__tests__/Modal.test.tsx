import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { modalClassNames } from '../../../core/Modal';
import { Modal } from '../Modal';

const renderModal = (open: boolean, onClose = vi.fn()) => {
  const view = render(
    <Modal open={open} title="Окно" closeLabel="Закрыть" onClose={onClose}>
      <p>Содержимое</p>
    </Modal>,
  );
  return { ...view, onClose };
};

describe('Modal (react)', () => {
  it('opens the native dialog when asked', () => {
    renderModal(true);

    const dialog = screen.getByRole('dialog', { hidden: true });
    expect(dialog.tagName).toBe('DIALOG');
    expect((dialog as HTMLDialogElement).open).toBe(true);
    expect(screen.getByText('Содержимое')).toBeInTheDocument();
  });

  it('keeps the dialog closed while open is false', () => {
    const { container } = renderModal(false);

    expect(container.querySelector('dialog')?.open).toBe(false);
  });

  it('asks to close from the header button', async () => {
    const { onClose } = renderModal(true);

    await userEvent.click(screen.getByRole('button', { name: 'Закрыть' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Esc закрывает диалог силами платформы, и состояние снаружи обязано об этом
  // узнать: без синхронизации повторное открытие не сработает. Нажатие тут не
  // сыграть — jsdom закрытие по Esc не реализует, — поэтому шлём ровно то
  // событие, которым платформа об этом и сообщает.
  // Ручка — единственный орган листа: жестом её тянут, нажатием переключают
  // положение, и этот путь обязан быть доступен с клавиатуры.
  it('switches the sheet detent from the handle', async () => {
    const user = userEvent.setup();
    const { container } = renderModal(true);
    const handle = container.querySelector(`.${modalClassNames.grabber}`) as HTMLButtonElement;

    expect(handle.tagName).toBe('BUTTON');
    expect(handle.getAttribute('aria-expanded')).toBe('false');
    expect(handle.getAttribute('aria-label')).toBe('Развернуть');

    // Указателем ручка только тянется: нажатие пальцем положение не меняет.
    await user.click(handle);

    expect(handle.getAttribute('aria-expanded')).toBe('false');

    handle.focus();
    await user.keyboard('{Enter}');

    expect(handle.getAttribute('aria-expanded')).toBe('true');
    expect(handle.getAttribute('aria-label')).toBe('Свернуть');
    expect(container.querySelector('dialog')?.className).toContain(modalClassNames.expanded);

    await user.keyboard('{Enter}');

    expect(container.querySelector('dialog')?.className).not.toContain(modalClassNames.expanded);
  });

  // Вторая строка шапки: чей это диалог. Без пропа её быть не должно вовсе.
  it('shows the subtitle only when it is given', () => {
    const { container, unmount } = renderModal(true);
    expect(container.querySelector(`.${modalClassNames.subtitle}`)).toBeNull();
    unmount();

    render(
      <Modal open title="Окно" subtitle="a@test.test" closeLabel="Закрыть" onClose={vi.fn()}>
        <p>Содержимое</p>
      </Modal>,
    );

    const subtitle = screen.getByText('a@test.test');
    expect(subtitle).toBeInTheDocument();
    // Подзаголовок описывает диалог: без связки скринридер объявил бы одно имя.
    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute(
      'aria-describedby',
      subtitle.id,
    );
  });

  it('keeps the dialog undescribed when there is no subtitle', () => {
    const { container } = renderModal(true);

    expect(container.querySelector('dialog')?.getAttribute('aria-describedby')).toBeNull();
  });

  it('appends the subtitle to a consumer-supplied description', () => {
    const { container } = render(
      <Modal
        open
        title="Окно"
        subtitle="mail@ambt.app"
        closeLabel="Закрыть"
        aria-describedby="consumer-desc"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );

    const dialog = container.querySelector('dialog');
    const ids = dialog?.getAttribute('aria-describedby')?.split(' ') ?? [];

    expect(ids[0]).toBe('consumer-desc');
    expect(ids[1]).toBe(container.querySelector('.ambt-modal__subtitle')?.id);
  });

  // Без подзаголовка атрибут вообще не наш: потребитель мог связать своё
  // описание, и затирать его значением `undefined` компонент не вправе.
  it('leaves a consumer-supplied description alone', () => {
    const { container } = render(
      <Modal
        open
        title="Окно"
        closeLabel="Закрыть"
        aria-describedby="consumer-desc"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );

    expect(container.querySelector('dialog')?.getAttribute('aria-describedby')).toBe(
      'consumer-desc',
    );
  });

  it('asks to close when the platform cancels', () => {
    const { container, onClose } = renderModal(true);

    container
      .querySelector('dialog')
      ?.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Подложка у `<dialog>` — его собственный `::backdrop`, и клик по ней приходит
  // на сам диалог. Клик по содержимому закрывать не должен.
  it('closes on a backdrop click and ignores clicks inside', async () => {
    const { container, onClose } = renderModal(true);

    await userEvent.click(container.querySelector('dialog') as HTMLDialogElement);
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByText('Содержимое'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Выделение текста в форме с отпусканием кнопки над затемнением: браузер шлёт
  // `click` ближайшему общему предку, то есть самому диалогу. Закрывать по нему
  // значило бы терять набранное.
  it('ignores a click that started inside the panel', () => {
    const { container, onClose } = renderModal(true);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;

    screen.getByText('Содержимое').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the surface on an inner panel, not on the dialog node', () => {
    const { container } = renderModal(true);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    const panel = container.querySelector(`.${modalClassNames.panel}`);

    // Поверхность на диалоге сделала бы его содержащим блоком для портала
    // списка `Select` — контракт `resolveSelectDropdownTarget` это запрещает.
    expect(panel).not.toBeNull();
    expect(panel?.parentElement).toBe(dialog);
  });

  it('renders the actions footer only when actions are passed', () => {
    const { container, unmount } = renderModal(true);
    expect(container.querySelector(`.${modalClassNames.actions}`)).toBeNull();
    unmount();

    const withActions = render(
      <Modal
        open
        title="Окно"
        closeLabel="Закрыть"
        actions={<button type="button">Ок</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );
    expect(withActions.container.querySelector(`.${modalClassNames.actions}`)).not.toBeNull();
  });

  // Подвал гарда (прототип :1188–1192): ссылка-действие слева, распорка, кнопки
  // справа. Крестик у модалки остаётся (ADR-028, решение 4): он, Esc и
  // затемнение значат «Вернуться».
  it('lays the start group out before a spacer and the actions', () => {
    const { container } = render(
      <Modal
        open
        title="Сохранить изменения?"
        closeLabel="Вернуться к задаче"
        actionsStart={<button type="button">Закрыть без сохранения</button>}
        actions={
          <>
            <button type="button">Вернуться</button>
            <button type="button">Сохранить</button>
          </>
        }
        onClose={vi.fn()}
      >
        <p>Правки пропадут.</p>
      </Modal>,
    );
    const footer = container.querySelector(`.${modalClassNames.actions}`) as HTMLElement;
    const [start, spacer, ...buttons] = Array.from(footer.children);

    expect(start).toHaveClass(modalClassNames.actionsStart);
    expect(start).toHaveTextContent('Закрыть без сохранения');
    expect(spacer).toHaveClass(modalClassNames.actionsSpacer);
    expect(buttons.map((node) => node.textContent)).toStrictEqual(['Вернуться', 'Сохранить']);
    expect(screen.getByRole('button', { name: 'Вернуться к задаче' })).toBeInTheDocument();
  });

  // Ссылка-действие без правых кнопок не должна пропадать вместе с подвалом.
  it('renders the footer for the start group alone', () => {
    const { container } = render(
      <Modal
        open
        title="Окно"
        closeLabel="Закрыть"
        actionsStart={<button type="button">Удалить фото</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );

    expect(
      container.querySelector(`.${modalClassNames.actions} > .${modalClassNames.actionsStart}`),
    ).toHaveTextContent('Удалить фото');
  });

  // `actions={dirty && <Button />}` при ложном условии — не подвал: иначе под
  // телом висела бы пустая полоса с полями 20/26/24.
  it('renders no footer for empty groups', () => {
    const { container } = render(
      <Modal
        open
        title="Окно"
        closeLabel="Закрыть"
        actions={false}
        actionsStart=""
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );

    expect(container.querySelector(`.${modalClassNames.actions}`)).toBeNull();
  });

  // Без левой группы подвал — прежний ряд кнопок: ни группы, ни распорки.
  it('keeps the plain footer without a start group', () => {
    const { container } = render(
      <Modal
        open
        title="Окно"
        closeLabel="Закрыть"
        actions={<button type="button">Ок</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );
    const footer = container.querySelector(`.${modalClassNames.actions}`) as HTMLElement;

    expect(Array.from(footer.children).map((node) => node.tagName)).toStrictEqual(['BUTTON']);
  });

  // Диалог, размонтированный открытым, оставил бы страницу инертной: верхний
  // слой снимает не размонтирование узла, а close().
  it('closes the dialog on unmount', () => {
    const { container, unmount } = renderModal(true);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;

    unmount();

    expect(dialog.open).toBe(false);
  });
});
