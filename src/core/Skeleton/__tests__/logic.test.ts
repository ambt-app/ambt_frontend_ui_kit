import { describe, expect, it } from 'vitest';
import { skeletonClassNames } from '../classNames';
import { resolveSkeletonView } from '../logic';
import type { SkeletonBlockClassNames } from '../model/types';

/**
 * Модификаторы каждой заглушки, выписанные из макета отдельно от `logic.ts`.
 * Если кто-то уронит `--pill` у роли или повесит его на дату — упадёт здесь,
 * а не всплывёт скруглением не того угла на проде.
 */
const expectedModifiers: Record<keyof SkeletonBlockClassNames, string[]> = {
  title: [skeletonClassNames.blockTitle],
  prefix: [skeletonClassNames.blockPrefix, skeletonClassNames.blockPill],
  meta: [skeletonClassNames.blockMeta, skeletonClassNames.blockPill],
  date: [skeletonClassNames.blockDate],
  key: [skeletonClassNames.blockKey],
  line: [skeletonClassNames.blockLine],
  lineShort: [skeletonClassNames.blockLineShort],
  // Квадрат, а не круг: у настоящего аватара размера 20 радиус `--rb`.
  assigneeAvatar: [skeletonClassNames.blockAssigneeAvatar],
  assignee: [skeletonClassNames.blockAssignee],
  avatar: [skeletonClassNames.blockAvatar, skeletonClassNames.blockCircle],
  name: [skeletonClassNames.blockName],
  role: [skeletonClassNames.blockRole, skeletonClassNames.blockPill],
  joined: [skeletonClassNames.blockJoined],
};

describe('resolveSkeletonView', () => {
  it('defaults to the board tile shape', () => {
    const view = resolveSkeletonView({});

    expect(view.className).toBe(`${skeletonClassNames.root} ${skeletonClassNames.boardTile}`);
    expect(view.shape).toBe('board-tile');
  });

  it('applies the kanban card shape', () => {
    const view = resolveSkeletonView({ shape: 'kanban-card' });

    expect(view.className).toBe(`${skeletonClassNames.root} ${skeletonClassNames.kanbanCard}`);
    expect(view.shape).toBe('kanban-card');
  });

  it('applies the table row shape', () => {
    const view = resolveSkeletonView({ shape: 'table-row' });

    expect(view.className).toBe(`${skeletonClassNames.root} ${skeletonClassNames.tableRow}`);
    expect(view.shape).toBe('table-row');
  });

  it('appends the consumer className after the component classes', () => {
    const view = resolveSkeletonView({ shape: 'table-row', className: 'board-grid__item' });

    expect(view.className).toBe(
      `${skeletonClassNames.root} ${skeletonClassNames.tableRow} board-grid__item`,
    );
  });

  it('composes every block from the base class and the modifiers of its slot', () => {
    const { blockClassNames } = resolveSkeletonView({});

    for (const slot of Object.keys(expectedModifiers) as (keyof SkeletonBlockClassNames)[]) {
      expect(blockClassNames[slot]).toBe(
        [skeletonClassNames.block, ...expectedModifiers[slot]].join(' '),
      );
    }
  });

  it('keeps the layout helpers out of the pulsing block class', () => {
    const view = resolveSkeletonView({});

    // Распорка и обёртки не заглушки: попадёт `__block` — начнут пульсировать пустоты.
    for (const helper of [view.topClassName, view.rowClassName, view.spacerClassName]) {
      expect(helper.split(' ')).not.toContain(skeletonClassNames.block);
    }
  });

  it('hides the skeleton from assistive tech', () => {
    expect(resolveSkeletonView({}).ariaHidden).toBe(true);
  });
});
