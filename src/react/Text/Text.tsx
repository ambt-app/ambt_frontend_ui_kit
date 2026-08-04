import { createElement, type FC, type PropsWithChildren } from 'react';
import { resolveTextView } from '../../core';
import type { TextProps } from './model/types';

export const Text: FC<PropsWithChildren<TextProps>> = ({
  variant = 'body-regular',
  as = 'span',
  className,
  children,
  ...rest
}) => {
  const view = resolveTextView({ variant, as, className });

  return createElement(view.tag, { ...rest, className: view.className }, children);
};
