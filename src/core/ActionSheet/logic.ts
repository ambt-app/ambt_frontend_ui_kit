import { resolveCheckSlotView, resolveSelectionSlotView } from '../shared/selection';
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
  selected,
  checked,
  checkRole,
  hasIcon = false,
  hasTrailing = false,
  hasHint = false,
  className,
}: ActionSheetItemViewInput): ActionSheetItemView => {
  const selection = resolveSelectionSlotView(selected);
  const check = resolveCheckSlotView(checked, checkRole);
  return {
    // Выключенный пункт вытесняет тон, а не складывается с ним: в макете Disabled
    // стоит на той же оси Tone, что Normal и Danger. Так же устроен PopupItem —
    // и так цвет не зависит от порядка правил в styles.scss.
    className: [
      actionSheetClassNames.item,
      disabled ? actionSheetClassNames.itemDisabled : toneClass[tone],
      selection.showDot && actionSheetClassNames.itemSelected,
      hasHint && actionSheetClassNames.itemWithHint,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    iconClassName: actionSheetClassNames.itemIcon,
    selectionClassName: selection.slotClassName,
    selectionDotClassName: selection.dotClassName,
    textClassName: actionSheetClassNames.itemText,
    labelClassName: actionSheetClassNames.itemLabel,
    hintClassName: actionSheetClassNames.itemHint,
    trailingClassName: actionSheetClassNames.itemTrailing,
    showSelection: selection.showSlot,
    showSelectionDot: selection.showDot,
    showIcon: hasIcon,
    showHint: hasHint,
    showTrailing: hasTrailing,
    checkClassName: check.slotClassName,
    checkIconClassName: check.iconClassName,
    showCheck: check.showSlot,
    showCheckIcon: check.showIcon,
    role: check.role,
    ariaChecked: check.ariaChecked,
    disabled: disabled && !focusableWhenDisabled,
    ariaDisabled: disabled && focusableWhenDisabled ? 'true' : undefined,
  };
};
