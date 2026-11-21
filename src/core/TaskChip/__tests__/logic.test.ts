import { describe, expect, it } from 'vitest';
import { taskChipClassNames } from '../classNames';
import { resolveTaskChipLabel, resolveTaskChipView } from '../logic';

describe('resolveTaskChipView', () => {
  // WK-09.1: тип, ключ, название, точка и слово.
  it('shows the type, the title and the status dot of a live task', () => {
    const view = resolveTaskChipView({
      type: 'story',
      statusTone: 'progress',
      hasTitle: true,
      hasStatus: true,
    });

    expect(view.rootClassName).toBe(taskChipClassNames.root);
    expect(view.typeClassName).toBe(`${taskChipClassNames.type} ${taskChipClassNames.typeStory}`);
    expect(view.dotClassName).toBe(`${taskChipClassNames.dot} ${taskChipClassNames.dotProgress}`);
    expect(view).toMatchObject({
      showType: true,
      showTitle: true,
      showStatus: true,
      showDot: true,
    });
  });

  // WK-09.3: нет доступа — только ключ.
  it('keeps only the key without access to the tracker', () => {
    expect(resolveTaskChipView({ hasTitle: false, hasStatus: false })).toMatchObject({
      showType: false,
      showTitle: false,
      showStatus: false,
      showDot: false,
    });
  });

  // WK-09.4: пунктир, без иконки и точки, слово «в архиве».
  it('drops the type and the dot of an archived task', () => {
    const view = resolveTaskChipView({
      type: 'task',
      archived: true,
      hasTitle: true,
      hasStatus: true,
    });

    expect(view.rootClassName).toBe(`${taskChipClassNames.root} ${taskChipClassNames.archived}`);
    expect(view).toMatchObject({ showType: false, showStatus: true, showDot: false });
  });

  // AMBT-171: без доступа и удалённая — только ключ и состояние, архив не виден.
  it.each([
    ['noAccess', taskChipClassNames.noAccess, 'lock'],
    ['deleted', taskChipClassNames.deleted, null],
  ] as const)('keeps only the key and the state of a %s task', (unavailable, className, icon) => {
    const view = resolveTaskChipView({
      type: 'bug',
      archived: true,
      unavailable,
      hasTitle: true,
      hasStatus: true,
    });

    expect(view.rootClassName).toBe(`${taskChipClassNames.root} ${className}`);
    expect(view).toMatchObject({
      stateIcon: icon,
      interactive: false,
      showState: true,
      showType: false,
      showTitle: false,
      showStatus: false,
      showDot: false,
    });
  });
});

describe('resolveTaskChipLabel', () => {
  it('reads the key, the whole title and the status', () => {
    expect(
      resolveTaskChipLabel({
        taskKey: 'DEV-14',
        title: 'Перенести авторизацию на новый шлюз',
        status: 'В работе',
      }),
    ).toBe('DEV-14 · Перенести авторизацию на новый шлюз · В работе');
    expect(resolveTaskChipLabel({ taskKey: 'OPS-7' })).toBe('OPS-7');
  });

  it('reads only the key and the state of an unavailable task', () => {
    expect(
      resolveTaskChipLabel({
        taskKey: 'SEC-2',
        title: 'Секрет',
        status: 'В работе',
        unavailable: 'noAccess',
        stateLabel: 'Нет доступа',
      }),
    ).toBe('SEC-2 · Нет доступа');
  });
});

describe('resolveTaskChipView — size', () => {
  it('adds the compact class only for the compact size', () => {
    expect(resolveTaskChipView({ hasTitle: true, hasStatus: false }).rootClassName).toBe(
      taskChipClassNames.root,
    );
    expect(
      resolveTaskChipView({ size: 'compact', hasTitle: true, hasStatus: false }).rootClassName,
    ).toBe(`${taskChipClassNames.root} ${taskChipClassNames.compact}`);
  });
});
