import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Страж собственной поставки шрифтов (src/fonts/README.md).
 *
 * Недостающее начертание CSS не диагностирует: браузер молча подставит соседний
 * вес или системный шрифт, и расхождение с макетом увидят только глазами на одной
 * из стилистик. Поэтому объявления сверяются с файлами и с токенами стилистик,
 * а исходники стилей — с требованием работать без интернета (ADR-040).
 */
// От корня проекта, а не от `import.meta.url`: под jsdom он не файловый URL.
const ROOT = process.cwd();
const FONTS_DIR = join(ROOT, 'src/fonts');
const STYLES_DIR = join(ROOT, 'src/styles');
const CORE_DIR = join(ROOT, 'src/core');

const fontsCss = readFileSync(join(FONTS_DIR, 'fonts.css'), 'utf8');
const tokensCss = readFileSync(join(STYLES_DIR, 'tokens.css'), 'utf8');

type Face = { family: string; weight: number; style: string; url: string };

const faces: Face[] = [...fontsCss.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body = '']) => {
  const prop = (name: string) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim() ?? '';

  return {
    family: prop('font-family').replace(/^"|"$/g, ''),
    weight: Number(prop('font-weight')),
    style: prop('font-style'),
    url: prop('src').match(/url\("\.\/([^"]+)"\)/)?.[1] ?? '',
  };
});

/**
 * Стили без комментариев: `/* … *\/` целиком и `//` только с начала строки — хвост
 * `url(//…)` или `https://` строчным комментарием не считается.
 */
const withoutComments = (css: string) =>
  css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const hasFace = (family: string, weight: number) =>
  faces.some((face) => face.family === family && face.weight === weight);

/** Первое семейство из значения токена: `"IBM Plex Sans", sans-serif` → `IBM Plex Sans`. */
const familyOf = (value: string) => value.match(/^"([^"]+)"/)?.[1] ?? value;

/** Блоки tokens.css, где стилистика задаёт типографику (`--fd` … `--flw`). */
const typographyBlocks = [...tokensCss.matchAll(/^(:root[^\n{]*)\{\n([\s\S]*?)\n\}$/gm)]
  .filter(([, , body = '']) => body.includes('--fd:'))
  .map(([, selector = '', body = '']) => {
    const token = (name: string) => body.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1] ?? '';

    return {
      selector: selector.trim(),
      fd: familyOf(token('fd')),
      fb: familyOf(token('fb')),
      fm: familyOf(token('fm')),
      fl: familyOf(token('fl')),
      fwd: Number(token('fwd')),
      flw: Number(token('flw')),
    };
  });

describe('fonts.css', () => {
  it('объявляет 14 начертаний без повторов', () => {
    const keys = faces.map((face) => `${face.family}/${face.weight}/${face.style}`);

    expect(faces).toHaveLength(14);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('каждое объявление — прямое, swap, WOFF2 из этого же каталога', () => {
    for (const face of faces) {
      expect(face.style).toBe('normal');
      expect(face.url).toMatch(/^[a-z0-9-]+-\d{3}\.woff2$/);
      expect(face.url.endsWith(`-${face.weight}.woff2`)).toBe(true);
    }

    expect(fontsCss.match(/font-display:\s*swap;/g)).toHaveLength(faces.length);
  });

  it('файлы и объявления совпадают один в один, и это настоящие WOFF2', () => {
    const files = readdirSync(FONTS_DIR).filter((name) => name.endsWith('.woff2'));

    expect(faces.map((face) => face.url).sort()).toEqual(files.sort());
    for (const file of files) {
      // Сигнатура WOFF2 — `wOF2` в первых четырёх байтах.
      expect(readFileSync(join(FONTS_DIR, file)).subarray(0, 4).toString('latin1')).toBe('wOF2');
    }
  });

  it('у каждого семейства рядом лежит текст OFL', () => {
    for (const family of new Set(faces.map((face) => face.family))) {
      const license = `${family.toLowerCase().replaceAll(' ', '-')}-OFL.txt`;

      expect(existsSync(join(FONTS_DIR, 'licenses', license)), license).toBe(true);
    }
  });
});

describe('начертания покрывают токены стилистик', () => {
  it('в tokens.css пять блоков типографики: дефолт и четыре стилистики', () => {
    expect(typographyBlocks).toHaveLength(5);
  });

  it.each(typographyBlocks)('$selector', (block) => {
    // Display и лейблы — ровно тем весом, что задаёт стилистика.
    expect(hasFace(block.fd, block.fwd), `${block.fd} ${block.fwd}`).toBe(true);
    expect(hasFace(block.fl, block.flw), `${block.fl} ${block.flw}`).toBe(true);
    // Текст и моно — тремя весами, которыми пишут стили компонентов и приложений
    // (моно 600 — метка «удалится сегодня» в архиве трекера).
    for (const weight of [400, 500, 600]) {
      expect(hasFace(block.fb, weight), `${block.fb} ${weight}`).toBe(true);
      expect(hasFace(block.fm, weight), `${block.fm} ${weight}`).toBe(true);
    }
  });
});

describe('стили работают без интернета', () => {
  // Всё, из чего собирается styles.css: верхний уровень src/styles и стили
  // компонентов src/core/<C>/styles.scss.
  const styleSources = [
    ...readdirSync(STYLES_DIR)
      .filter((name) => /\.s?css$/.test(name))
      .map((name) => join(STYLES_DIR, name)),
    ...readdirSync(CORE_DIR)
      .map((name) => join(CORE_DIR, name, 'styles.scss'))
      .filter((path) => existsSync(path)),
  ];
  const sources = [...styleSources, join(FONTS_DIR, 'fonts.css')];

  it('стилей компонентов в обходе больше двадцати — обход не пустой', () => {
    expect(styleSources.length).toBeGreaterThan(20);
  });

  it.each(sources)('%s не тянет ресурсы с другого origin', (path) => {
    const css = withoutComments(readFileSync(path, 'utf8'));

    // И `@import url("https://…")`, и строковая форма `@import "https://…"`.
    expect(css).not.toMatch(/@import\s+(url\(\s*)?["']?(https?:)?\/\//);
    expect(css).not.toMatch(/url\(\s*["']?(https?:)?\/\//);
  });

  it.each(styleSources)('%s не объявляет и не тянет шрифты — им место в fonts.css', (path) => {
    const css = withoutComments(readFileSync(path, 'utf8'));

    expect(css).not.toMatch(/@font-face\s*\{/);
    expect(css).not.toMatch(/@(import|use|forward)\s+[^;]*fonts/);
  });

  it('вход стилей не импортирует fonts.css', () => {
    expect(readFileSync(join(STYLES_DIR, 'index.ts'), 'utf8')).not.toMatch(/fonts\.css/);
  });
});
