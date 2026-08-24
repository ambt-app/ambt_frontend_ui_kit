import { tooltipClassNames } from './classNames';
import type { TooltipView, TooltipViewInput } from './model/types';

export const resolveTooltipView = ({ className }: TooltipViewInput): TooltipView => ({
  className: [tooltipClassNames.root, className].filter(Boolean).join(' '),
  role: 'tooltip',
});
