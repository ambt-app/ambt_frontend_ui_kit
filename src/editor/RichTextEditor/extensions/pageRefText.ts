/** Текст узла страницы — токен, как в Markdown MCP: `[[wiki:128]]` (ADR-074, решение 12, п. 2). */
export const pageRefText = (number: unknown): string => `[[wiki:${String(number ?? '')}]]`;
