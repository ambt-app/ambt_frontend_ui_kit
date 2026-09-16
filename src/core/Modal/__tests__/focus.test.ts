import { afterEach, describe, expect, it } from 'vitest';
import { focusModalOnOpen, returnModalFocus } from '../focus';

/** Разметка модалки в миниатюре: панель с `tabindex`, крестик, тело с полями. */
const makeModal = (bodyHtml: string) => {
  const panel = document.createElement('div');
  panel.tabIndex = -1;
  const close = document.createElement('button');
  close.textContent = 'Закрыть';
  const body = document.createElement('div');
  body.innerHTML = bodyHtml;
  panel.append(close, body);
  document.body.append(panel);
  return { panel, close, body };
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusModalOnOpen', () => {
  // Платформа отдала бы фокус крестику — первому фокусируемому в разметке.
  it('focuses the panel by default, not the close button', () => {
    const { panel, close, body } = makeModal('<input />');
    close.focus();

    focusModalOnOpen({ panel, body });

    expect(document.activeElement).toBe(panel);
  });

  it('focuses the first enabled field for first-field', () => {
    const { panel, body } = makeModal(
      '<input type="hidden" /><input disabled /><button type="button">Кнопка</button><textarea></textarea>',
    );

    focusModalOnOpen({ panel, body, initialFocus: 'first-field' });

    expect(document.activeElement).toBe(body.querySelector('textarea'));
  });

  // Триггер `Select` кита — кнопка с ролью combobox: для формы это такое же поле.
  it('treats a combobox trigger as a field', () => {
    const { panel, body } = makeModal('<button type="button" role="combobox">Колонка</button>');

    focusModalOnOpen({ panel, body, initialFocus: 'first-field' });

    expect(document.activeElement).toBe(body.querySelector('[role="combobox"]'));
  });

  it('falls back to the panel when the form has no field', () => {
    const { panel, body } = makeModal('<p>Текст</p>');

    focusModalOnOpen({ panel, body, initialFocus: 'first-field' });

    expect(document.activeElement).toBe(panel);
  });

  it('focuses the element the consumer asked for', () => {
    const { panel, body } = makeModal('<input /><button type="button">Готово</button>');
    const target = body.querySelector('button') as HTMLButtonElement;

    focusModalOnOpen({ panel, body, initialFocus: target });

    expect(document.activeElement).toBe(target);
  });

  // Узел, снятый с документа, фокус не примет — окно не должно остаться без него.
  it('falls back to the panel when the requested element is detached', () => {
    const { panel, body } = makeModal('<input />');

    focusModalOnOpen({ panel, body, initialFocus: document.createElement('button') });

    expect(document.activeElement).toBe(panel);
  });

  // Во Vue атрибут `autofocus` доходит до разметки, и платформа уже выбрала поле.
  it('keeps a field the platform focused by its autofocus attribute', () => {
    const { panel, body } = makeModal('<input /><input autofocus />');
    const autofocused = body.querySelectorAll('input')[1] as HTMLInputElement;
    autofocused.focus();

    focusModalOnOpen({ panel, body });

    expect(document.activeElement).toBe(autofocused);
  });

  it('survives a missing panel', () => {
    expect(() => focusModalOnOpen({ panel: null, body: null })).not.toThrow();
  });
});

describe('returnModalFocus', () => {
  // Кнопка может стоять в окне, которое открывается в том же обновлении позже:
  // до его `showModal()` она скрыта, поэтому возврат ждёт микрозадачу.
  it('returns focus after the current task, not synchronously', async () => {
    const { close } = makeModal('');
    const target = document.createElement('button');
    document.body.append(target);
    close.focus();

    returnModalFocus(target);

    expect(document.activeElement).toBe(close);
    await Promise.resolve();
    expect(document.activeElement).toBe(target);
  });
});
