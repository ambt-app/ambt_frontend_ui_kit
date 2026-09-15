import { actionSheetClassNames } from './classNames';
import type {
  ActionSheetItemTone,
  ActionSheetItemView,
  ActionSheetItemViewInput,
  ActionSheetView,
  ActionSheetViewInput,
} from './model/types';

const toneClass: Record<ActionSheetItemTone, string> = {
  normal: actionSheetClassNames.itemNormal,
  danger: actionSheetClassNames.itemDanger,
};

export const resolveActionSheetView = ({
  hasTitle = false,
  className,
}: ActionSheetViewInput): ActionSheetView => ({
  className: [actionSheetClassNames.root, className].filter(Boolean).join(' '),
  grabberClassName: actionSheetClassNames.grabber,
  handleClassName: actionSheetClassNames.handle,
  contentClassName: actionSheetClassNames.content,
  titleClassName: actionSheetClassNames.title,
  showTitle: hasTitle,
  role: 'menu',
});

export const resolveActionSheetItemView = ({
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  hasIcon = false,
  hasTrailing = false,
  hasHint = false,
  className,
}: ActionSheetItemViewInput): ActionSheetItemView => ({
  // Выключенный пункт вытесняет тон, а не складывается с ним: в макете Disabled
  // стоит на той же оси Tone, что Normal и Danger. Так же устроен PopupItem —
  // и так цвет не зависит от порядка правил в styles.scss.
  className: [
    actionSheetClassNames.item,
    disabled ? actionSheetClassNames.itemDisabled : toneClass[tone],
    hasHint && actionSheetClassNames.itemWithHint,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconClassName: actionSheetClassNames.itemIcon,
  textClassName: actionSheetClassNames.itemText,
  labelClassName: actionSheetClassNames.itemLabel,
  hintClassName: actionSheetClassNames.itemHint,
  trailingClassName: actionSheetClassNames.itemTrailing,
  showIcon: hasIcon,
  showHint: hasHint,
  showTrailing: hasTrailing,
  role: 'menuitem',
  disabled: disabled && !focusableWhenDisabled,
  ariaDisabled: disabled && focusableWhenDisabled ? 'true' : undefined,
});
