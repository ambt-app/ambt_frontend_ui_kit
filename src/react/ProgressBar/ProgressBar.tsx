import type { FC } from 'react';
import { clampProgress, resolveProgressBarView } from '../../core';
import type { ProgressBarProps } from './model/types';

/** Полоса одним отрезком — загрузка вложения, место для файлов. Логика — в ядре. */
export const ProgressBar: FC<ProgressBarProps> = ({ value, tone, size, className, ...rest }) => {
  const view = resolveProgressBarView({ tone, size, className });
  const percent = clampProgress(value);
  return (
    <div
      {...rest}
      className={view.className}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className={view.fillClassName} style={{ width: `${percent}%` }} />
    </div>
  );
};
