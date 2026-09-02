import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APPEARANCE_SCHEME_COUNT, APPEARANCE_STYLE_ORDER } from '../../core/Appearance';

/**
 * Инвариант сгенерированного CSS.
 *
 * `tokens:check` ловит «забыли перегенерить», этот тест — «генератор сломан»:
 * неполный блок или потерянный префикс `:root` дифф не показывает, а на экране
 * видны только на той из двадцати четырёх комбинаций, где значение разошлось.
 */
// От корня проекта, а не от `import.meta.url`: под jsdom он не файловый URL.
const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

const COLOR_TOKENS = 15;
// 27, а не 25: у формы появились `mSheet` (появление листа снизу) и `scrimBf`
// (размытие затемнения) — обе оси стилистика различает.
const FORM_TOKENS = 28;
const SHADOW_TOKENS = 3;
const MODES = ['light', 'dark'] as const;

/** Тела правил по селектору: `:root[…] { … }`. */
const ruleBody = (selector: string): string | null => {
  const escaped = selector.replace(/[[\]().*+?^$|\\{}]/g, '\\$&');
  const match = css.match(new RegExp(`^${escaped} \\{\\n([\\s\\S]*?)\\n\\}$`, 'm'));

  return match?.[1] ?? null;
};

const countTokens = (body: string): number =>
  body.split('\n').filter((line) => line.startsWith('  --')).length;

describe('tokens.css', () => {
  it('блоков ровно 38: дефолт, тёмная схема контролов, 4 формы, 8 теней, 24 цвета', () => {
    const selectors = css.match(/^:root[^\n{]*\{/gm) ?? [];

    expect(selectors).toHaveLength(
      1 + 1 + 4 + 8 + APPEARANCE_STYLE_ORDER.length * APPEARANCE_SCHEME_COUNT * 2,
    );
  });

  it('`:root` несёт полный набор из 45 токенов и светлую схему контролов', () => {
    const body = ruleBody(':root');

    expect(body).not.toBeNull();
    expect(countTokens(body as string)).toBe(COLOR_TOKENS + FORM_TOKENS + SHADOW_TOKENS);
    expect(body).toContain('color-scheme: light;');
  });

  it('каждая стилистика объявляет все токены формы', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      const body = ruleBody(`:root[data-style="${style}"]`);

      expect(body, style).not.toBeNull();
      expect(countTokens(body as string), style).toBe(FORM_TOKENS);
    }
  });

  it('каждая пара стилистика × режим объявляет все тени', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (const mode of MODES) {
        const body = ruleBody(`:root[data-style="${style}"][data-mode="${mode}"]`);

        expect(body, `${style}·${mode}`).not.toBeNull();
        expect(countTokens(body as string), `${style}·${mode}`).toBe(SHADOW_TOKENS);
      }
    }
  });

  it('каждое из 24 сочетаний объявляет полный набор цветов — слияние схем запечено', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (let scheme = 0; scheme < APPEARANCE_SCHEME_COUNT; scheme += 1) {
        for (const mode of MODES) {
          const key = `${style}·${scheme}·${mode}`;
          const body = ruleBody(
            `:root[data-style="${style}"][data-scheme="${scheme}"][data-mode="${mode}"]`,
          );

          expect(body, key).not.toBeNull();
          expect(countTokens(body as string), key).toBe(COLOR_TOKENS);
        }
      }
    }
  });

  it('перекрытия начинаются с `:root` — иначе их бьёт порядок правил в файле', () => {
    // Голый [data-style] весит (0,1,0) — ровно столько же, сколько :root.
    expect(css).not.toMatch(/^\[data-(style|scheme|mode)/m);
  });

  it('тени Бетона ссылаются на цветовые токены и резолвятся лениво', () => {
    expect(ruleBody(':root[data-style="brut"][data-mode="light"]')).toContain(
      '4px 4px 0 var(--ink)',
    );
    expect(ruleBody(':root[data-style="brut"][data-mode="dark"]')).toContain(
      '4px 4px 0 var(--accent)',
    );
  });

  it('в файле нет незаполненных значений', () => {
    expect(css).not.toMatch(/--[\w-]+:\s*(undefined|null|;)/);
  });
});
