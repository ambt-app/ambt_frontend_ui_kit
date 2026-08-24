import type { FC, PropsWithChildren } from 'react';
import { resolvePopupView } from '../../core/Popup';
import type { PopupProps } from './model/types';

/**
 * Восемь слотов-пунктов и два разделителя из Figma — обход ограничения
 * Plugin API, а не требование к коду: здесь это обычные дети.
 */
export const Popup: FC<PropsWithChildren<PopupProps>> = ({ className, children, ...rest }) => {
  const view = resolvePopupView({ className });

  return (
    <div {...rest} className={view.className} role={view.role}>
      {children}
    </div>
  );
};
