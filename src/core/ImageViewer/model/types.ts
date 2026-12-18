export interface ImageViewerViewInput {
  className?: string;
}

export interface ImageViewerView {
  rootClassName: string;
  windowClassName: string;
  headerClassName: string;
  infoClassName: string;
  nameClassName: string;
  metaClassName: string;
  counterClassName: string;
  closeClassName: string;
  areaClassName: string;
  areaGalleryClassName: string;
  imageClassName: string;
  stateClassName: string;
  navClassName: string;
  navPrevClassName: string;
  navNextClassName: string;
  captionClassName: string;
}

export interface ImageViewerSwipeInput {
  /** Сдвиг пальца по горизонтали, px: влево — отрицательный. */
  dx: number;
  /** Сдвиг пальца по вертикали, px. */
  dy: number;
}

/** Шаг по листанию: `1` — следующая картинка, `-1` — предыдущая, `0` — не жест листания. */
export type ImageViewerStep = -1 | 0 | 1;
