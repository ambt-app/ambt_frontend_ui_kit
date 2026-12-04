import { cellButtonClassNames as c } from './classNames';
import type { CellButtonView, CellButtonViewInput } from './model/types';

/**
 * Ячейка-триггер пикера в строке таблицы (ADR-086, решения 5, 6 и 9; ADR-031 р. 2;
 * кадры NF-25): значение без подписи, в покое — как текст ячейки; наведение —
 * подложка, рамка и шеврон; фокус — кольцо и шеврон; открыт пикер — рамка --accT; сохранение —
 * индикатор вместо шеврона и `aria-busy`. Пикер — у потребителя (`Menu`,
 * `Select`, `Popover`), кнопка — его якорь.
 */
export const resolveCellButtonView = ({
  open = false,
  saving = false,
  className,
}: CellButtonViewInput): CellButtonView => ({
  className: [c.root, open ? c.open : null, saving ? c.saving : null, className]
    .filter(Boolean)
    .join(' '),
  showChevron: !saving,
  showSpinner: saving,
});
