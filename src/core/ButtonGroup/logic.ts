import { buttonGroupClassNames } from './classNames';
import type { ButtonGroupView, ButtonGroupViewInput } from './model/types';

export const resolveButtonGroupView = ({
  active = false,
  className,
}: ButtonGroupViewInput): ButtonGroupView => ({
  className: [buttonGroupClassNames.root, className].filter(Boolean).join(' '),
  dataActive: active ? 'true' : undefined,
});
