import type { FC } from 'react';
import { entityDrawerFrameClassNames as cls, hasContent } from '../../core';
import { Button } from '../Button';
import type { EntityDrawerFrameProps, EntityDrawerHeadingProps } from './model/types';

const join = (...names: (string | false | null | undefined)[]): string =>
  names.filter(Boolean).join(' ');

/**
 * Рама шторки сущности (K-48, EntityDrawer): шапка — сведения слева, действия
 * и «Закрыть ✕» справа (`Button` link muted, на ≤ 767 цель 44), — и тело с
 * прокруткой.
 * Хост кладёт экспоз в `Drawer flush`; рама одна на все состояния: меняются
 * шапка и тело, «Закрыть» остаётся тем же узлом, и фокус с него не уходит.
 * Загрузку и отказы — `EntityDrawerState framed={false}` в теле.
 */
export const EntityDrawerFrame: FC<EntityDrawerFrameProps> = ({
  header,
  actions,
  onClose,
  closeLabel = 'Close',
  closeAriaLabel,
  className,
  children,
  ...rest
}) => (
  <div {...rest} className={join(cls.root, className)}>
    <div className={cls.head}>
      {hasContent(header) ? <div className={cls.header}>{header}</div> : null}
      <div className={cls.actions}>
        {actions}
        <Button
          type="button"
          variant="link"
          tone="muted"
          className={cls.close}
          aria-label={closeAriaLabel}
          onClick={onClose}
        >
          {closeLabel} <span aria-hidden="true">✕</span>
        </Button>
      </div>
    </div>
    <div className={cls.body}>{children}</div>
  </div>
);

/**
 * Сведения в шапке шторки сущности (K-48): надзаголовок, заголовок h2 19/1.35 и
 * строка. Заголовок до 200 знаков переносится, а не режется (NF-15, WK-32).
 */
export const EntityDrawerHeading: FC<EntityDrawerHeadingProps> = ({
  title,
  overline,
  meta,
  titleId,
  className,
  ...rest
}) => (
  <div {...rest} className={join(cls.heading, className)}>
    {hasContent(overline) ? <div className={cls.overline}>{overline}</div> : null}
    <h2 id={titleId} className={cls.title}>
      {title}
    </h2>
    {hasContent(meta) ? <p className={cls.meta}>{meta}</p> : null}
  </div>
);
