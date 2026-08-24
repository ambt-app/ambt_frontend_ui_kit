import type { HTMLAttributes } from 'react';

/**
 * Вариантов у разделителя нет — только корневой className и нативные атрибуты.
 * `children` выброшены намеренно: линию рисует сам компонент, вложенный узел
 * молча пропал бы. У Vue-версии слота нет по той же причине.
 */
export interface SeparatorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {}
