import { resolveCheckSlotView, resolveSelectionSlotView } from '../shared/selection';
import { popupClassNames } from './classNames';
import type {
  PopupItemTone,
  PopupItemView,
  PopupItemViewInput,
  PopupView,
  PopupViewInput,
} from './model/types';

const itemToneClass: Record<PopupItemTone, string> = {
  normal: popupClassNames.itemNormal,
  danger: popupClassNames.itemDanger,
  muted: popupClassNames.itemMuted,
};

export const resolvePopupView = ({ className }: PopupViewInput): PopupView => ({
  className: [popupClassNames.root, className].filter(Boolean).join(' '),
  role: 'menu',
});

export const resolvePopupItemView = ({
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  hasIcon = false,
  hasDot = false,
  selected,
  checked,
  checkRole,
  hasCounter = false,
  hasKey = false,
  hasTrailing = false,
  hasHint = false,
  className,
}: PopupItemViewInput): PopupItemView => {
  const selection = resolveSelectionSlotView(selected);
  const check = resolveCheckSlotView(checked, checkRole);
  return {
    // Выключенный пункт вытесняет тон, а не складывается с ним: в макете Disabled
    // стоит на той же оси Tone, и выключенная архивация читается серой, а не красной.
    className: [
      popupClassNames.item,
      disabled ? popupClassNames.itemDisabled : itemToneClass[tone],
      selection.showDot && popupClassNames.itemSelected,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    iconClassName: popupClassNames.itemIcon,
    dotClassName: popupClassNames.itemDot,
    selectionClassName: selection.slotClassName,
    selectionDotClassName: selection.dotClassName,
    textClassName: popupClassNames.itemText,
    labelClassName: popupClassNames.itemLabel,
    hintClassName: popupClassNames.itemHint,
    counterClassName: popupClassNames.itemCounter,
    keyClassName: popupClassNames.itemKey,
    trailingClassName: popupClassNames.itemTrailing,
    showIcon: hasIcon,
    showDot: hasDot,
    showSelection: selection.showSlot,
    showSelectionDot: selection.showDot,
    showHint: hasHint,
    showCounter: hasCounter,
    showKey: hasKey,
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
