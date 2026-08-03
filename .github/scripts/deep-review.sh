#!/usr/bin/env bash
# Deep PR review через Anthropic API (BYOK). Пишет markdown-комментарий в PR.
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
  --jq '{title, body, base: .base.ref, head: .head.ref, user: .user.login}' \
  >"$WORK_DIR/pr.json"

gh api "repos/${REPO}/pulls/${PR_NUMBER}/files" --paginate \
  --jq '.[].filename' | head -n 400 >"$WORK_DIR/files.txt"

# Полный diff PR; при превышении лимита обрезаем с явной пометкой.
gh api "repos/${REPO}/pulls/${PR_NUMBER}" \
  -H "Accept: application/vnd.github.v3.diff" \
  >"$WORK_DIR/diff.patch" || true

DIFF_NOTE=""
DIFF_SIZE="$(wc -c <"$WORK_DIR/diff.patch" | tr -d ' ')"
if [[ "$DIFF_SIZE" -gt "$MAX_DIFF_CHARS" ]]; then
  head -c "$MAX_DIFF_CHARS" "$WORK_DIR/diff.patch" >"$WORK_DIR/diff.trunc"
  mv "$WORK_DIR/diff.trunc" "$WORK_DIR/diff.patch"
  DIFF_NOTE=" (TRUNCATED to ${MAX_DIFF_CHARS} chars; original ${DIFF_SIZE})"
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
import json, pathlib, sys, urllib.request

work = pathlib.Path(sys.argv[1])
model = sys.argv[2]
system = (work / "system.md").read_text(encoding="utf-8")
user = (work / "user.md").read_text(encoding="utf-8")

payload = {
    "model": model,
    "max_tokens": 8192,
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

python3 - "$WORK_DIR/response.json" "$WORK_DIR/review.md" "$MODEL" <<'PY'
import json, pathlib, sys

data = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
out = pathlib.Path(sys.argv[2])
model = sys.argv[3]
parts = [
    block.get("text", "")
    for block in data.get("content", [])
    if block.get("type") == "text"
]
review = "\n".join(parts).strip()
if not review:
    raise SystemExit("empty model response")
out.write_text(
    "\n".join(
        [
            "## Deep PR review (Anthropic / BYOK)",
            "",
            f"_Автоматический ревьюер. Модель: `{model}`._",
            "",
            review,
            "",
        ]
    ),
    encoding="utf-8",
)
PY

MARKER="<!-- ambt-deep-review -->"
BODY="$(cat "$WORK_DIR/review.md"; echo "$MARKER")"
printf '%s\n' "$BODY" >"$WORK_DIR/comment.md"

EXISTING_ID="$(gh api "repos/${REPO}/issues/${PR_NUMBER}/comments" --paginate \
  --jq ".[] | select(.body | contains(\"${MARKER}\")) | .id" | head -n 1 || true)"

if [[ -n "${EXISTING_ID}" ]]; then
  gh api --method PATCH "repos/${REPO}/issues/comments/${EXISTING_ID}" \
    -F body=@"$WORK_DIR/comment.md" >/dev/null
  echo "updated comment ${EXISTING_ID}"
else
  gh api --method POST "repos/${REPO}/issues/${PR_NUMBER}/comments" \
    -F body=@"$WORK_DIR/comment.md" >/dev/null
  echo "created new review comment"
fi
