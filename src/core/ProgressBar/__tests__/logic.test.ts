import { describe, expect, it } from 'vitest';
import { progressBarClassNames } from '../classNames';
import { clampProgress, resolveProgressBarView } from '../logic';

describe('clampProgress', () => {
  it('rounds to whole percent within 0…100', () => {
    expect(clampProgress(63.6)).toBe(64);
    expect(clampProgress(-5)).toBe(0);
    expect(clampProgress(140)).toBe(100);
    expect(clampProgress(Number.NaN)).toBe(0);
  });
});

describe('resolveProgressBarView', () => {
  // WK-30: место для файлов — 8, с 90 % --warn, на 100 % --err.
  it('takes the thickness and the tone of the fill', () => {
    expect(resolveProgressBarView({})).toEqual({
      className: progressBarClassNames.root,
      fillClassName: progressBarClassNames.fill,
    });
    expect(resolveProgressBarView({ size: 8, tone: 'warn' })).toEqual({
      className: `${progressBarClassNames.root} ${progressBarClassNames.size8}`,
      fillClassName: `${progressBarClassNames.fill} ${progressBarClassNames.fillWarn}`,
    });
    expect(resolveProgressBarView({ tone: 'err' }).fillClassName).toContain(
      progressBarClassNames.fillErr,
    );
  });
});
