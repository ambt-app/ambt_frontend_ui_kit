import { describe, expect, it } from 'vitest';
import { findBarClassNames as c } from '../classNames';
import { isFindShortcut, resolveFindBarView, resolveFindKey } from '../logic';

describe('resolveFindBarView', () => {
  it('page — корень без модификатора, статус обычный', () => {
    const view = resolveFindBarView({});

    expect(view.rootClassName).toBe(c.root);
    expect(view.statusClassName).toBe(c.status);
  });

  it('panel и класс потребителя', () => {
    expect(resolveFindBarView({ variant: 'panel', className: 'thread__find' }).rootClassName).toBe(
      `${c.root} ${c.panel} thread__find`,
    );
  });

  it('«Нет совпадений» — статус цветом ошибки', () => {
    expect(resolveFindBarView({ statusTone: 'error' }).statusClassName).toBe(
      `${c.status} ${c.statusError}`,
    );
  });

  it('стрелки различимы классами для раскладки на узком', () => {
    const view = resolveFindBarView({});

    expect(view.prevClassName).toBe(`${c.nav} ${c.prev}`);
    expect(view.nextClassName).toBe(`${c.nav} ${c.next}`);
  });
});

describe('resolveFindKey', () => {
  it('Enter — дальше, ⇧Enter — назад, Esc — закрыть', () => {
    expect(resolveFindKey({ key: 'Enter' })).toBe('next');
    expect(resolveFindKey({ key: 'Enter', shiftKey: true })).toBe('prev');
    expect(resolveFindKey({ key: 'Escape' })).toBe('close');
  });

  it('прочие клавиши и сочетания с ⌘ / Ctrl / Alt не наши', () => {
    expect(resolveFindKey({ key: 'a' })).toBeNull();
    expect(resolveFindKey({ key: 'Enter', metaKey: true })).toBeNull();
    expect(resolveFindKey({ key: 'Enter', ctrlKey: true })).toBeNull();
    expect(resolveFindKey({ key: 'Escape', altKey: true })).toBeNull();
  });

  it('Enter во время набора через IME подтверждает слово, а не листает', () => {
    expect(resolveFindKey({ key: 'Enter', isComposing: true })).toBeNull();
  });
});

describe('isFindShortcut', () => {
  it('⌘F и Ctrl+F', () => {
    expect(isFindShortcut({ key: 'f', code: 'KeyF', metaKey: true })).toBe(true);
    expect(isFindShortcut({ key: 'f', code: 'KeyF', ctrlKey: true })).toBe(true);
  });

  it('русская раскладка: ключ «а», физическая клавиша KeyF', () => {
    expect(isFindShortcut({ key: 'а', code: 'KeyF', ctrlKey: true })).toBe(true);
  });

  it('без code смотрит букву, в любом регистре', () => {
    expect(isFindShortcut({ key: 'F', metaKey: true })).toBe(true);
    expect(isFindShortcut({ key: 'g', metaKey: true })).toBe(false);
  });

  it('голая «f», ⇧⌘F и Alt+⌘F — другие сочетания', () => {
    expect(isFindShortcut({ key: 'f', code: 'KeyF' })).toBe(false);
    expect(isFindShortcut({ key: 'f', code: 'KeyF', metaKey: true, shiftKey: true })).toBe(false);
    expect(isFindShortcut({ key: 'f', code: 'KeyF', metaKey: true, altKey: true })).toBe(false);
  });

  it('во время IME не перехватывает', () => {
    expect(isFindShortcut({ key: 'f', code: 'KeyF', metaKey: true, isComposing: true })).toBe(
      false,
    );
  });
});
