import type { FC } from 'react';
import { resolveCardActionsView } from '../../core';
import type { CardActionsProps } from './model/types';

/**
 * Действия карточки в любом месте содержимого — там, где шапка не подходит:
 * у карточки задачи «⋯» стоит в строке ключа, у карточки доски — рядом с
 * датой. Ось `actionsOnHover` у `Card` прячет их так же, как слот шапки.
 *
 * `span`, а не `div`: обёртка встаёт внутрь строки, а строка бывает и `span`
 * (прототип :165, :485), куда блочный элемент класть нельзя. Кнопки внутри `span`
 * допустимы — это фразовое содержимое.
 */
export const CardActions: FC<CardActionsProps> = ({ className, ...rest }) => {
  const view = resolveCardActionsView({ className });

  return <span {...rest} className={view.className} />;
};
