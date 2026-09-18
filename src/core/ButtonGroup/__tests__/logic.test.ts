import { describe, expect, it } from 'vitest';
import { buttonGroupClassNames } from '../classNames';
import { resolveButtonGroupView } from '../logic';

describe('resolveButtonGroupView', () => {
  it('returns the root class name', () => {
    expect(resolveButtonGroupView({}).className).toBe(buttonGroupClassNames.root);
  });

  it('appends the consumer className last', () => {
    expect(resolveButtonGroupView({ className: 'own' }).className).toBe(
      `${buttonGroupClassNames.root} own`,
    );
  });

  // Атрибута нет вовсе, пока состояние не включено: пустой `data-active` в
  // разметке читался бы как «выключено», а не «состояния у плашки нет».
  it('omits the active attribute by default', () => {
    expect(resolveButtonGroupView({}).dataActive).toBeUndefined();
  });

  it('marks the applied state', () => {
    expect(resolveButtonGroupView({ active: true }).dataActive).toBe('true');
  });
});
