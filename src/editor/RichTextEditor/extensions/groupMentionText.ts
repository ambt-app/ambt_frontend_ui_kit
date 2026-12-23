/** Текст узла упоминания отдела — токен, как в Markdown MCP: `@[dept:<uuid>]` (ADR-104, решение 1). */
export const departmentMentionText = (id: unknown): string => `@[dept:${String(id ?? '')}]`;

/** Текст узла `@канал` — токен `@[channel]` (ADR-104, решение 1). */
export const CHANNEL_MENTION_TEXT = '@[channel]';
