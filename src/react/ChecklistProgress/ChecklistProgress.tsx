import { ChecklistIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { checklistProgressClassNames, resolveChecklistProgressView } from '../../core';
import type { ChecklistProgressProps } from './model/types';

/**
 * Прогресс чек-листа описания (K-56; ADR-078, решение 8): значок «3/5» и строка
 * «3 из 5» с полосой. Без пунктов — ничего; все отмечены — тон «готово».
 */
export const ChecklistProgress: FC<ChecklistProgressProps> = ({
  done,
  total,
  variant = 'badge',
  label,
  text,
  className,
  ...rest
}) => {
  const view = resolveChecklistProgressView({ done, total, variant, className });
  if (!view.visible) {
    return null;
  }
  const name =
    label ??
    (view.complete
      ? `Checklist: all ${view.total} checked`
      : `Checklist: ${view.done} of ${view.total} checked`);
  const icon = <ChecklistIcon aria-hidden className={checklistProgressClassNames.icon} />;
  if (variant === 'bar') {
    return (
      <span
        {...rest}
        className={view.className}
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={view.total}
        aria-valuenow={view.done}
      >
        {icon}
        <span aria-hidden="true" className={checklistProgressClassNames.text}>
          {text ?? `${view.done} of ${view.total}`}
        </span>
        <span aria-hidden="true" className={checklistProgressClassNames.track}>
          <span
            className={checklistProgressClassNames.fill}
            style={{ width: `${view.percent}%` }}
          />
        </span>
      </span>
    );
  }
  return (
    <span {...rest} className={view.className} role="img" aria-label={name}>
      {icon}
      <span aria-hidden="true" className={checklistProgressClassNames.text}>
        {`${view.done}/${view.total}`}
      </span>
    </span>
  );
};
