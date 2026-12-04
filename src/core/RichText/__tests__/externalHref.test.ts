import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EXTERNAL_HREF_MAX,
  type ExternalHrefError,
  isExternalHref,
  resolveExternalHrefError,
  trimExternalHref,
} from '..';

/**
 * Общие фикстуры с Go-пакетом: копия `doc/testdata/external_href` из `ambt_proto`
 * целиком (ADR-080, решение 6). Правила — README там же.
 */
const DIR = join(process.cwd(), 'src/editor/fixtures/external_href');

interface Case {
  href: string;
  valid: boolean;
  reason?: ExternalHrefError;
}

const files = readdirSync(DIR).filter((file) => file.endsWith('.json'));
const cases = files.flatMap((file) =>
  (JSON.parse(readFileSync(join(DIR, file), 'utf8')) as Case[]).map(
    (row, index) => [`${file}[${index}] ${JSON.stringify(row.href).slice(0, 60)}`, row] as const,
  ),
);

describe('external_href fixtures (ADR-080)', () => {
  it('has the shared files', () => {
    expect(files.length).toBeGreaterThan(0);
    expect(cases.some(([, row]) => row.valid)).toBe(true);
    expect(cases.some(([, row]) => !row.valid)).toBe(true);
  });

  it.each(cases)('%s', (_, row) => {
    // reason — ровно у отказа; кит называет ту же причину, что фикстура.
    expect(row.valid).toBe(row.reason === undefined);
    expect(resolveExternalHrefError(row.href)).toBe(row.reason ?? null);
    expect(isExternalHref(row.href)).toBe(row.valid);
  });
});

describe('resolveExternalHrefError', () => {
  it('counts the limit in UTF-16 units', () => {
    const base = 'https://example.com/';
    expect(isExternalHref(base + 'a'.repeat(EXTERNAL_HREF_MAX - base.length))).toBe(true);
    expect(
      resolveExternalHrefError(`${base}😀${'a'.repeat(EXTERNAL_HREF_MAX - base.length - 2)}`),
    ).toBe(null);
    expect(
      resolveExternalHrefError(`${base}😀${'a'.repeat(EXTERNAL_HREF_MAX - base.length - 1)}`),
    ).toBe('length');
  });

  it('refuses U+FFFD and a lone surrogate as Go refuses broken UTF-8', () => {
    expect(resolveExternalHrefError('https://example.com/\uFFFD')).toBe('control');
    expect(resolveExternalHrefError('https://example.com/\uD800')).toBe('control');
    expect(resolveExternalHrefError('https://example.com/\u0085')).toBe('control');
  });

  it('parses bracketed IPv6 as netip.ParseAddr does', () => {
    const ok = [
      '::',
      '::1',
      '1::',
      '1:2:3:4:5:6:7:8',
      '1:2:3:4:5:6::',
      '::1.2.3.4',
      '1:2:3:4:5:6:1.2.3.4',
      'ABCD::ef',
    ];
    const bad = [
      '1:2:3:4:5:6:7',
      '1:2:3:4:5:6:7:8:9',
      '1:2:3:4:5:6:7::8',
      '1::2::3',
      ':1::',
      '1:',
      '12345::',
      '::01.2.3.4',
      '::1.2.3',
      '::256.1.1.1',
      '1:2:3:4:5:1.2.3.4',
      '1.2.3.4',
      '::g',
    ];
    for (const address of ok) {
      expect(resolveExternalHrefError(`https://[${address}]/`), address).toBe(null);
    }
    for (const address of bad) {
      expect(resolveExternalHrefError(`https://[${address}]/`), address).toBe('host');
    }
  });

  it('checks the authority only: path, query and fragment are free', () => {
    expect(isExternalHref('https://example.com/a:b@c[d]')).toBe(true);
    expect(isExternalHref('https://example.com?x=:::')).toBe(true);
    expect(isExternalHref('https://example.com#[x]')).toBe(true);
    expect(resolveExternalHrefError('https://a@b@/')).toBe('host');
    expect(resolveExternalHrefError('https://example.com:/')).toBe(null);
    expect(resolveExternalHrefError('https://[::1]:99999/')).toBe('port');
  });
});

describe('trimExternalHref', () => {
  it('trims White_Space like strings.TrimSpace, not like String#trim', () => {
    expect(trimExternalHref(' \t https://example.com \n ')).toBe('https://example.com');
    expect(trimExternalHref('\u0085https://example.com\u0085')).toBe('https://example.com');
    // BOM — не White_Space: TrimSpace его оставит, и проверка откажет по format.
    expect(trimExternalHref('\uFEFFhttps://example.com')).toBe('\uFEFFhttps://example.com');
    expect(trimExternalHref('https://example.com/a b')).toBe('https://example.com/a b');
  });

  it('stays linear on a long paste with inner spaces', () => {
    const paste = `a${' '.repeat(200_000)}a`;
    const started = performance.now();
    expect(trimExternalHref(` ${paste} `)).toBe(paste);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
