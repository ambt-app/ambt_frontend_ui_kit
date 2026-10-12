export interface UploadZoneViewInput {
  /** Над зоной тащат файлы: рамка --accT, тон 12 % --accent, текст чернилами. */
  dragOver?: boolean;
  /** Загрузки нет (375): вместо зоны строка с замком. */
  unavailable?: boolean;
  className?: string;
}

export interface UploadZoneView {
  rootClassName: string;
  zoneClassName: string;
  actionClassName: string;
  hintClassName: string;
  hintIconClassName: string;
  showZone: boolean;
}
