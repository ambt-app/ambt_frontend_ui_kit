import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Декларации правила: свойство → значение ровно так, как написано в исходнике. */
export type ScssDeclarations = Record<string, string>;

export interface ScssRule {
  /** Полный селектор после разворота вложенности: `.a > .b`, `.a.b`. */
  selector: string;
  declarations: ScssDeclarations;
}

/**
 * Делит список селекторов по запятым ВЕРХНЕГО уровня. Запятая внутри скобок
 * (`:not(:disabled, [aria-busy])`, `:is(.a, .b)`) и внутри кавычек
 * (`[title="a,b"]`) — часть одного селектора, а не разделитель списка: наивный
 * `split(',')` разорвал бы такое правило на два огрызка (`.x:not(:disabled` и
 * `[aria-busy])`), и охраняющий его тест искал бы селектор, которого в файле нет.
 */
const splitSelectorList = (selector: string): string[] => {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;

  for (const char of selector) {
    if (quote !== null) {
      quote = char === quote ? null : quote;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(' || char === '[') {
      depth += 1;
    } else if (char === ')' || char === ']') {
      // Не ниже нуля: лишняя закрывающая скобка не должна открывать «отрицательную
      // глубину», в которой запятые перестали бы делить список вовсе.
      depth = Math.max(0, depth - 1);
    } else if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }

  parts.push(current);
  return parts;
};

/**
 * Разворачивает `styles.scss` компонента в плоский список правил в порядке
 * исходника.
 *
 * Зачем: литералы оформления кита прослеживаются до прототипа (ADR-032), а
 * jsdom стилей не применяет — без этого число в `styles.scss` не охранялось бы
 * ни одним тестом, и откат правки оставлял бы CI зелёным. Компилятор Sass здесь
 * не нужен: стили компонентов — это вложенность, `&` и декларации, без миксинов
 * и функций, и разворот этого подмножества — десяток строк.
 *
 * Вложенный селектор без `&` склеивается с родителем через пробел, с `&` —
 * подстановкой; список через запятую верхнего уровня раскрывается в отдельные
 * правила (`splitSelectorList`). `@media` и `@keyframes` остаются префиксом
 * селектора.
 */
export const readScssRules = (path: string): ScssRule[] => {
  // От корня проекта, а не от `import.meta.url`: под jsdom он не файловый URL.
  const source = readFileSync(join(process.cwd(), path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: ScssRule[] = [];
  let cursor = 0;

  const resolve = (parents: string[], selector: string): string[] => {
    const parts = splitSelectorList(selector).map((part) => part.replace(/\s+/g, ' ').trim());
    if (parents.length === 0) {
      return parts;
    }
    return parents.flatMap((parent) =>
      parts.map((part) =>
        part.includes('&') ? part.replaceAll('&', parent) : `${parent} ${part}`,
      ),
    );
  };

  const walk = (selectors: string[]): void => {
    const own: ScssDeclarations = {};
    let buffer = '';
    const flush = (): void => {
      const text = buffer.trim();
      buffer = '';
      const colon = text.indexOf(':');
      if (colon > 0) {
        own[text.slice(0, colon).trim()] = text
          .slice(colon + 1)
          .replace(/\s+/g, ' ')
          .trim();
      }
    };

    // Правило попадает в список до своих вложенных: порядок — порядок исходника.
    for (const selector of selectors) {
      rules.push({ selector, declarations: own });
    }

    while (cursor < source.length) {
      const char = source[cursor];
      cursor += 1;
      if (char === '{') {
        const nested = resolve(selectors, buffer);
        buffer = '';
        walk(nested);
      } else if (char === '}') {
        flush();
        return;
      } else if (char === ';') {
        flush();
      } else {
        buffer += char;
      }
    }
  };

  // Корень — псевдоправило без селектора: у файла нет своих деклараций.
  walk([]);
  return rules.filter((rule) => rule.selector !== '');
};

/**
 * Итоговые декларации селектора: все правила с ним, поздние поверх ранних —
 * как каскад при равной специфичности.
 */
export const scssDeclarations = (rules: ScssRule[], selector: string): ScssDeclarations =>
  Object.assign(
    {},
    ...rules.filter((rule) => rule.selector === selector).map((rule) => rule.declarations),
  );

/** Позиция первого правила с селектором; -1, если его нет. */
export const scssRuleIndex = (rules: ScssRule[], selector: string): number =>
  rules.findIndex((rule) => rule.selector === selector);
