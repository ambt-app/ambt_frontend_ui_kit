import { avatarClassNames } from '../Avatar/classNames';
import { avatarStackClassNames } from './classNames';
import type {
  AvatarStackLabelInput,
  AvatarStackLayout,
  AvatarStackLayoutInput,
  AvatarStackRing,
  AvatarStackSize,
  AvatarStackView,
  AvatarStackViewInput,
} from './model/types';

/** До трёх плашек, дальше «+N» (K-13, NF-08.1). */
export const AVATAR_STACK_DEFAULT_MAX = 3;

const ringClass: Record<AvatarStackRing, string> = {
  panel: avatarStackClassNames.ringPanel,
  page: avatarStackClassNames.ringPage,
  surface: avatarStackClassNames.ringSurface,
};

const sizeClass: Record<AvatarStackSize, string> = {
  20: avatarClassNames.size20,
  24: avatarClassNames.size24,
  26: avatarClassNames.size26,
  28: avatarClassNames.size28,
  30: avatarClassNames.size30,
};

const normalizeMax = (max: number | undefined): number =>
  Math.max(1, Math.floor(max ?? AVATAR_STACK_DEFAULT_MAX));

/**
 * Сколько плашек и какое N у «+N» (K-13): людей не больше `max` — все
 * плашками; больше — `max` плашек и «+N» с остатком. 5 наблюдателей — три
 * плашки и «+2» (NF-08.1), 4 — три и «+1».
 */
export const resolveAvatarStackLayout = ({
  count,
  max,
}: AvatarStackLayoutInput): AvatarStackLayout => {
  const limit = normalizeMax(max);
  const total = Math.max(0, Math.floor(count));
  if (total <= limit) {
    return { visible: total, overflow: 0 };
  }
  return { visible: limit, overflow: total - limit };
};

const defaultFormatOverflow = (count: number): string => `and ${count} more`;

/**
 * Доступное имя стопки (NF-08): «Наблюдатели: К. Кузнецова, Д. Соколова,
 * М. Орлов и ещё 2». Плашки скрыты от скринридера — имя стопки и есть её
 * содержание: инициалы «КК, ДС» вслух ничего не говорят. Пустая —
 * «Наблюдатели: Никто не следит».
 */
export const resolveAvatarStackLabel = ({
  names,
  label,
  max,
  emptyText,
  formatOverflow = defaultFormatOverflow,
}: AvatarStackLabelInput): string => {
  const { visible, overflow } = resolveAvatarStackLayout({ count: names.length, max });
  const listed = names.slice(0, visible).join(', ');
  const people =
    names.length === 0
      ? (emptyText ?? '')
      : overflow > 0
        ? `${listed} ${formatOverflow(overflow)}`
        : listed;
  if (!label) {
    return people;
  }
  return people ? `${label}: ${people}` : label;
};

export const resolveAvatarStackView = ({
  size = 26,
  ring = 'panel',
  interactive = false,
  className,
}: AvatarStackViewInput): AvatarStackView => ({
  className: [
    avatarStackClassNames.root,
    ringClass[ring],
    interactive ? avatarStackClassNames.interactive : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  itemClassName: avatarStackClassNames.item,
  // «+N» — плашка той же геометрии, что `Avatar` этого размера, но без тона:
  // краску держит свой класс (непрозрачная подложка, моно).
  moreClassName: [
    avatarClassNames.root,
    sizeClass[size],
    avatarStackClassNames.item,
    avatarStackClassNames.more,
  ].join(' '),
  emptyClassName: avatarStackClassNames.empty,
});
