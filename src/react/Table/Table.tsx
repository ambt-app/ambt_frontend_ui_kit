import {
  Children,
  type FC,
  isValidElement,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
} from 'react';
import { resolveTableView } from '../../core';
import type { TableProps } from './model/types';
import { TableEmpty } from './TableEmpty';

/** Ребёнок `TableEmpty` выносится из `<table>` — иначе ломается HTML. */
const isTableEmptyElement = (child: ReactNode): child is ReactElement =>
  isValidElement(child) && child.type === TableEmpty;

export const Table: FC<PropsWithChildren<TableProps>> = ({ children, className, ...rest }) => {
  const view = resolveTableView({ className });
  const childArray = Children.toArray(children);
  const empty = childArray.find(isTableEmptyElement);
  const tableChildren = childArray.filter((child) => !isTableEmptyElement(child));

  return (
    <div {...rest} className={view.className}>
      <div className={view.scrollClassName}>
        <table className={view.tableClassName}>{tableChildren}</table>
      </div>
      {empty ?? null}
    </div>
  );
};
