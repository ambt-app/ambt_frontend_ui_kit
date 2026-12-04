import { ArrowIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import {
  groupToggleClassNames as c,
  resolveGroupToggleDotClassName,
  resolveGroupToggleView,
} from '../../core';
import type { GroupToggleProps } from './model/types';

/**
 * Кнопка свёртки группы (ADR-086, р. 9 и 10; ADR-031 р. 2; NF-25). Логика — в
 * ядре (`core/GroupToggle`), здесь — разметка. Пробелы между частями — текстом
 * `{' '}`: во flex их не видно, а в доступном имени они разделяют подпись,
 * пометку и число («К. Кузнецова вы 14»).
 */
export const GroupToggle: FC<GroupToggleProps> = ({
  expanded,
  onExpandedChange,
  label,
  count,
  leading,
  dot,
  tag,
  variant = 'table',
  className,
  onClick,
  ...rest
}) => {
  const view = resolveGroupToggleView({ expanded, variant, className });

  return (
    <button
      {...rest}
      type="button"
      className={view.className}
      aria-expanded={expanded}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          onExpandedChange?.(!expanded);
        }
      }}
    >
      <ArrowIcon className={c.chevron} width={16} height={16} aria-hidden="true" />
      {dot ? (
        <span className={resolveGroupToggleDotClassName(dot)} aria-hidden="true" />
      ) : leading != null ? (
        <span className={c.leading} aria-hidden="true">
          {leading}
        </span>
      ) : null}
      <span className={c.label}>{label}</span>
      {tag != null ? (
        <>
          {' '}
          <span className={c.tag}>{tag}</span>
        </>
      ) : null}{' '}
      <span className={c.count}>{count}</span>
    </button>
  );
};
