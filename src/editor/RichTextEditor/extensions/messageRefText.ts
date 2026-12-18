/** Текст узла сообщения — токен, как в Markdown MCP: `[[chat:<uuid>]]` (ADR-099, решение 7). */
export const messageRefText = (id: unknown): string => `[[chat:${String(id ?? '')}]]`;
