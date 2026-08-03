#!/usr/bin/env bash
# Deep PR review через Anthropic API (BYOK). Пишет PR review (REQUEST_CHANGES / APPROVE / COMMENT).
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
import json, pathlib, sys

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

python3 - "$WORK_DIR/response.json" "$WORK_DIR" "$MODEL" <<'PY'
import json, pathlib, re, sys

data = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
work = pathlib.Path(sys.argv[2])
model = sys.argv[3]
parts = [
    block.get("text", "")
    for block in data.get("content", [])
    if block.get("type") == "text"
]
review = "\n".join(parts).strip()
if not review:
    raise SystemExit("empty model response")

# Парсим решение модели; fallback по тексту вердикта / findings.
event = "COMMENT"
m = re.search(
    r"GITHUB_REVIEW_EVENT:\s*(REQUEST_CHANGES|APPROVE|COMMENT)\b",
    review,
    flags=re.IGNORECASE,
)
if m:
    event = m.group(1).upper()
else:
    lower = review.lower()
    has_finding_rows = bool(
        re.search(r"\|\s*(blocker|major|minor)\s*\|", lower, flags=re.I)
    )
    if has_finding_rows or "needs changes" in lower or "blocked" in lower:
        event = "REQUEST_CHANGES"
    elif "merge-ready" in lower or "no blockers" in lower:
        event = "APPROVE"

# Убираем служебную строку из тела ревью (не нужна читателю).
body_review = re.sub(
    r"(?m)^\s*`?GITHUB_REVIEW_EVENT:\s*(REQUEST_CHANGES|APPROVE|COMMENT)`?\s*$",
    "",
    review,
).strip()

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
print(f"parsed_event={event}")
PY

EVENT="$(tr -d '[:space:]' <"$WORK_DIR/review_event.txt")"
case "$EVENT" in
  REQUEST_CHANGES|APPROVE|COMMENT) ;;
  *)
    echo "invalid review event: $EVENT — fallback COMMENT" >&2
    EVENT=COMMENT
    ;;
esac

# PR Review API: REQUEST_CHANGES / APPROVE / COMMENT.
# commit_id = head SHA, чтобы ревью привязалось к актуальному коммиту PR.
gh api --method POST "repos/${REPO}/pulls/${PR_NUMBER}/reviews" \
  -f commit_id="$HEAD_SHA" \
  -f event="$EVENT" \
  -F body=@"$WORK_DIR/review.md" >/dev/null

echo "submitted PR review event=${EVENT} commit=${HEAD_SHA}"
