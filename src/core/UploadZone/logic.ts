import { uploadZoneClassNames } from './classNames';
import type { UploadZoneView, UploadZoneViewInput } from './model/types';

/**
 * Зона загрузки файлов под вложениями страницы вики (K-21; `WikiDoc.dc.html`
 * :100–101, WK-10.2, WK-10.5…10.9, WK-12.10): перетащить файлы или выбрать.
 * Отказы (размер, место) — `Banner` над зоной у потребителя; на 375 загрузки нет —
 * строка «Добавить файл можно с компьютера» с замком.
 */
export const resolveUploadZoneView = ({
  dragOver = false,
  unavailable = false,
  className,
}: UploadZoneViewInput): UploadZoneView => ({
  rootClassName: [uploadZoneClassNames.root, className].filter(Boolean).join(' '),
  zoneClassName: dragOver
    ? `${uploadZoneClassNames.zone} ${uploadZoneClassNames.zoneOver}`
    : uploadZoneClassNames.zone,
  actionClassName: uploadZoneClassNames.action,
  hintClassName: uploadZoneClassNames.hint,
  hintIconClassName: uploadZoneClassNames.hintIcon,
  showZone: !unavailable,
});

/**
 * Тащат ли файлы: зона откликается только на них, а не на выделенный текст или
 * ссылку, перетаскиваемые по странице.
 */
export const hasDraggedFiles = (types: readonly string[] | null | undefined): boolean =>
  Boolean(types?.includes('Files'));
