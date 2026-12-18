import { describe, expect, it } from 'vitest';
import {
  clampImageViewerIndex,
  IMAGE_VIEWER_SWIPE_MIN_PX,
  imageViewerClassNames,
  resolveImageViewerSwipe,
  resolveImageViewerView,
} from '..';

describe('resolveImageViewerSwipe', () => {
  it('turns a swipe to the left into the next picture and to the right into the previous', () => {
    expect(resolveImageViewerSwipe({ dx: -80, dy: 4 })).toBe(1);
    expect(resolveImageViewerSwipe({ dx: 80, dy: -4 })).toBe(-1);
  });

  it('ignores a short move: it is a tap, not a swipe', () => {
    expect(resolveImageViewerSwipe({ dx: -(IMAGE_VIEWER_SWIPE_MIN_PX - 1), dy: 0 })).toBe(0);
    expect(resolveImageViewerSwipe({ dx: IMAGE_VIEWER_SWIPE_MIN_PX, dy: 0 })).toBe(-1);
  });

  it('ignores a mostly vertical move: it is a scroll', () => {
    expect(resolveImageViewerSwipe({ dx: -60, dy: 60 })).toBe(0);
    expect(resolveImageViewerSwipe({ dx: -90, dy: 61 })).toBe(0);
    expect(resolveImageViewerSwipe({ dx: -90, dy: 60 })).toBe(1);
  });
});

describe('clampImageViewerIndex', () => {
  it('keeps the index inside the list', () => {
    expect(clampImageViewerIndex(2, 7)).toBe(2);
    expect(clampImageViewerIndex(-3, 7)).toBe(0);
    expect(clampImageViewerIndex(9, 7)).toBe(6);
  });

  it('falls back to the first picture for a broken index or an empty list', () => {
    expect(clampImageViewerIndex(Number.NaN, 7)).toBe(0);
    expect(clampImageViewerIndex(3, 0)).toBe(0);
    expect(clampImageViewerIndex(2.9, 7)).toBe(2);
  });
});

describe('resolveImageViewerView', () => {
  it('names the gallery parts with the kit prefix', () => {
    const view = resolveImageViewerView({});
    expect(view.counterClassName).toBe(imageViewerClassNames.counter);
    expect(view.navPrevClassName).toBe('ambt-image-viewer__nav--prev');
    expect(view.navNextClassName).toBe('ambt-image-viewer__nav--next');
    expect(view.captionClassName).toBe('ambt-image-viewer__caption');
    expect(view.areaGalleryClassName).toBe('ambt-image-viewer__area--gallery');
  });
});
