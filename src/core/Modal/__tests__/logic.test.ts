import { describe, expect, it, vi } from 'vitest';
import { modalClassNames } from '../classNames';
import { resolveModalView, syncModalDialog } from '../logic';

describe('resolveModalView', () => {
  it('defaults to the root class with the default size', () => {
    const view = resolveModalView({});

    expect(view.className).toBe(`${modalClassNames.root} ${modalClassNames.sizeDefault}`);
    expect(view.showActions).toBe(false);
  });

  it('applies the size modifier and appends the consumer className last', () => {
    const view = resolveModalView({ size: 'wide', className: 'org-modal' });

    expect(view.className).toBe(`${modalClassNames.root} ${modalClassNames.sizeWide} org-modal`);
  });

  it('shows the actions slot only when the consumer passed one', () => {
    expect(resolveModalView({ hasActions: true }).showActions).toBe(true);
  });

  // Левая группа сама по себе — тоже подвал: ссылка-действие без правых кнопок
  // не должна пропадать вместе с подвалом.
  it('shows the footer for the start group alone', () => {
    const view = resolveModalView({ hasActionsStart: true });

    expect(view.showActions).toBe(true);
    expect(view.showActionsStart).toBe(true);
    expect(view.actionsStartClassName).toBe(modalClassNames.actionsStart);
    expect(view.actionsSpacerClassName).toBe(modalClassNames.actionsSpacer);
  });

  // Без левой группы подвал — прежний ряд кнопок справа: ни группы, ни распорки.
  it('keeps the start group off without a consumer node', () => {
    expect(resolveModalView({ hasActions: true }).showActionsStart).toBe(false);
  });
});

describe('syncModalDialog', () => {
  const fakeDialog = (open: boolean) => {
    const dialog = {
      open,
      showModal: vi.fn(() => {
        dialog.open = true;
      }),
      close: vi.fn(() => {
        dialog.open = false;
      }),
    };
    return dialog as unknown as HTMLDialogElement & {
      showModal: ReturnType<typeof vi.fn>;
      close: ReturnType<typeof vi.fn>;
    };
  };

  it('opens a closed dialog', () => {
    const dialog = fakeDialog(false);

    syncModalDialog(dialog, true);

    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });

  // showModal() на уже открытом диалоге бросает InvalidStateError — синхронизация
  // обязана быть идемпотентной, иначе повторный рендер ронял бы потребителя.
  it('leaves an already open dialog alone', () => {
    const dialog = fakeDialog(true);

    syncModalDialog(dialog, true);

    expect(dialog.showModal).not.toHaveBeenCalled();
  });

  it('closes an open dialog', () => {
    const dialog = fakeDialog(true);

    syncModalDialog(dialog, false);

    expect(dialog.close).toHaveBeenCalledTimes(1);
  });

  // close() на закрытом стреляет событием `close` в потребителя — то есть
  // сообщает о закрытии, которого не было.
  it('leaves an already closed dialog alone', () => {
    const dialog = fakeDialog(false);

    syncModalDialog(dialog, false);

    expect(dialog.close).not.toHaveBeenCalled();
  });

  it('survives a missing dialog node', () => {
    expect(() => syncModalDialog(null, true)).not.toThrow();
  });
});
