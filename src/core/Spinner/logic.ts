import { spinnerClassNames } from './classNames';
import type { SpinnerSize, SpinnerTone, SpinnerView, SpinnerViewInput } from './model/types';

const sizeClass: Record<SpinnerSize, string> = {
  12: spinnerClassNames.size12,
  14: spinnerClassNames.size14,
};

const toneClass: Record<SpinnerTone, string> = {
  default: spinnerClassNames.default,
  'on-color': spinnerClassNames.onColor,
};

export const resolveSpinnerView = ({
  size = 14,
  tone = 'default',
  label = 'Загрузка',
  className,
}: SpinnerViewInput): SpinnerView => ({
  className: [spinnerClassNames.root, sizeClass[size], toneClass[tone], className]
    .filter(Boolean)
    .join(' '),
  labelClassName: spinnerClassNames.label,
  role: 'status',
  label,
});
