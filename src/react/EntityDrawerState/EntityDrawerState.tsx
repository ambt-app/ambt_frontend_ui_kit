import { DeletedIcon, LockIcon, TrashIcon } from '@ambt-app/icons/react';
import { type FC, useId } from 'react';
import {
  entityDrawerStateClassNames as cls,
  ENTITY_DRAWER_STATE_TITLES,
  hasContent,
  resolveEntityDrawerStateView,
} from '../../core';
import { Button } from '../Button';
import type { EntityDrawerStateProps } from './model/types';

const ICONS = { lock: LockIcon, deleted: DeletedIcon, trash: TrashIcon } as const;

/**
 * Общий вид состояний шторки сущности (K-43, EntityDrawer): шапка с
 * «Закрыть ✕» и панель в теле — иконка, заголовок, строка, одно действие;
 * загрузка — скелет шапки и трёх строк. Логика — в ядре
 * (`core/EntityDrawerState`).
 *
 * Панель — `role="status"`, у сбоя с «Повторить» — `alert`: смена состояния
 * в открытой шторке слышна скринридеру. Заголовок — `h2`, как у шапки шторки.
 */
export const EntityDrawerState: FC<EntityDrawerStateProps> = ({
  state,
  title,
  description,
  shape = 'task',
  onClose,
  closeLabel = 'Close',
  onRetry,
  retryLabel = 'Retry',
  action,
  header,
  className,
  ...rest
}) => {
  const view = resolveEntityDrawerStateView({ state, hasRetry: Boolean(onRetry), className });
  const titleId = useId();
  const Icon = view.icon ? ICONS[view.icon] : null;
  const heading = title ?? ENTITY_DRAWER_STATE_TITLES[state];
  const hasAction = hasContent(action);

  return (
    // Атрибуты потребителя — первыми: переданный `role` или `aria-*` не
    // заменит статус и его имя.
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: роль — status или alert, обе принимают aria-labelledby; линтер не видит значения выражения
    <div
      {...rest}
      role={view.role}
      aria-labelledby={view.showSkeleton ? undefined : titleId}
      aria-label={view.showSkeleton ? heading : undefined}
      aria-busy={view.showSkeleton || undefined}
      className={view.rootClassName}
    >
      <div className={cls.head}>
        {view.showSkeleton ? (
          <div className={cls.skeleton} aria-hidden="true">
            {shape === 'person' ? <span className={`${cls.bar} ${cls.barAvatar}`} /> : null}
            {shape === 'page' ? <span className={`${cls.bar} ${cls.barOverline}`} /> : null}
            <span className={`${cls.bar} ${cls.barTitle}`} />
            <span className={`${cls.bar} ${cls.barMeta}`} />
          </div>
        ) : hasContent(header) ? (
          <div className={cls.header}>{header}</div>
        ) : null}
        {onClose ? (
          <button type="button" className={cls.close} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </button>
        ) : null}
      </div>
      <div className={cls.body}>
        {view.showSkeleton ? (
          <div className={cls.skeleton} aria-hidden="true">
            <span className={`${cls.bar} ${cls.barLine}`} />
            <span className={`${cls.bar} ${cls.barLine}`} />
            <span className={`${cls.bar} ${cls.barLine}`} />
          </div>
        ) : (
          <div className={cls.panel}>
            {Icon ? (
              <span className={cls.icon} aria-hidden="true">
                <Icon width={24} height={24} />
              </span>
            ) : null}
            <h2 id={titleId} className={cls.title}>
              {heading}
            </h2>
            {hasContent(description) ? <p className={cls.text}>{description}</p> : null}
            {hasAction ? (
              <div className={cls.action}>{action}</div>
            ) : view.showRetry ? (
              <div className={cls.action}>
                <Button variant="secondary" tone="default" onClick={onRetry}>
                  {retryLabel}
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
