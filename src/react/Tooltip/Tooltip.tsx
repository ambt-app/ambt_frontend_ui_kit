import type { FC } from 'react';
import { resolveTooltipView } from '../../core/Tooltip';
import type { TooltipProps } from './model/types';

// Компонент презентационный — это осознанное решение, а не незаконченность:
// в макете есть только пузырь, а позицию, показ по наведению и таймауты
// держит потребитель. Так подсказку можно повесить и на пункт меню, и на кнопку,
// не таща в ui-kit ни якорь, ни слой, ни свою модель наведения.
export const Tooltip: FC<TooltipProps> = ({ className, children, ...rest }) => {
  const view = resolveTooltipView({ className });

  return (
    <div {...rest} className={view.className} role={view.role}>
      {children}
    </div>
  );
};
