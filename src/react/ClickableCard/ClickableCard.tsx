import type { FC } from 'react';
import { clickableCardClassNames, resolveClickableCardView } from '../../core';
import type { ClickableCardProps } from './model/types';

/**
 * Плитка-действие: геометрия карточки, пустая середина с иконкой и подписью.
 *
 * Рендерится `button`, а не `div` с обработчиком: это действие, и клавиатура,
 * фокус и роль должны достаться от платформы. `type="button"` по умолчанию —
 * внутри формы кнопка без типа отправляет её.
 */
export const ClickableCard: FC<ClickableCardProps> = ({
  icon,
  children,
  className,
  type = 'button',
  ...rest
}) => {
  const view = resolveClickableCardView({
    // `false` — типичный результат `{cond && node}`: слот не нужен.
    hasIcon: icon != null && icon !== false,
    hasLabel: children != null && children !== false,
    className,
  });

  return (
    <button {...rest} type={type} className={view.className}>
      <span className={clickableCardClassNames.content}>
        {view.showIcon ? <span className={clickableCardClassNames.icon}>{icon}</span> : null}
        {view.showLabel ? <span className={clickableCardClassNames.label}>{children}</span> : null}
      </span>
    </button>
  );
};
