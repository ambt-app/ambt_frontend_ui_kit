import { CloseIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveChipView } from '../../core/Chip';
import type { ChipProps } from './model/types';

export const Chip: FC<ChipProps> = ({
  children,
  size = 'sm',
  avatar,
  dismissible,
  onDismiss,
  dot = false,
  disabled = false,
  gone = false,
  dismissDisabled = false,
  dismissLabel = 'Remove',
  dismissButtonProps,
  className,
  ...rest
}) => {
  const showDismiss = dismissible ?? Boolean(onDismiss);
  const view = resolveChipView({
    size,
    dismissible: showDismiss,
    dot,
    disabled,
    gone,
    dismissDisabled,
    className,
  });

  return (
    <span {...rest} className={view.rootClassName}>
      {avatar ? (
        <span className={view.avatarClassName} aria-hidden="true">
          {avatar}
        </span>
      ) : null}
      {view.showDot ? <span className={view.dotClassName} aria-hidden="true" /> : null}
      <span className={view.labelClassName}>{children}</span>
      {view.showDismiss ? (
        <button
          type="button"
          {...dismissButtonProps}
          className={[view.dismissClassName, dismissButtonProps?.className]
            .filter(Boolean)
            .join(' ')}
          disabled={view.isDismissDisabled || dismissButtonProps?.disabled}
          aria-label={dismissButtonProps?.['aria-label'] ?? dismissLabel}
          onClick={(event) => {
            // Не всплывать к Select field — иначе dismiss ещё и тоглит open.
            event.stopPropagation();
            dismissButtonProps?.onClick?.(event);
            if (!event.defaultPrevented) {
              onDismiss?.();
            }
          }}
        >
          <CloseIcon width={12} height={12} />
        </button>
      ) : null}
    </span>
  );
};
