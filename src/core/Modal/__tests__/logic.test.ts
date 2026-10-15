import { describe, expect, it, vi } from 'vitest';
import { modalClassNames } from '../classNames';
import { resolveModalView, syncModalDialog } from '../logic';

describe('resolveModalView', () => {
  it('defaults to the root class with the default size', () => {
    const view = resolveModalView({});

    expect(view.className).toBe(`${modalClassNames.root} ${modalClassNames.sizeDefault}`);
    expect(view.showActions).toBe(false);
  });

  // Подвал листа формы во всю ширину — только по просьбе (WK-21.3, AMBT-143).
  it('marks the footer to fill the sheet only for sheetActions fill', () => {
    expect(resolveModalView({}).actionsClassName).toBe(modalClassNames.actions);
    expect(resolveModalView({ sheetActions: 'fill' }).actionsClassName).toBe(
      `${modalClassNames.actions} ${modalClassNames.actionsFill}`,
    );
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

  // Ступень 480 «Новой задачи» (прототип :1230) — новое значение оси, а не сдвиг
  // старых: `default` остаётся умолчанием.
  it('maps the medium size to its own modifier', () => {
    expect(resolveModalView({ size: 'medium' }).className).toBe(
      `${modalClassNames.root} ${modalClassNames.sizeMedium}`,
    );
  });

  it('shows the meta only when passed and paints the warning tone', () => {
    expect(resolveModalView({}).showMeta).toBe(false);
    expect(resolveModalView({ hasMeta: true }).metaClassName).toBe(modalClassNames.meta);
    expect(resolveModalView({ hasMeta: true, metaTone: 'warning' }).metaClassName).toBe(
      `${modalClassNames.meta} ${modalClassNames.metaWarning}`,
    );
  });

  // Описание несёт зазор своей роли (10 вместо 18): тело узнаёт о нём классом.
  it('marks the body as described when a description is passed', () => {
    const plain = resolveModalView({});
    const described = resolveModalView({ hasDescription: true });

    expect(plain.showDescription).toBe(false);
    expect(plain.bodyClassName).toBe(modalClassNames.body);
    expect(described.showDescription).toBe(true);
    expect(described.bodyClassName).toBe(
      `${modalClassNames.body} ${modalClassNames.bodyDescribed}`,
    );
  });

  // Подписи у крестика нет умолчания: без неё кнопка остаётся прежним знаком, и
  // набор подписи A2 не должен доставаться ей модификатором.
  it('marks the close button only when a caption is passed', () => {
    const plain = resolveModalView({});
    const captioned = resolveModalView({ hasCloseText: true });

    expect(plain.showCloseText).toBe(false);
    expect(plain.closeClassName).toBe(modalClassNames.close);
    expect(captioned.showCloseText).toBe(true);
    expect(captioned.closeClassName).toBe(`${modalClassNames.close} ${modalClassNames.closeText}`);
  });

  it('adds the busy modifier while a request is pending', () => {
    expect(resolveModalView({ busy: true }).className).toContain(modalClassNames.busy);
    expect(resolveModalView({}).className).not.toContain(modalClassNames.busy);
  });

  // Конец прокрутки без самой прокрутки ничего не значит: класс не ставится.
  it('adds the overflow modifiers only for a scrolling body', () => {
    expect(resolveModalView({ overflowEnd: true }).className).not.toContain(
      modalClassNames.overflowEnd,
    );
    expect(resolveModalView({ overflow: true }).className).toContain(modalClassNames.overflow);
    expect(resolveModalView({ overflow: true }).className).not.toContain(
      modalClassNames.overflowEnd,
    );
    expect(resolveModalView({ overflow: true, overflowEnd: true }).className).toContain(
      modalClassNames.overflowEnd,
    );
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
