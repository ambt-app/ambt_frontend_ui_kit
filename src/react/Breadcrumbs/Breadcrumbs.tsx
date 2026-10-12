import { type FC, type MouseEvent, type ReactNode, useState } from 'react';
import {
  isPlainBreadcrumbClick,
  resolveBreadcrumbs,
  resolveBreadcrumbsView,
  SHEET_MEDIA_QUERY,
} from '../../core';
import { Menu, MenuItem } from '../Menu';
import { useMediaQueryMatch } from '../shared/useMediaQueryMatch';
import type { BreadcrumbsProps } from './model/types';

/**
 * Крошки над заголовком страницы (K-20). Логика — в ядре
 * (`core/Breadcrumbs`), здесь — разметка и меню.
 *
 * `nav` со списком по APG: предки — ссылки, текущая — текст с
 * `aria-current="page"`, разделители «›» скрыты от скринридера. Свёрнутая
 * середина — кнопка «…» с меню скрытых страниц (`Menu` облика `toolbar`,
 * WK-05.3); фокус и Esc ведёт меню.
 */
export const Breadcrumbs: FC<BreadcrumbsProps> = ({
  items,
  label,
  onNavigate,
  collapse = 'auto',
  moreLabel = 'Show the full path',
  menuLabel = 'Hidden part of the path',
  className,
  ...rest
}) => {
  const narrow = useMediaQueryMatch(SHEET_MEDIA_QUERY, collapse === 'auto');
  const collapsed = collapse === 'always' || (collapse === 'auto' && narrow);
  const { segments, hidden } = resolveBreadcrumbs(items, collapsed);
  const view = resolveBreadcrumbsView({ className });
  const [moreAnchor, setMoreAnchor] = useState<HTMLButtonElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const open = menuOpen && hidden.length > 0;

  const follow = (event: MouseEvent<HTMLAnchorElement>, id: string): void => {
    if (!isPlainBreadcrumbClick(event)) {
      return;
    }
    event.preventDefault();
    onNavigate(id);
  };

  return (
    <nav {...rest} aria-label={label} className={view.rootClassName}>
      <ol className={view.listClassName}>
        {segments.map((segment, index) => {
          const last = index === segments.length - 1;
          let body: ReactNode;
          if (segment.kind === 'more') {
            body = (
              <button
                ref={setMoreAnchor}
                type="button"
                className={open ? view.moreOpenClassName : view.moreClassName}
                aria-label={moreLabel}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setMenuOpen((value) => !value)}
              >
                …
              </button>
            );
          } else if (segment.current) {
            body = (
              <span className={view.currentClassName} aria-current="page">
                {segment.item.label}
              </span>
            );
          } else if (segment.item.href) {
            const { id } = segment.item;
            body = (
              <a
                className={view.linkClassName}
                href={segment.item.href}
                onClick={(event) => follow(event, id)}
              >
                {segment.item.label}
              </a>
            );
          } else {
            const { id } = segment.item;
            body = (
              <button type="button" className={view.linkClassName} onClick={() => onNavigate(id)}>
                {segment.item.label}
              </button>
            );
          }
          return (
            <li
              key={segment.kind === 'more' ? '…' : segment.item.id}
              className={view.itemClassName}
            >
              {body}
              {last ? null : (
                <span className={view.separatorClassName} aria-hidden="true">
                  ›
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <Menu
        open={open}
        anchor={moreAnchor}
        label={menuLabel}
        variant="toolbar"
        onClose={() => setMenuOpen(false)}
      >
        {hidden.map((item) => (
          <MenuItem
            key={item.id}
            onClick={() => {
              setMenuOpen(false);
              onNavigate(item.id);
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </nav>
  );
};
