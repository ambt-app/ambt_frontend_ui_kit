import { imageViewerClassNames } from './classNames';
import type { ImageViewerView, ImageViewerViewInput } from './model/types';

/**
 * Просмотр картинки из вложений или текста страницы вики (K-30;
 * `WikiScreen.dc.html` :54–70, WK-11.1…11.2): окно на --sfM с отступами 72/48
 * от экрана, на 375 — во весь экран; шапка с именем, «размер · кто · когда»,
 * «Скачать» и «Закрыть ✕»; закрывают Esc и нажатие на затемнение.
 *
 * Не режим `Modal`: у того ширина — лестница 420–560, на узком экране он лист с
 * ручкой, шапка и поля другие. Общее — модальный `<dialog>`, затемнение и
 * поверхность.
 */
export const resolveImageViewerView = ({ className }: ImageViewerViewInput): ImageViewerView => ({
  rootClassName: [imageViewerClassNames.root, className].filter(Boolean).join(' '),
  windowClassName: imageViewerClassNames.window,
  headerClassName: imageViewerClassNames.header,
  infoClassName: imageViewerClassNames.info,
  nameClassName: imageViewerClassNames.name,
  metaClassName: imageViewerClassNames.meta,
  closeClassName: imageViewerClassNames.close,
  areaClassName: imageViewerClassNames.area,
  imageClassName: imageViewerClassNames.image,
});
