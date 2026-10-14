import { describe, expect, it } from 'vitest';
import { drawerClassNames } from '../classNames';
import {
  hasModalDialogOpen,
  isDrawerAnimated,
  resolveDrawerFocusReturn,
  resolveDrawerView,
} from '../logic';

describe('resolveDrawerView', () => {
  it('resolves the layer and its parts', () => {
    const view = resolveDrawerView({});

    expect(view.className).toBe(drawerClassNames.layer);
    expect(view.panelClassName).toBe(drawerClassNames.panel);
    expect(view.bodyClassName).toBe(drawerClassNames.body);
  });

  // NF-07: полоса над подвалом — только когда передана.
  it('draws the dock above the footer only when given', () => {
    expect(resolveDrawerView({}).showDock).toBe(false);
    const view = resolveDrawerView({ hasDock: true });
    expect(view.showDock).toBe(true);
    expect(view.dockClassName).toBe(drawerClassNames.dock);
  });

  it('marks the closing state', () => {
    const view = resolveDrawerView({ closing: true });

    expect(view.className).toContain(drawerClassNames.layerClosing);
  });

  it('appends the consumer className last', () => {
    const view = resolveDrawerView({ className: 'task-drawer' });

    expect(view.className.endsWith('task-drawer')).toBe(true);
  });

  // С overline шапка — ряд над заголовком (прототип :1084); без него — прежняя
  // шапка шторки «Организация» (:823).
  it('switches the header layout only when there is an overline', () => {
    const plain = resolveDrawerView({});
    const withOverline = resolveDrawerView({ hasOverline: true });

    expect(plain.headerClassName).toBe(drawerClassNames.header);
    expect(plain.showOverline).toBe(false);
    expect(withOverline.headerClassName).toBe(
      `${drawerClassNames.header} ${drawerClassNames.headerOverline}`,
    );
    expect(withOverline.showOverline).toBe(true);
    expect(withOverline.overlineClassName).toBe(drawerClassNames.overline);
  });

  // Поле в заголовке меняло бы имя шторки на каждый набранный символ.
  it('names the panel by the title string once the heading holds custom content', () => {
    expect(resolveDrawerView({}).labelledByHeading).toBe(true);
    expect(resolveDrawerView({ hasHeading: true }).labelledByHeading).toBe(false);
  });

  it('shows the footer for either group and the start group only when given', () => {
    expect(resolveDrawerView({}).showActions).toBe(false);
    expect(resolveDrawerView({ hasActions: true })).toMatchObject({
      showActions: true,
      showActionsStart: false,
      actionsClassName: drawerClassNames.actions,
    });
    expect(resolveDrawerView({ hasActionsStart: true })).toMatchObject({
      showActions: true,
      showActionsStart: true,
      actionsStartClassName: drawerClassNames.actionsStart,
      actionsSpacerClassName: drawerClassNames.actionsSpacer,
    });
  });
});

describe('hasModalDialogOpen', () => {
  // jsdom `<dialog>` не реализует, и `:modal` там не совпадёт никогда — само
  // правило проверяется браузером. Здесь проверяем ровно то, что тест доказать
  // может: функция не бросает и не блокирует Esc на пустой странице.
  it('reports no modal dialog on a bare document', () => {
    expect(hasModalDialogOpen()).toBe(false);
  });

  // Открытый немодальный диалог (show(), а не showModal()) не должен считаться
  // модалкой: иначе такой попап заблокировал бы Esc шторки навсегда.
  it('ignores a non-modal open dialog', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);

    expect(hasModalDialogOpen()).toBe(false);

    dialog.remove();
  });
});

describe('isDrawerAnimated', () => {
  it('treats a missing panel as not animated', () => {
    expect(isDrawerAnimated(null)).toBe(false);
  });
});

// K-31: шторка слева от края рейла и панель без шапки кита.
describe('resolveDrawerView — side and flush', () => {
  it('puts the drawer on the left and keeps the right one as it was', () => {
    expect(resolveDrawerView({ side: 'left' }).className).toBe(
      `${drawerClassNames.layer} ${drawerClassNames.layerLeft}`,
    );
    expect(resolveDrawerView({}).className).toBe(drawerClassNames.layer);
  });

  it('drops the kit chrome and names the panel by the title when flush', () => {
    const view = resolveDrawerView({ flush: true, hasActions: true });

    expect(view.panelClassName).toBe(`${drawerClassNames.panel} ${drawerClassNames.panelFlush}`);
    expect(view.showChrome).toBe(false);
    expect(view.showActions).toBe(false);
    expect(view.labelledByHeading).toBe(false);
    expect(resolveDrawerView({}).showChrome).toBe(true);
  });
});

describe('resolveDrawerFocusReturn', () => {
  const opener = (): HTMLButtonElement => {
    const button = document.createElement('button');
    document.body.append(button);
    return button;
  };

  // Фокус ушёл вместе с панелью — на `body`: возвращаем на кнопку открытия.
  it('returns the opener when the focus fell to the body', () => {
    const button = opener();
    expect(resolveDrawerFocusReturn(button)).toBe(button);
    button.remove();
  });

  // Потребитель сам перевёл фокус — не отнимаем.
  it('leaves a focus that stands on a live node', () => {
    const button = opener();
    const other = opener();
    other.focus();
    expect(resolveDrawerFocusReturn(button)).toBeNull();
    button.remove();
    other.remove();
  });

  it('skips an opener that left the document, the body itself and nothing', () => {
    const button = opener();
    button.remove();
    expect(resolveDrawerFocusReturn(button)).toBeNull();
    expect(resolveDrawerFocusReturn(document.body)).toBeNull();
    expect(resolveDrawerFocusReturn(null)).toBeNull();
  });
});
