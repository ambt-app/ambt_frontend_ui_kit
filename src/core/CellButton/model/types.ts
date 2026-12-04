export interface CellButtonViewInput {
  open?: boolean;
  saving?: boolean;
  className?: string;
}

export interface CellButtonView {
  className: string;
  /** Шеврон, пока не идёт сохранение; при сохранении — индикатор. */
  showChevron: boolean;
  showSpinner: boolean;
}
