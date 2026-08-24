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
  hasIcon = false,
  hasTrailing = false,
  className,
}: ActionSheetItemViewInput): ActionSheetItemView => ({
  // Тон остаётся на выключенном пункте: в стилях `--disabled` идёт последним
  // и перебивает его, а адаптеру не приходится знать про этот приоритет.
  className: [
    actionSheetClassNames.item,
    toneClass[tone],
    disabled ? actionSheetClassNames.itemDisabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconClassName: actionSheetClassNames.itemIcon,
  labelClassName: actionSheetClassNames.itemLabel,
  trailingClassName: actionSheetClassNames.itemTrailing,
  showIcon: hasIcon,
  showTrailing: hasTrailing,
  role: 'menuitem',
  disabled,
});
