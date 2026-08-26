import { afterEach, describe, expect, it, vi } from 'vitest';
import { syncToastTopLayer } from '../utils/syncToastTopLayer';

/**
 * jsdom `popover` не реализует: есть UA-стиль, скрывающий закрытый попап, и нет
 * ни `showPopover`, ни `hidePopover`. Подделываем ровно эту пару и следим за
 * атрибутом — именно он решает, спрячет ли UA-стиль вьюпорт.
 */
const withPopoverSupport = (node: HTMLElement) => {
  let open = false;
  const show = vi.fn(() => {
    open = true;
  });
  const hide = vi.fn(() => {
    open = false;
  });
  Object.assign(node, { showPopover: show, hidePopover: hide });
  // `:popover-open` в jsdom разбирается, но состояние ведём сами — реализации нет.
  const matches = node.matches.bind(node);
  node.matches = (selector: string) => (selector === ':popover-open' ? open : matches(selector));
  return { show, hide };
};

const mount = (): HTMLElement => {
  const node = document.createElement('ol');
  document.body.append(node);
  return node;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('syncToastTopLayer', () => {
  it('поднимает вьюпорт в верхний слой, когда появился тост', () => {
    const node = mount();
    const { show } = withPopoverSupport(node);

    syncToastTopLayer(node, true);

    expect(show).toHaveBeenCalledTimes(1);
    expect(node.getAttribute('popover')).toBe('manual');
  });

  // Верхний слой упорядочен по времени попадания: модалка, открытая ПОЗЖЕ
  // вьюпорта, оказывается над ним, и следующий тост снова не виден. Вернуться
  // наверх можно только выйдя из слоя и зайдя заново — значит повторный вызов
  // обязан переоткрывать, а не выходить по «уже открыт».
  it('повторный вызов переоткрывает слой, а не пропускает', () => {
    const node = mount();
    const { show, hide } = withPopoverSupport(node);

    syncToastTopLayer(node, true);
    syncToastTopLayer(node, true);

    expect(show).toHaveBeenCalledTimes(2);
    expect(hide).toHaveBeenCalledTimes(1);
    expect(node.getAttribute('popover')).toBe('manual');
  });

  // Пока фокус внутри вьюпорта, слой не трогаем: человек в тосте, дошёл до
  // «закрыть» или разворачивания. Переоткрывать там не над чем — фокус внутри
  // означает, что модального окна нет вовсе, оно сделало бы вьюпорт инертным.
  it('не переоткрывает слой, пока фокус внутри вьюпорта', () => {
    const node = mount();
    const { show, hide } = withPopoverSupport(node);
    const button = document.createElement('button');
    node.append(button);

    syncToastTopLayer(node, true);
    button.focus();
    syncToastTopLayer(node, true);

    expect(show).toHaveBeenCalledTimes(1);
    expect(hide).not.toHaveBeenCalled();
  });

  // Атрибут снимается вместе с уходом из слоя. Оставь мы его — UA-стиль
  // `[popover]:not(:popover-open) { display: none }` спрятал бы пустой вьюпорт,
  // и регион уведомлений пропал бы из дерева доступности.
  it('опустевший вьюпорт выходит из слоя и теряет атрибут', () => {
    const node = mount();
    const { hide } = withPopoverSupport(node);

    syncToastTopLayer(node, true);
    syncToastTopLayer(node, false);

    expect(hide).toHaveBeenCalledTimes(1);
    expect(node.hasAttribute('popover')).toBe(false);
  });

  // Ровно то, что происходит в jsdom у любого потребителя: UA-стиль есть, API
  // нет. Поставь мы атрибут — вьюпорт исчез бы навсегда.
  it('без поддержки API атрибут не появляется вовсе', () => {
    const node = mount();

    syncToastTopLayer(node, true);

    expect(node.hasAttribute('popover')).toBe(false);
  });

  // Узел вне документа: showPopover бросает, и атрибут без открытия оставил бы
  // вьюпорт скрытым UA-стилем.
  it('на отказе показа атрибут откатывается', () => {
    const node = document.createElement('ol');
    Object.assign(node, {
      showPopover: () => {
        throw new DOMException('not connected', 'InvalidStateError');
      },
      hidePopover: () => undefined,
    });

    expect(() => syncToastTopLayer(node, true)).not.toThrow();
    expect(node.hasAttribute('popover')).toBe(false);
  });
});
