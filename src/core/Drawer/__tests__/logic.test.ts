import { describe, expect, it } from 'vitest';
import { drawerClassNames } from '../classNames';
import { hasModalDialogOpen, isDrawerAnimated, resolveDrawerView } from '../logic';

describe('resolveDrawerView', () => {
  it('resolves the layer and its parts', () => {
    const view = resolveDrawerView({});

    expect(view.className).toBe(drawerClassNames.layer);
    expect(view.panelClassName).toBe(drawerClassNames.panel);
    expect(view.bodyClassName).toBe(drawerClassNames.body);
  });

  it('marks the closing state', () => {
    const view = resolveDrawerView({ closing: true });

    expect(view.className).toContain(drawerClassNames.layerClosing);
  });

  it('appends the consumer className last', () => {
    const view = resolveDrawerView({ className: 'task-drawer' });

    expect(view.className.endsWith('task-drawer')).toBe(true);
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
