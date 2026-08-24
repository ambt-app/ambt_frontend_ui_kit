import { type FC, useId } from 'react';
import { resolveActionSheetView } from '../../core';
import type { ActionSheetProps } from './model/types';

export const ActionSheet: FC<ActionSheetProps> = ({ title, className, children, ...rest }) => {
  // Заголовок листа — это подпись меню, поэтому корень ссылается на него через
  // aria-labelledby. Свой `id` потребителя не трогаем: он уезжает в rest.
  const titleId = useId();
  // `Boolean`, а не `!= null`: `title={key && …}` при пустом ключе даёт `false`,
  // и лист получил бы пустой заголовок, а меню — aria-labelledby на пустой узел,
  // то есть доступное имя из ниоткуда.
  const view = resolveActionSheetView({ hasTitle: Boolean(title), className });

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role приходит из ядра выражением — правило видит голый div, хотя у role="menu" aria-labelledby допустим
    <div
      {...rest}
      className={view.className}
      role={view.role}
      aria-labelledby={view.showTitle ? titleId : undefined}
    >
      <div className={view.grabberClassName}>
        <span className={view.handleClassName} />
      </div>
      <div className={view.contentClassName}>
        {view.showTitle ? (
          <p id={titleId} className={view.titleClassName}>
            {title}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
};
