import { afterEach, describe, expect, it, vi } from 'vitest';
import { popoverClassNames } from '../classNames';
import {
  resolvePopoverPanelStyle,
  resolvePopoverView,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
} from '../logic';

describe('resolvePopoverView', () => {
  it('names the layer and the panel', () => {
    expect(resolvePopoverView({})).toEqual({
      layerClassName: popoverClassNames.layer,
      panelClassName: popoverClassNames.panel,
    });
  });

  // Класс потребителя — на панель: поверхность — она, перехватчик прозрачен.
  it('puts the consumer className on the panel', () => {
    const view = resolvePopoverView({ className: 'task-pop' });

    expect(view.panelClassName).toBe(`${popoverClassNames.panel} task-pop`);
    expect(view.layerClassName).toBe(popoverClassNames.layer);
  });
});

describe('resolvePopoverPanelStyle', () => {
  // Без плана панель вставлена, но не видна: иначе легла бы в левый верхний угол.
  it('hides the panel until it is measured', () => {
    expect(resolvePopoverPanelStyle(null)).toEqual({ visibility: 'hidden' });
  });

  // Раскрытая вниз держится за верхнюю кромку и растёт от якоря вниз.
  it('pins a panel below the anchor by its top edge', () => {
    expect(
      resolvePopoverPanelStyle({
        left: 12,
        top: 146,
        bottom: 404,
        width: 280,
        maxHeight: 642,
        placement: 'bottom',
      }),
    ).toEqual({ left: '12px', top: '146px', width: '280px', maxHeight: '642px' });
  });

  // Раскрытая вверх держится за нижнюю: сменилась высота — край у якоря на месте.
  it('pins a panel above the anchor by its bottom edge', () => {
    expect(
      resolvePopoverPanelStyle({
        left: 12,
        top: 314,
        bottom: 146,
        width: 300,
        maxHeight: 642,
        placement: 'top',
      }),
    ).toEqual({ left: '12px', bottom: '146px', width: '300px', maxHeight: '642px' });
  });
});

describe('shouldReturnPopoverFocus', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Узел с фокусом сняли вместе с панелью — браузер отдал фокус `body`.
  it('returns the focus when it has fallen to the body', () => {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    (document.activeElement as HTMLElement | null)?.blur();

    expect(shouldReturnPopoverFocus(anchor)).toBe(true);
  });

  // Поповер внутри модалки: фокус, потерянный там, падает на сам `<dialog>`.
  it('returns the focus when it has fallen to the dialog holding the anchor', () => {
    const dialog = document.createElement('dialog');
    dialog.tabIndex = -1;
    const anchor = document.createElement('button');
    dialog.append(anchor);
    document.body.append(dialog);
    dialog.focus();

    expect(shouldReturnPopoverFocus(anchor)).toBe(true);
  });

  // Потребитель сам перевёл фокус на живой элемент — отнимать нельзя.
  it('leaves the focus alone when it stands on a live element', () => {
    const anchor = document.createElement('button');
    const other = document.createElement('input');
    document.body.append(anchor, other);
    other.focus();

    expect(shouldReturnPopoverFocus(anchor)).toBe(false);
  });
});

describe('shouldPopoverTakeEscape', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  const escapeKey = { key: 'Escape', defaultPrevented: false };

  const anchorIn = (parent: HTMLElement = document.body): HTMLElement => {
    const anchor = document.createElement('button');
    parent.append(anchor);
    return anchor;
  };

  /** jsdom `:modal` не знает — ответ на поиск модалок подменяется. */
  const openModals = (...dialogs: HTMLDialogElement[]): void => {
    const query = document.querySelectorAll.bind(document);
    vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) =>
      selector === 'dialog:modal' ? dialogs : query(selector)) as typeof document.querySelectorAll);
  };

  it('takes an Escape nobody has handled', () => {
    expect(shouldPopoverTakeEscape(escapeKey, anchorIn())).toBe(true);
  });

  it('ignores other keys', () => {
    expect(shouldPopoverTakeEscape({ key: 'Enter', defaultPrevented: false }, anchorIn())).toBe(
      false,
    );
  });

  // Внутренний обработчик уже закрыл своё — список, вложенный поповер.
  it('skips an Escape already handled', () => {
    expect(shouldPopoverTakeEscape({ key: 'Escape', defaultPrevented: true }, anchorIn())).toBe(
      false,
    );
  });

  // Гард навигации поверх: Esc его, а поповер под ним инертен.
  it('leaves Escape to a modal dialog over the popover', () => {
    const anchor = anchorIn();
    const guard = document.createElement('dialog');
    document.body.append(guard);
    openModals(guard);

    expect(shouldPopoverTakeEscape(escapeKey, anchor)).toBe(false);
  });

  // Модалка, в которой стоит якорь, — дом поповера: он уехал в неё же.
  it('takes Escape inside the modal dialog that holds the anchor', () => {
    const home = document.createElement('dialog');
    document.body.append(home);
    const anchor = anchorIn(home);
    openModals(home);

    expect(shouldPopoverTakeEscape(escapeKey, anchor)).toBe(true);
  });

  // Движок без `:modal` бросает на селекторе — поповер не должен онеметь.
  it('takes Escape where the engine does not know :modal', () => {
    vi.spyOn(document, 'querySelectorAll').mockImplementation(() => {
      throw new SyntaxError('unknown pseudo-class');
    });

    expect(shouldPopoverTakeEscape(escapeKey, anchorIn())).toBe(true);
  });
});
