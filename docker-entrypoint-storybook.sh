#!/bin/sh
# Поднимает обе dev-витрины в одном контейнере:
# React :6006 (ui.ambt.dev) и Vue :6007 (ui-vue.ambt.dev).
# Если один процесс падает — гасим второй и выходим, чтобы healthcheck/compose
# увидели аварию, а не «частично живой» контейнер.
set -eu

# --host 0.0.0.0: Storybook 10 по умолчанию слушает только 127.0.0.1, и Traefik
# из сети edge получает 502 (AMBT-318). Флаг — только здесь: локальные скрипты
# package.json остаются на loopback.
pnpm storybook --host 0.0.0.0 &
pid_react=$!
pnpm storybook:vue --host 0.0.0.0 &
pid_vue=$!

term() {
  kill "$pid_react" "$pid_vue" 2>/dev/null || true
  wait "$pid_react" "$pid_vue" 2>/dev/null || true
}
trap term EXIT INT TERM

while kill -0 "$pid_react" 2>/dev/null && kill -0 "$pid_vue" 2>/dev/null; do
  sleep 1
done

exit 1
