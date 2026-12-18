import { imageViewerClassNames } from './classNames';
import type {
  ImageViewerStep,
  ImageViewerSwipeInput,
  ImageViewerView,
  ImageViewerViewInput,
} from './model/types';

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
  counterClassName: imageViewerClassNames.counter,
  closeClassName: imageViewerClassNames.close,
  areaClassName: imageViewerClassNames.area,
  areaGalleryClassName: imageViewerClassNames.areaGallery,
  imageClassName: imageViewerClassNames.image,
  stateClassName: imageViewerClassNames.state,
  navClassName: imageViewerClassNames.nav,
  navPrevClassName: imageViewerClassNames.navPrev,
  navNextClassName: imageViewerClassNames.navNext,
  captionClassName: imageViewerClassNames.caption,
});

/** Короче этого сдвиг — нажатие или дрожь пальца, а не жест листания. */
export const IMAGE_VIEWER_SWIPE_MIN_PX = 48;

/** Жест листания должен идти больше вбок, чем вверх-вниз: иначе это прокрутка. */
const SWIPE_AXIS_RATIO = 1.5;

/**
 * Свайп по картинке (ADR-100, р. 6; кадр CH-5.6.4): влево — следующая картинка,
 * вправо — предыдущая. Короткий или в основном вертикальный сдвиг — не жест.
 */
export const resolveImageViewerSwipe = ({ dx, dy }: ImageViewerSwipeInput): ImageViewerStep => {
  if (Math.abs(dx) < IMAGE_VIEWER_SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * SWIPE_AXIS_RATIO) {
    return 0;
  }
  return dx < 0 ? 1 : -1;
};

/** Индекс в пределах `[0, total)`; нецелый и «не число» — на первую картинку. */
export const clampImageViewerIndex = (index: number, total: number): number => {
  if (total <= 0 || !Number.isFinite(index)) {
    return 0;
  }
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
};
