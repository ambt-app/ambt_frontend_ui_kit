import { codeBlockClassNames } from './classNames';
import type { CodeBlockView, CodeBlockViewInput } from './model/types';

/**
 * Блок кода с копированием (K-35; NF-13.13…13.19): строки настройки агента —
 * команда Claude Code, файл ~/.cursor/mcp.json. Шапка с подписью и
 * «Копировать», ниже код моноширинным без переноса: длинная строка
 * прокручивается вбок, а кнопка в шапке не уезжает. «Скопировано» — 2 секунды;
 * буфер недоступен — код выделен и в фокусе, без строки (ответ 4 владельца,
 * «Журнал» 00b, 11.10.2026).
 */
export const resolveCodeBlockView = ({ state, className }: CodeBlockViewInput): CodeBlockView => ({
  rootClassName: [codeBlockClassNames.root, className].filter(Boolean).join(' '),
  headerClassName: codeBlockClassNames.header,
  captionClassName: codeBlockClassNames.caption,
  buttonClassName: [
    codeBlockClassNames.button,
    state === 'copied' ? codeBlockClassNames.buttonCopied : null,
  ]
    .filter(Boolean)
    .join(' '),
  codeClassName: codeBlockClassNames.code,
  statusClassName: codeBlockClassNames.status,
});
