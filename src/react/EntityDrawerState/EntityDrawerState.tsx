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
 * Живой регион — панель (EntityDrawer: `role` у панели), а не корень: шапка
 * сущности с «Открыть в вики» (`header`) при смене состояния не зачитывается.
 * Регион — один узел и у скелета загрузки, и у панели: смена состояния — смена
 * его содержимого, и скринридер её слышит. `role="status"`, у сбоя с
 * «Повторить» — `alert`. Заголовок панели — `h2`, как у шапки шторки; с
 * `header` заголовок сущности — в шапке, и второго `h2` у панели нет.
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
  framed = true,
  className,
  ...rest
}) => {
  const view = resolveEntityDrawerStateView({
    state,
    hasRetry: Boolean(onRetry),
    framed,
    className,
  });
  const titleId = useId();
  const Icon = view.icon ? ICONS[view.icon] : null;
  const heading = title ?? ENTITY_DRAWER_STATE_TITLES[state];
  const hasAction = hasContent(action);

  const withHeader = !view.showSkeleton && hasContent(header);
  const Title = withHeader ? 'p' : 'h2';
  // В раме «Закрыть» — у рамы, и пустая шапка не рисуется. Своя раскладка
  // держит шапку всегда: её поля 26 — отступ панели сверху (ревью #128).
  const showClose = framed && Boolean(onClose);
  const showHead = framed || view.showSkeleton || withHeader;

  return (
    // Атрибуты потребителя — на корне: статус и его имя живут на панели, и
    // переданный `role` или `aria-*` их не заменит.
    <div {...rest} className={view.rootClassName}>
      {showHead ? (
        <div className={cls.head}>
          {view.showSkeleton ? (
            <div className={cls.skeleton} aria-hidden="true">
              {shape === 'person' ? <span className={`${cls.bar} ${cls.barAvatar}`} /> : null}
              {shape === 'page' ? <span className={`${cls.bar} ${cls.barOverline}`} /> : null}
              <span className={`${cls.bar} ${cls.barTitle}`} />
              <span className={`${cls.bar} ${cls.barMeta}`} />
            </div>
          ) : withHeader ? (
            <div className={cls.header}>{header}</div>
          ) : null}
          {showClose ? (
            <button type="button" className={cls.close} onClick={onClose}>
              {closeLabel} <span aria-hidden="true">✕</span>
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={cls.body}>
        {/* Скелет и панель — один узел региона: меняются класс и содержимое. */}
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: роль — status или alert, обе принимают aria-labelledby; линтер не видит значения выражения */}
        <div
          role={view.role}
          aria-labelledby={view.showSkeleton ? undefined : titleId}
          aria-label={view.showSkeleton ? heading : undefined}
          aria-busy={view.showSkeleton || undefined}
          className={view.showSkeleton ? cls.skeleton : cls.panel}
        >
          {view.showSkeleton ? (
            <>
              <span className={`${cls.bar} ${cls.barLine}`} />
              <span className={`${cls.bar} ${cls.barLine}`} />
              <span className={`${cls.bar} ${cls.barLine}`} />
            </>
          ) : (
            <>
              {Icon ? (
                <span className={cls.icon} aria-hidden="true">
                  <Icon width={24} height={24} />
                </span>
              ) : null}
              <Title id={titleId} className={cls.title}>
                {heading}
              </Title>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};
