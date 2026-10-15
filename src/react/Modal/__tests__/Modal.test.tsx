import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { modalClassNames, SHEET_EXIT_MS } from '../../../core/Modal';
import { Modal } from '../Modal';
import type { ModalProps } from '../model/types';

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

  // Окна-формы вики: в листе кнопки делят ширину (WK-21.3, AMBT-143).
  it('marks the footer to fill the sheet on sheetActions fill', () => {
    const { container } = render(
      <Modal
        open
        title="Новая страница"
        closeLabel="Закрыть"
        sheetActions="fill"
        actions={<button type="button">Отмена</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Modal>,
    );
    expect(container.querySelector(`.${modalClassNames.actions}`)).toHaveClass(
      modalClassNames.actionsFill,
    );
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

type Overrides = Partial<ModalProps> & { children?: ReactNode };

/** Модалка с переопределениями и перерисовкой теми же умолчаниями. */
const setup = (overrides: Overrides = {}) => {
  const onClose = vi.fn();
  const props = (next: Overrides): ModalProps => ({
    open: true,
    title: 'Окно',
    closeLabel: 'Закрыть',
    onClose,
    children: <p>Содержимое</p>,
    ...overrides,
    ...next,
  });
  const view = render(<Modal {...props({})} />);
  const dialog = view.container.querySelector('dialog') as HTMLDialogElement;
  return {
    ...view,
    dialog,
    onClose,
    rerenderWith: (next: Overrides) => {
      view.rerender(<Modal {...props(next)} />);
    },
  };
};

/**
 * jsdom стилей не применяет, и ручка для него видима — компонент считает себя
 * листом. Диалог по центру изображаем так же, как его узнаёт скрипт: ручка
 * спрятана.
 */
const asDesktop = (container: HTMLElement): void => {
  (container.querySelector(`.${modalClassNames.grabber}`) as HTMLElement).style.display = 'none';
};

describe('Modal (react) — шапка и описание', () => {
  it('renders the meta right of the title only when passed, with its tone', () => {
    const { container, unmount } = setup();
    expect(container.querySelector(`.${modalClassNames.meta}`)).toBeNull();
    unmount();

    const withMeta = setup({ meta: '20 из 20', metaTone: 'warning' });
    const meta = withMeta.container.querySelector(`.${modalClassNames.meta}`) as HTMLElement;
    const header = withMeta.container.querySelector(`.${modalClassNames.header}`) as HTMLElement;

    expect(meta).toHaveTextContent('20 из 20');
    expect(meta).toHaveClass(modalClassNames.metaWarning);
    // [заголовок][мета][Закрыть] — мета между колонкой имени и кнопкой.
    expect(Array.from(header.children).map((node) => node.className)).toStrictEqual([
      modalClassNames.heading,
      `${modalClassNames.meta} ${modalClassNames.metaWarning}`,
      modalClassNames.close,
    ]);
  });

  it('renders the description first in the body and describes the dialog by it', () => {
    const { container, dialog } = setup({
      subtitle: 'a@test.test',
      description: 'Доска и все её задачи переедут в архив.',
      'aria-describedby': 'consumer-desc',
    });
    const body = container.querySelector(`.${modalClassNames.body}`) as HTMLElement;
    const description = body.firstElementChild as HTMLElement;
    const subtitle = container.querySelector(`.${modalClassNames.subtitle}`) as HTMLElement;

    expect(description).toHaveClass(modalClassNames.description);
    expect(description).toHaveTextContent('Доска и все её задачи переедут в архив.');
    expect(body).toHaveClass(modalClassNames.bodyDescribed);
    // Чужое первым, затем порядок чтения: подзаголовок в шапке, описание в теле.
    expect(dialog.getAttribute('aria-describedby')).toBe(
      `consumer-desc ${subtitle.id} ${description.id}`,
    );
  });

  it('keeps the body plain without a description', () => {
    const { container } = setup({ description: false });

    expect(container.querySelector(`.${modalClassNames.description}`)).toBeNull();
    expect(container.querySelector(`.${modalClassNames.body}`)).not.toHaveClass(
      modalClassNames.bodyDescribed,
    );
  });

  // Умолчания у подписи нет: без `closeText` в шапке один знак, а имя кнопки
  // даёт невидимый `closeLabel` — как было до разбора модалок.
  it('keeps the close button a bare glyph named by closeLabel', () => {
    const { container } = setup();
    const close = screen.getByRole('button', { name: 'Закрыть' });

    expect(close.textContent).toBe('✕');
    expect(close).not.toHaveClass(modalClassNames.closeText);
    expect(container.querySelector(`.${modalClassNames.closeText}`)).toBeNull();
  });

  // «Закрыть ×» кадра A2 (:1677): подпись видима, знак после неё скрыт от
  // скринридера — в имени кнопки его нет.
  it('shows the close caption with a hidden glyph', () => {
    setup({ closeText: 'Закрыть' });
    const close = screen.getByRole('button', { name: 'Закрыть' });

    expect(close).toHaveClass(modalClassNames.closeText);
    expect(close.textContent).toBe('Закрыть ×');
    expect(close.querySelector('[aria-hidden="true"]')).toHaveTextContent('×');
  });

  // Имя кнопки — `closeLabel`, подпись его не вытесняет и с ним не склеивается.
  it('names the close button by closeLabel next to its caption', () => {
    setup({ closeLabel: 'Вернуться к задаче', closeText: 'Вернуться' });
    const close = screen.getByRole('button', { name: 'Вернуться к задаче' });

    expect(close.textContent).toBe('Вернуться ×');
  });

  // Имя ставится всегда, в обоих видах кнопки: выводить его из подписи значило бы
  // оставить без имени тех, кто подписи не просил, — а знак от скринридера скрыт.
  it('keeps an accessible name in both shapes of the button', () => {
    const { rerenderWith } = setup({ closeLabel: 'Закрыть окно' });
    const named = () =>
      expect(screen.getByRole('button', { name: 'Закрыть окно' })).toHaveAttribute(
        'aria-label',
        'Закрыть окно',
      );

    named();
    rerenderWith({ closeText: 'Закрыть' });
    named();
  });
});

describe('Modal (react) — фокус', () => {
  // Платформа отдала бы фокус крестику, и первый Enter закрывал бы форму.
  it('puts focus on the panel when it opens, not on the close button', () => {
    const { container } = setup({ children: <input aria-label="Название" /> });

    expect(document.activeElement).toBe(container.querySelector(`.${modalClassNames.panel}`));
  });

  it('puts focus on the first field for first-field', () => {
    setup({
      initialFocus: 'first-field',
      children: (
        <>
          <button type="button">Шаблон</button>
          <input aria-label="Название" />
        </>
      ),
    });

    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Название' }));
  });

  // Окна смонтированы закрытыми: фокус ставится на открытии, а не при монтировании.
  it('focuses a ref target when the closed modal opens', () => {
    const target = createRef<HTMLButtonElement>();
    const { rerenderWith } = setup({
      open: false,
      initialFocus: target,
      children: (
        <button ref={target} type="button">
          Готово
        </button>
      ),
    });
    expect(document.activeElement).not.toBe(target.current);

    rerenderWith({ open: true });

    expect(document.activeElement).toBe(target.current);
  });

  it('returns focus to the requested element after closing', async () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const returnFocus = { current: trigger };
    const { container, rerenderWith } = setup({ returnFocus });
    asDesktop(container);

    rerenderWith({ open: false });
    await act(async () => {
      await Promise.resolve();
    });

    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});

describe('Modal (react) — занятое окно', () => {
  it('refuses Esc, the backdrop and the close button while busy', async () => {
    const { dialog, onClose } = setup({ busy: true });

    dialog.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
    await userEvent.click(dialog);
    await userEvent.click(screen.getByRole('button', { name: 'Закрыть' }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeDisabled();
    expect(dialog).toHaveClass(modalClassNames.busy);
  });

  // Esc у занятого окна гасится, а не отдаётся платформе: иначе диалог закрылся бы
  // без ведома потребителя.
  it('still prevents the platform from closing on Esc while busy', () => {
    const { dialog } = setup({ busy: true });
    const cancel = new Event('cancel', { bubbles: true, cancelable: true });

    dialog.dispatchEvent(cancel);

    expect(cancel.defaultPrevented).toBe(true);
  });

  // Chromium (CloseWatcher) без активации пользователя шлёт `cancel` некапельным
  // и закрывает диалог вопреки `preventDefault`. Занятое окно показывается снова,
  // а `open` потребителя и диалог не расходятся.
  it('shows the dialog again when the platform closes it while busy', () => {
    const onExited = vi.fn();
    const { container, dialog, onClose, rerenderWith } = setup({ busy: true, onExited });
    asDesktop(container);

    dialog.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: false }));
    (document.activeElement as HTMLElement).blur();
    dialog.close();

    expect(dialog.open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(container.querySelector(`.${modalClassNames.panel}`));

    rerenderWith({ open: false, busy: false });

    expect(dialog.open).toBe(false);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('accepts close requests again once the request is over', () => {
    const { dialog, onClose, rerenderWith } = setup({ busy: true });

    rerenderWith({ busy: false });
    dialog.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Modal (react) — выход', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reports onExited once the sheet has slid away', () => {
    vi.useFakeTimers();
    const onExited = vi.fn();
    const { dialog, rerenderWith } = setup({ onExited });

    rerenderWith({ open: false });
    // Лист ещё едет вниз: содержимое на экране, событие рано.
    expect(dialog.open).toBe(true);
    expect(onExited).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(SHEET_EXIT_MS);
    });

    expect(dialog.open).toBe(false);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('reports onExited right away when there is no exit to play', () => {
    const onExited = vi.fn();
    const { container, dialog, onClose, rerenderWith } = setup({ onExited });
    asDesktop(container);

    rerenderWith({ open: false });

    expect(dialog.open).toBe(false);
    expect(onExited).toHaveBeenCalledTimes(1);
    // `close` от собственного закрытия — не просьба закрыть.
    expect(onClose).not.toHaveBeenCalled();
  });

  // Выхода не было — вернули раньше, чем лист доехал: и сообщать не о чем.
  it('skips onExited when open comes back before the sheet is gone', () => {
    vi.useFakeTimers();
    const onExited = vi.fn();
    const { dialog, rerenderWith } = setup({ onExited });

    rerenderWith({ open: false });
    rerenderWith({ open: true });
    act(() => {
      vi.advanceTimersByTime(SHEET_EXIT_MS);
    });

    expect(dialog.open).toBe(true);
    expect(onExited).not.toHaveBeenCalled();
  });

  // Диалог закрыт помимо кита (платформа закрывает его сама, если Esc гасили без
  // активации между нажатиями): кит просит закрыть, а `onExited` приходит, когда
  // `open` упал, — сразу, листу уезжать уже нечему. Иначе потребитель не сбросил
  // бы состояние окна.
  it('asks to close after the platform closed the dialog and reports onExited once open drops', () => {
    vi.useFakeTimers();
    const onExited = vi.fn();
    const { dialog, onClose, rerenderWith } = setup({ onExited });

    dialog.close();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onExited).not.toHaveBeenCalled();

    rerenderWith({ open: false });

    expect(dialog).not.toHaveClass(modalClassNames.closing);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  // Окно, закрытое заменой, не уезжает вниз: иначе два листа ехали бы разом.
  it('closes a replaced sheet at once, without the exit', () => {
    vi.useFakeTimers();
    const onExited = vi.fn();
    const { dialog, rerenderWith } = setup({ onExited });

    rerenderWith({ open: false, replaced: true });

    expect(dialog.open).toBe(false);
    expect(dialog).not.toHaveClass(modalClassNames.closing);
    expect(onExited).toHaveBeenCalledTimes(1);
  });
});

describe('Modal (react) — переполнение тела', () => {
  it('marks the dialog while the body scrolls and when the scroll reaches the end', () => {
    const { container, dialog } = setup();
    const body = container.querySelector(`.${modalClassNames.body}`) as HTMLElement;
    const metrics = { top: 0 };
    Object.defineProperty(body, 'scrollHeight', { configurable: true, get: () => 400 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, get: () => 100 });
    Object.defineProperty(body, 'scrollTop', { configurable: true, get: () => metrics.top });

    act(() => {
      body.dispatchEvent(new Event('scroll'));
    });
    expect(dialog).toHaveClass(modalClassNames.overflow);
    expect(dialog).not.toHaveClass(modalClassNames.overflowEnd);

    metrics.top = 300;
    act(() => {
      body.dispatchEvent(new Event('scroll'));
    });
    expect(dialog).toHaveClass(modalClassNames.overflowEnd);
  });
});
