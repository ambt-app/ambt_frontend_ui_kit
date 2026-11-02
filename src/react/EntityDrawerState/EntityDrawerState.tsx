import { LockIcon, TrashIcon, UserIcon, WarningIcon } from '@ambt-app/icons/react';
import { type FC, useId } from 'react';
import { ENTITY_DRAWER_STATE_TITLES, resolveEntityDrawerStateView } from '../../core';
import { Button } from '../Button';
import { Spinner } from '../Spinner';
import type { EntityDrawerStateProps } from './model/types';

const ICONS = { lock: LockIcon, trash: TrashIcon, warning: WarningIcon, user: UserIcon } as const;

/**
 * Общий вид состояний шторки сущности (ADR-074, решение 3, п. 8): «Нет
 * доступа», «Удалено», «Не удалось загрузить» с «Повторить», «Бывший
 * участник» и загрузка. Логика — в ядре (`core/EntityDrawerState`).
 *
 * Корень — `role="status"`: смена состояния в открытой шторке (загрузка →
 * «Нет доступа») слышна скринридеру. Заголовок — `h2`, как у шапки шторки.
 */
export const EntityDrawerState: FC<EntityDrawerStateProps> = ({
  state,
  title,
  description,
  onClose,
  closeLabel = 'Close',
  onRetry,
  retryLabel = 'Retry',
  className,
  ...rest
}) => {
  const view = resolveEntityDrawerStateView({
    state,
    hasClose: Boolean(onClose),
    hasRetry: Boolean(onRetry),
    className,
  });
  const titleId = useId();
  const Icon = view.icon ? ICONS[view.icon] : null;
  const heading = title ?? ENTITY_DRAWER_STATE_TITLES[state];

  return (
    // Атрибуты потребителя — первыми: переданный `role` или `aria-*` не
    // заменит статус и его имя по заголовку.
    <div
      {...rest}
      role="status"
      aria-labelledby={titleId}
      aria-busy={view.showSpinner || undefined}
      className={view.rootClassName}
    >
      {view.showClose ? (
        <div className={view.topClassName}>
          <button type="button" className={view.closeClassName} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </button>
        </div>
      ) : null}
      <div className={view.bodyClassName}>
        {/* Статус уже у корня: второй role="status" повторил бы объявление. */}
        {view.showSpinner ? <Spinner aria-hidden="true" label={heading} /> : null}
        {Icon ? (
          <span className={view.iconClassName} aria-hidden="true">
            <Icon width={32} height={32} />
          </span>
        ) : null}
        <h2 id={titleId} className={view.titleClassName}>
          {heading}
        </h2>
        {description ? <p className={view.textClassName}>{description}</p> : null}
        {view.showRetry ? (
          <div className={view.actionsClassName}>
            <Button variant="secondary" onClick={onRetry}>
              {retryLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
};
