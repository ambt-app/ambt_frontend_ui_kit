import { tabsClassNames } from './classNames';
import type {
  TabsDot,
  TabsItem,
  TabsItemView,
  TabsItemViewInput,
  TabsVariant,
  TabsView,
  TabsViewInput,
} from './model/types';

const variantClass: Record<TabsVariant, string> = {
  underline: tabsClassNames.underline,
  segmented: tabsClassNames.segmented,
  // Обычный шрифт — вариант сегментного: рамку и подложку держит его правило.
  'segmented-plain': `${tabsClassNames.segmented} ${tabsClassNames.segmentedPlain}`,
};

const dotClass: Record<TabsDot, string> = {
  neutral: tabsClassNames.dotNeutral,
  accent: tabsClassNames.dotAccent,
  ok: tabsClassNames.dotOk,
};

export const resolveTabsView = ({
  variant = 'underline',
  scrollable,
  className,
}: TabsViewInput): TabsView => ({
  className: [
    tabsClassNames.root,
    variantClass[variant],
    scrollable ? tabsClassNames.scrollable : '',
    className,
  ]
    .filter(Boolean)
    .join(' '),
});

export const resolveTabsItemView = ({
  active,
  disabled,
  dot,
}: TabsItemViewInput): TabsItemView => ({
  className: [
    tabsClassNames.tab,
    active ? tabsClassNames.tabActive : '',
    disabled ? tabsClassNames.tabDisabled : '',
  ]
    .filter(Boolean)
    .join(' '),
  labelClassName: tabsClassNames.label,
  countClassName: tabsClassNames.count,
  dotClassName: dot ? [tabsClassNames.dot, dotClass[dot]].join(' ') : '',
});

/**
 * Следующий доступный пункт при навигации стрелками.
 *
 * Живёт в ядре, а не в адаптере: правило обхода одно на все фреймворки, и
 * вторая копия разошлась бы с первой на первом же выключенном пункте.
 *
 * `step` — направление (`1` / `-1`). Обход круговой: с последнего пункта стрелка
 * вправо ведёт на первый. Выключенные пропускаются; если доступных пунктов
 * кроме текущего нет вовсе, возвращается текущий индекс — иначе цикл был бы
 * бесконечным.
 */
export const nextEnabledTabIndex = (
  items: readonly TabsItem[],
  from: number,
  step: number,
): number => {
  const total = items.length;
  if (total === 0) {
    return from;
  }
  // Активного пункта нет в списке (потребитель прислал чужой id): считать шаг
  // не от чего, поэтому едем на первый доступный. Тихо вернуть `from` нельзя —
  // это -1, и стрелка перестала бы работать вовсе.
  if (from < 0) {
    return edgeEnabledTabIndex(items, 'first');
  }
  for (let offset = 1; offset <= total; offset += 1) {
    // `+ total` хватает: `from` неотрицателен, а `step * offset` не меньше
    // `-total`, поэтому сумма не уходит ниже нуля.
    const index = (from + step * offset + total) % total;
    if (!items[index]?.disabled) {
      return index;
    }
  }
  return from;
};

/**
 * Первый или последний доступный пункт — для Home и End.
 *
 * `edge` задаёт край: `'first'` идёт слева, `'last'` — справа. Оба
 * пропускают выключенные.
 */
export const edgeEnabledTabIndex = (items: readonly TabsItem[], edge: 'first' | 'last'): number => {
  const indexes = items.map((_, index) => index);
  const order = edge === 'first' ? indexes : indexes.reverse();
  for (const index of order) {
    if (!items[index]?.disabled) {
      return index;
    }
  }
  return 0;
};

/**
 * Идентификатор элемента-пункта: `<префикс>-<id пункта>`.
 *
 * Нужен обеим сторонам связи. Ряд ставит его кнопке, а потребитель — тому же
 * значению в `aria-labelledby` своей панели: без него панель объявлена как
 * управляемая, но не говорит, какой вкладкой. Собирается функцией, а не
 * договорённостью о формате, чтобы формат нельзя было разойтись.
 */
export const tabsItemElementId = (idPrefix: string, itemId: string): string =>
  `${idPrefix}-${itemId}`;
