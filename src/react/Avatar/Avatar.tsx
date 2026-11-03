import { UserIcon } from '@ambt-app/icons/react';
import { type FC, type PropsWithChildren, useState } from 'react';
import { avatarClassNames, hasContent, resolveAvatarView } from '../../core';
import type { AvatarProps } from './model/types';

/**
 * Плашка человека: инициалы, фотография (`src`) или заглушка бывшего
 * участника (`tone="former"`, K-46). Плашка декоративна — имя рядом даёт
 * потребитель; у фотографии `alt` пустой, если имя уже на экране.
 */
export const Avatar: FC<PropsWithChildren<AvatarProps>> = ({
  size = 24,
  tone = 'primary',
  src,
  alt = '',
  className,
  children,
  ...rest
}) => {
  const view = resolveAvatarView({ size, tone, className });
  // Битая ссылка на фото — откат на инициалы, а не пустая плашка; новый адрес
  // пробуется заново: запомнен только адрес, который не загрузился.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const content =
    tone === 'former' && !hasContent(children) ? (
      <UserIcon aria-hidden="true" />
    ) : showImage ? (
      <img
        className={avatarClassNames.image}
        src={src}
        alt={alt}
        onError={() => setFailedSrc(src ?? null)}
      />
    ) : (
      children
    );

  return (
    <span {...rest} className={view.className}>
      {content}
    </span>
  );
};
