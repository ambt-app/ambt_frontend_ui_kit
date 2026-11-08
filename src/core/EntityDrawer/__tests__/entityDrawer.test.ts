import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENTITY_DRAWER_EVENT, type EntityDrawerEventDetail } from '../model/events';
import {
  closeEntityDrawer,
  entityDrawerHref,
  isEntityDrawerTarget,
  openEntityDrawer,
  readEntityDrawerTarget,
  readEntityLinkTarget,
  withEntityDrawerParam,
} from '../utils/entityDrawer';

const USER_ID = '0b7c2a8e-5f0d-4c1e-9a3b-6d2f1e4c8a90';

/** Шторки сущностей (ADR-074, решение 2): продукт просит, хост открывает. */
describe('entity drawer dispatcher', () => {
  const listener = vi.fn();
  window.addEventListener(ENTITY_DRAWER_EVENT, listener);
  afterEach(() => listener.mockClear());

  const lastDetail = (): EntityDrawerEventDetail =>
    (listener.mock.calls.at(-1)?.[0] as CustomEvent<EntityDrawerEventDetail> | undefined)
      ?.detail as EntityDrawerEventDetail;

  it('sends { kind, ref } on window', () => {
    openEntityDrawer({ kind: 'wiki', ref: '128' });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toBeInstanceOf(CustomEvent);
    expect(lastDetail()).toStrictEqual({ kind: 'wiki', ref: '128' });
  });

  // Хост кладёт цель в адрес: мутация объекта после вызова и лишние поля не
  // должны доехать до слушателя.
  it('copies only kind and ref', () => {
    const target = { kind: 'task' as const, ref: 'AMBT-15', extra: 1 };
    openEntityDrawer(target);
    target.ref = 'AMBT-16';

    expect(lastDetail()).toStrictEqual({ kind: 'task', ref: 'AMBT-15' });
  });

  it('drops an invalid target', () => {
    openEntityDrawer({ kind: 'wiki', ref: 'abc' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('closes with { kind: null }', () => {
    closeEntityDrawer();

    expect(lastDetail()).toStrictEqual({ kind: null });
  });
});

describe('isEntityDrawerTarget', () => {
  it.each([
    [{ kind: 'task', ref: 'AMBT-15' }, true],
    [{ kind: 'task', ref: 'DEV1-7' }, true],
    [{ kind: 'task', ref: 'dev-1' }, false],
    [{ kind: 'task', ref: USER_ID }, false],
    [{ kind: 'task', ref: 'AMBT-0' }, false],
    [{ kind: 'wiki', ref: '128' }, true],
    [{ kind: 'wiki', ref: '0128' }, false],
    [{ kind: 'wiki', ref: '-1' }, false],
    [{ kind: 'wiki', ref: '1234567890123456789' }, false],
    [{ kind: 'user', ref: USER_ID }, true],
    [{ kind: 'user', ref: USER_ID.toUpperCase() }, false],
    [{ kind: 'user', ref: 'me' }, false],
    [{ kind: 'space', ref: '1' }, false],
    [{ kind: 'wiki', ref: 128 }, false],
    [{ kind: null }, false],
    [null, false],
    ['wiki', false],
  ])('%j → %s', (value, expected) => {
    expect(isEntityDrawerTarget(value)).toBe(expected);
  });
});

describe('entity drawer address', () => {
  it('reads the first valid target in the order task, wiki, user', () => {
    expect(readEntityDrawerTarget('?wiki=128')).toStrictEqual({ kind: 'wiki', ref: '128' });
    expect(readEntityDrawerTarget(`?user=${USER_ID}&task=AMBT-15`)).toStrictEqual({
      kind: 'task',
      ref: 'AMBT-15',
    });
    expect(readEntityDrawerTarget(`?wiki=abc&user=${USER_ID}`)).toStrictEqual({
      kind: 'user',
      ref: USER_ID,
    });
    expect(readEntityDrawerTarget(new URLSearchParams({ q: '1' }))).toBeNull();
  });

  it('keeps the params of the product and leaves one drawer with no stale companion', () => {
    expect(
      withEntityDrawerParam('?view=list&task=AMBT-1&comment=c1', {
        kind: 'wiki',
        ref: '128',
      }).toString(),
    ).toBe('view=list&wiki=128');
    expect(withEntityDrawerParam('view=list&wiki=128', null).toString()).toBe('view=list');
    expect(withEntityDrawerParam('', { kind: 'wiki', ref: 'abc' }).toString()).toBe('');
  });

  // Ревью #122: та же задача — подсветка комментария из deep link остаётся.
  it('keeps the companion of the same target and drops it for another one', () => {
    expect(
      withEntityDrawerParam('?task=AMBT-1&comment=c1', { kind: 'task', ref: 'AMBT-1' }).toString(),
    ).toBe('comment=c1&task=AMBT-1');
    expect(
      withEntityDrawerParam('?task=AMBT-1&comment=c1', { kind: 'task', ref: 'AMBT-2' }).toString(),
    ).toBe('task=AMBT-2');
  });

  it('builds the href from the given location', () => {
    expect(
      entityDrawerHref(
        { kind: 'user', ref: USER_ID },
        { pathname: '/tracker/boards/7', search: '?view=list&task=AMBT-1' },
      ),
    ).toBe(`/tracker/boards/7?view=list&user=${USER_ID}`);
  });

  it('builds the href from window.location by default', () => {
    window.history.pushState({}, '', '/wiki/p/12?history=1');

    expect(entityDrawerHref({ kind: 'task', ref: 'AMBT-15' })).toBe(
      '/wiki/p/12?history=1&task=AMBT-15',
    );
  });
});

/** Ссылка своего стенда — упоминание (ADR-074, решение 11, шаги разбора). */
describe('readEntityLinkTarget', () => {
  const ORIGIN = 'https://ambt.dev';
  const task = (ref: string) => ({ kind: 'task', ref });
  const page = (ref: string) => ({ kind: 'wiki', ref });

  it.each([
    // Кандидаты: точный путь и параметр шторки на пути любого продукта.
    ['https://ambt.dev/tracker/t/TEST-16', task('TEST-16')],
    ['https://ambt.dev/wiki/p/21', page('21')],
    ['https://ambt.dev/tracker/boards/7?task=DEV-3', task('DEV-3')],
    ['https://ambt.dev/home?wiki=128', page('128')],
    ['https://ambt.dev:443/wiki/p/21', page('21')],
    // Выбор: query шторки раньше пути, `task` раньше `wiki`.
    ['https://ambt.dev/wiki/p/21?task=TEST-16', task('TEST-16')],
    ['https://ambt.dev/tracker/t/TEST-16?wiki=5', page('5')],
    ['https://ambt.dev/home?wiki=5&task=TEST-16', task('TEST-16')],
    [`https://ambt.dev/wiki/p/21?wiki=5&user=${USER_ID}`, page('5')],
    // Некорректный параметр шторки не кандидат — остаётся путь.
    ['https://ambt.dev/wiki/p/21?task=abc', page('21')],
  ])('%s → %j', (href, expected) => {
    expect(readEntityLinkTarget(href, ORIGIN)).toStrictEqual(expected);
  });

  it.each([
    // Чужой стенд: домен, порт, схема.
    'https://ambt.app/tracker/t/TEST-16',
    'https://ambt.dev:8443/wiki/p/21',
    'http://ambt.dev/wiki/p/21',
    'https://evil.ambt.dev/wiki/p/21',
    // Отсечь: фрагмент, параметр вида, лишний сегмент.
    'https://ambt.dev/wiki/p/21#h-1',
    'https://ambt.dev/wiki/p/21#',
    'https://ambt.dev/tracker/t/TEST-16?comment=c1',
    'https://ambt.dev/tracker/boards/7?task=DEV-3&comment=c1',
    'https://ambt.dev/wiki/p/21?version=3',
    'https://ambt.dev/wiki/p/21?history',
    'https://ambt.dev/tracker?q=TEST-16',
    'https://ambt.dev/wiki/p/21/history',
    'https://ambt.dev/wiki/p/21/',
    'https://ambt.dev/tracker/t/TEST-16/edit',
    // Человек и организация: шторка называет их, а не фон.
    `https://ambt.dev/wiki/p/21?user=${USER_ID}`,
    'https://ambt.dev/tracker/t/TEST-16?organization=1',
    `https://ambt.dev/home?user=${USER_ID}`,
    // Не сущность или не та форма.
    'https://ambt.dev/tracker/boards/7',
    'https://ambt.dev/tracker/t/test-16',
    'https://ambt.dev/tracker/t/TEST-0',
    'https://ambt.dev/wiki/p/021',
    'https://ambt.dev/wiki/p/1234567890123456789',
    'https://ambt.dev/home?wiki=abc',
    'https://ambt.dev/Wiki/p/21',
    // Не абсолютный http(s) адрес и учётные данные в адресе.
    '/wiki/p/21',
    'wiki/p/21',
    'javascript:alert(1)',
    'https://user:pw@ambt.dev/wiki/p/21',
    '',
  ])('%s → null', (href) => {
    expect(readEntityLinkTarget(href, ORIGIN)).toBeNull();
  });

  it('normalises the given origin and takes location.origin without it', () => {
    expect(readEntityLinkTarget('https://ambt.dev/wiki/p/21', 'https://ambt.dev/')).toStrictEqual(
      page('21'),
    );
    expect(readEntityLinkTarget('https://ambt.dev/wiki/p/21', 'not a url')).toBeNull();
    expect(readEntityLinkTarget(`${window.location.origin}/wiki/p/7`)).toStrictEqual(page('7'));
  });
});
