#!/usr/bin/env bash
# Deep PR review через Anthropic API (BYOK).
# Пишет formal PR review: REQUEST_CHANGES (есть findings) или COMMENT.
# APPROVE намеренно нет — выход модели / prompt injection не должен зеленеть review.
set -euo pipefail

MODEL="${ANTHROPIC_MODEL:-claude-sonnet-4-5}"
MAX_DIFF_CHARS="${MAX_DIFF_CHARS:-180000}"
PROMPT_FILE="${PROMPT_FILE:-.github/prompts/pr-deep-review.md}"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

: "${ANTHROPIC_API_KEY:?ANTHROPIC_API_KEY is required}"
: "${GITHUB_TOKEN:?GITHUB_TOKEN is required}"
: "${PR_NUMBER:?PR_NUMBER is required}"
: "${REPO:?REPO is required (owner/name)}"

if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "prompt file not found: $PROMPT_FILE" >&2
  exit 1
fi

cp "$PROMPT_FILE" "$WORK_DIR/system.md"

gh api "repos/${REPO}/pulls/${PR_NUMBER}" \
  --jq '{title, body, base: .base.ref, head: .head.ref, user: .user.login, head_sha: .head.sha}' \
  >"$WORK_DIR/pr.json"

HEAD_SHA="$(python3 -c "import json; print(json.load(open('$WORK_DIR/pr.json'))['head_sha'])")"

gh api "repos/${REPO}/pulls/${PR_NUMBER}/files" --paginate \
  --jq '.[].filename' | head -n 400 >"$WORK_DIR/files.txt"

# Полный diff PR. Fail closed: без патча ревью с вердиктом не публикуем.
DIFF_HTTP="$(curl -sS -o "$WORK_DIR/diff.patch" -w "%{http_code}" \
  -H "Accept: application/vnd.github.v3.diff" \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "https://api.github.com/repos/${REPO}/pulls/${PR_NUMBER}")"

if [[ "$DIFF_HTTP" != "200" ]]; then
  echo "failed to fetch PR diff: HTTP ${DIFF_HTTP}" >&2
  head -c 2000 "$WORK_DIR/diff.patch" >&2 || true
  exit 1
fi

DIFF_SIZE="$(wc -c <"$WORK_DIR/diff.patch" | tr -d ' ')"
if [[ "$DIFF_SIZE" -eq 0 ]]; then
  echo "PR diff is empty — abort (fail closed)" >&2
  exit 1
fi

DIFF_NOTE=""
DIFF_TRUNCATED=0
if [[ "$DIFF_SIZE" -gt "$MAX_DIFF_CHARS" ]]; then
  head -c "$MAX_DIFF_CHARS" "$WORK_DIR/diff.patch" >"$WORK_DIR/diff.trunc"
  mv "$WORK_DIR/diff.trunc" "$WORK_DIR/diff.patch"
  DIFF_NOTE=" (TRUNCATED to ${MAX_DIFF_CHARS} chars; original ${DIFF_SIZE})"
  DIFF_TRUNCATED=1
fi

{
  echo "## PR metadata (JSON)"
  cat "$WORK_DIR/pr.json"
  echo
  echo "## Changed files"
  cat "$WORK_DIR/files.txt"
  echo
  echo "## Diff${DIFF_NOTE}"
  echo '```diff'
  cat "$WORK_DIR/diff.patch"
  echo '```'
} >"$WORK_DIR/user.md"

python3 - "$WORK_DIR" "$MODEL" <<'PY'
import json, pathlib, sys

work = pathlib.Path(sys.argv[1])
model = sys.argv[2]
system = (work / "system.md").read_text(encoding="utf-8")
user = (work / "user.md").read_text(encoding="utf-8")

payload = {
    "model": model,
    # Лимит модели (Opus 5 / Sonnet 5): thinking + текст делят этот бюджет.
    "max_tokens": 128000,
    "system": system,
    "messages": [{"role": "user", "content": user}],
}
(work / "request.json").write_text(
    json.dumps(payload, ensure_ascii=False), encoding="utf-8"
)
PY

HTTP_CODE="$(curl -sS -o "$WORK_DIR/response.json" -w "%{http_code}" \
  https://api.anthropic.com/v1/messages \
  -H "content-type: application/json" \
  -H "x-api-key: ${ANTHROPIC_API_KEY}" \
  -H "anthropic-version: 2023-06-01" \
  --data-binary @"$WORK_DIR/request.json")"

if [[ "$HTTP_CODE" != "200" ]]; then
  echo "Anthropic API error HTTP ${HTTP_CODE}:" >&2
  cat "$WORK_DIR/response.json" >&2
  exit 1
fi

python3 - "$WORK_DIR/response.json" "$WORK_DIR" "$MODEL" "$DIFF_TRUNCATED" <<'PY'
import json, pathlib, re, sys

data = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
work = pathlib.Path(sys.argv[2])
model = sys.argv[3]
diff_truncated = sys.argv[4] == "1"
parts = [
    block.get("text", "")
    for block in data.get("content", [])
    if block.get("type") == "text"
]
review = "\n".join(parts).strip()
if not review:
    raise SystemExit("empty model response")

# Решение только локальным парсером таблицы findings.
# Выход модели (GITHUB_REVIEW_EVENT / «merge-ready») на event не влияет —
# иначе prompt injection из title/body/diff может выдать ложный APPROVE.
# Строка таблицы: Severity в первой ячейке (blocker|major|minor), с начала строки.
has_finding_rows = bool(
    re.search(
        r"(?im)^\s*\|\s*(blocker|major|minor)\s*\|",
        review,
    )
)

# Truncated diff → fail closed: неполная картина не должна стать COMMENT.
event = "REQUEST_CHANGES" if (has_finding_rows or diff_truncated) else "COMMENT"

# Убираем служебную строку из тела (если модель всё же её написала).
body_review = re.sub(
    r"(?m)^\s*`?GITHUB_REVIEW_EVENT:\s*(REQUEST_CHANGES|APPROVE|COMMENT)`?\s*$",
    "",
    review,
).strip()

if diff_truncated:
    body_review = (
        "> ⚠️ Diff был усечён перед отправкой в модель — "
        "автоматически выставлен `REQUEST_CHANGES` (fail closed).\n\n"
        + body_review
    )

body = "\n".join(
    [
        "## Deep PR review (Anthropic / BYOK)",
        "",
        f"_Автоматический ревьюер. Модель: `{model}`._",
        "",
        body_review,
        "",
        "<!-- ambt-deep-review -->",
        "",
    ]
)
(work / "review.md").write_text(body, encoding="utf-8")
(work / "review_event.txt").write_text(event + "\n", encoding="utf-8")
print(f"parsed_event={event} has_findings={has_finding_rows} truncated={diff_truncated}")
PY

EVENT="$(tr -d '[:space:]' <"$WORK_DIR/review_event.txt")"
case "$EVENT" in
  REQUEST_CHANGES|COMMENT) ;;
  *)
    echo "invalid review event: $EVENT — fallback COMMENT" >&2
    EVENT=COMMENT
    ;;
esac

# Formal review: только REQUEST_CHANGES или COMMENT (никогда APPROVE).
gh api --method POST "repos/${REPO}/pulls/${PR_NUMBER}/reviews" \
  -f commit_id="$HEAD_SHA" \
  -f event="$EVENT" \
  -F body=@"$WORK_DIR/review.md" >/dev/null

echo "submitted PR review event=${EVENT} commit=${HEAD_SHA}"
