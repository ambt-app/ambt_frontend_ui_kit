import { toastClassNames } from './classNames';
import type {
  ToastType,
  ToastView,
  ToastViewInput,
  ToastViewportView,
  ToastViewportViewInput,
} from './model/types';

const typeClass: Record<ToastType, string> = {
  success: toastClassNames.success,
  error: toastClassNames.error,
  warning: toastClassNames.warning,
  info: toastClassNames.info,
};

export const resolveToastView = ({
  type = 'info',
  hasDescription = false,
  showExpandToggle = false,
  expanded = false,
  exiting = false,
  entering = false,
  className,
}: ToastViewInput): ToastView => ({
  className: [
    toastClassNames.root,
    typeClass[type],
    expanded ? toastClassNames.expanded : null,
    entering ? toastClassNames.enter : null,
    exiting ? toastClassNames.exit : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  role: type === 'error' ? 'alert' : 'status',
  accentClassName: toastClassNames.accent,
  iconClassName: toastClassNames.icon,
  expandClassName: toastClassNames.expand,
  showDescription: hasDescription,
  showExpandToggle,
  expandLabelKey: expanded ? 'collapse' : 'expand',
});

export const resolveToastViewportView = ({
  position = 'bottom-right',
  className,
}: ToastViewportViewInput): ToastViewportView => ({
  className: [
    toastClassNames.viewport,
    position === 'bottom-right' ? toastClassNames.viewportBottomRight : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
});
