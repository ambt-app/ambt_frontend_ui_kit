# syntax=docker/dockerfile:1

# Образ существует ровно для одной цели — поднять dev-Storybook пакета сервисом
# `ui-kit-storybook` в docker-compose. Больше он ни для чего не нужен:
# в MFE пакет ставится как обычная npm-библиотека из GitHub Packages, а публикует его
# CI (workflow `release.yml` по пушу тега `v*`), не докер. Поэтому здесь нет ни стадии
# сборки библиотеки, ни nginx/prod-стадии.
#
# Два дев-сервера: React (:6006 → ui.ambt.dev) и Vue (:6007 → ui-vue.ambt.dev).
# Build-контекст — каталог самого пакета (в monorepo platform обычно
# frontend/ambt_ui_kit; путь может отличаться).

FROM node:22-alpine AS dev
WORKDIR /app
ENV PNPM_HOME=/pnpm CI=true
ENV PATH=$PNPM_HOME:$PATH
# Только манифесты: слой с зависимостями остаётся в кеше при правках исходников.
# Сами исходники приезжают bind-mount'ом на /app, а node_modules из образа
# сохраняет анонимный том (см. docker-compose.yml).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# Версия pnpm зафиксирована полем packageManager в package.json.
# --ignore-scripts: lefthook prepare требует git, которого нет в alpine-образе node;
# хуки нужны локальным checkout'ам, а не рантайму контейнера.
RUN corepack enable pnpm && corepack install && pnpm install --frozen-lockfile --ignore-scripts
COPY docker-entrypoint-storybook.sh /docker-entrypoint-storybook.sh
RUN chmod +x /docker-entrypoint-storybook.sh
EXPOSE 6006 6007
CMD ["/docker-entrypoint-storybook.sh"]
