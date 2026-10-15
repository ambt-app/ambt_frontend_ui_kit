import { CheckIcon, CloseIcon, InfoIcon, WarningIcon } from '@ambt-app/icons/react';
import { type FC, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toastClassNames as cn, resolveToastView } from '../../core';
import type { ToastProps, ToastType } from './model/types';

/** Имя exit-keyframe — фильтруем bubbled animationend от детей. */
export const TOAST_EXIT_ANIMATION = 'ambt-toast-exit';

const isToastExitAnimation = (animationName: string): boolean =>
  animationName.split(',').some((name) => name.trim() === TOAST_EXIT_ANIMATION);

const StatusIcon: FC<{ type: ToastType }> = ({ type }) => {
  const props = { width: 18, height: 18, 'aria-hidden': true as const };
  switch (type) {
    case 'success':
      return <CheckIcon {...props} />;
    case 'error':
      return <CloseIcon {...props} />;
    case 'warning':
      return <WarningIcon {...props} />;
    case 'info':
      return <InfoIcon {...props} />;
  }
};

export const Toast: FC<ToastProps & { onExitComplete?: () => void }> = ({
  type = 'info',
  title,
  description,
  showExpandToggle: showExpandToggleProp,
  expanded = false,
  exiting = false,
  entering = false,
  closeLabel,
  expandLabel,
  collapseLabel,
  actionLabel,
  onClose,
  onAction,
  onExpandChange,
  onPauseTimer,
  onResumeTimer,
  onExitComplete,
  className,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...rest
}) => {
  const rootRef = useRef<HTMLLIElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [truncated, setTruncated] = useState(false);

  useLayoutEffect(() => {
    const node = descriptionRef.current;
    if (!node || !description || expanded) {
      setTruncated(false);
      return;
    }

    const measure = () => {
      setTruncated(node.scrollHeight > node.clientHeight + 1);
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [description, expanded]);

  // Native listener: React onAnimationEnd в jsdom не доставляется.
  useEffect(() => {
    if (!exiting) {
      return;
    }
    const node = rootRef.current;
    if (!node) {
      return;
    }

    const onEnd = (event: globalThis.AnimationEvent) => {
      if (event.target !== node) {
        return;
      }
      if (event.animationName && !isToastExitAnimation(event.animationName)) {
        return;
      }
      onExitComplete?.();
    };

    node.addEventListener('animationend', onEnd);
    return () => node.removeEventListener('animationend', onEnd);
  }, [exiting, onExitComplete]);

  const showExpandToggle =
    showExpandToggleProp ?? (Boolean(description) && (expanded || truncated));

  const view = resolveToastView({
    type,
    hasDescription: Boolean(description),
    showExpandToggle,
    expanded,
    exiting,
    entering,
    className,
  });

  const expandLabelText: ReactNode =
    view.expandLabelKey === 'collapse' ? collapseLabel : expandLabel;

  return (
    <li
      {...rest}
      ref={rootRef}
      className={view.className}
      role={view.role}
      aria-atomic="true"
      onMouseEnter={(event) => {
        onPauseTimer?.();
        onMouseEnter?.(event);
      }}
      onMouseLeave={(event) => {
        onResumeTimer?.();
        onMouseLeave?.(event);
      }}
      onFocus={(event) => {
        onPauseTimer?.();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        onResumeTimer?.();
        onBlur?.(event);
      }}
    >
      <div className={view.accentClassName} aria-hidden="true" />
      <div className={cn.content}>
        <div className={cn.header}>
          <span className={view.iconClassName}>
            <StatusIcon type={type} />
          </span>
          <p className={cn.title}>{title}</p>
          <button type="button" className={cn.close} aria-label={closeLabel} onClick={onClose}>
            <CloseIcon width={16} height={16} aria-hidden />
          </button>
        </div>
        {/* Действие — ссылкой под описанием, на месте «Ещё» (WK-24.5); тост без
            описания держит под заголовком одну ссылку. */}
        {view.showDescription || actionLabel ? (
          <div className={cn.descriptionWrap}>
            {view.showDescription ? (
              <p
                ref={descriptionRef}
                className={[cn.description, expanded ? null : cn.descriptionClamped]
                  .filter(Boolean)
                  .join(' ')}
              >
                {description}
              </p>
            ) : null}
            {view.showExpandToggle ? (
              <button
                type="button"
                className={view.expandClassName}
                onClick={() => onExpandChange?.(!expanded)}
              >
                {expandLabelText}
              </button>
            ) : null}
            {actionLabel ? (
              <button type="button" className={cn.action} onClick={onAction}>
                {actionLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
};
