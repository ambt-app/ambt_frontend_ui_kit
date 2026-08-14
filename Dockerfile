# syntax=docker/dockerfile:1

# Образ существует ровно для одной цели — поднять dev-Storybook пакета сервисом
# `ui-kit-storybook` в docker-compose. Больше он ни для чего не нужен:
# в MFE пакет ставится как обычная npm-библиотека из GitHub Packages, а публикует его
# CI (workflow `release.yml` по пушу тега `v*`), не докер. Поэтому здесь нет ни стадии
# сборки библиотеки, ни nginx/prod-стадии.
#
# Два дев-сервера: React (:6006 → ui.ambt.dev) и Vue (:6007 → ui-vue.ambt.dev).
#
# Build-контекст — `frontend/` (см. docker-compose): рядом лежат ambt_ui_kit и
# ambt_icons. `@ambt-app/icons` ставим с `file:/opt/ambt_icons`, чтобы витрине
# не нужен был NPM_TOKEN (в манифесте пакета по-прежнему semver для потребителей).

FROM node:22-alpine AS dev
WORKDIR /app
ENV PNPM_HOME=/pnpm CI=true
ENV PATH=$PNPM_HOME:$PATH

# Манифесты ui-kit: слой зависимостей кешируется при правках исходников.
COPY ambt_ui_kit/package.json ambt_ui_kit/pnpm-lock.yaml ambt_ui_kit/pnpm-workspace.yaml ambt_ui_kit/.npmrc ./
# Только то, что нужно резолву exports → dist (без node_modules иконок).
# Перед `docker compose build` в sibling `ambt_icons` должен быть свежий
# `pnpm build` — иначе витрина получит устаревший barrel без новых иконок
# (например DocumentIcon) и Empty-стори упадёт / останется без глифа.
COPY ambt_icons/package.json /opt/ambt_icons/package.json
COPY ambt_icons/dist /opt/ambt_icons/dist
RUN test -f /opt/ambt_icons/dist/react/icons/DocumentIcon.js && \
    test -f /opt/ambt_icons/dist/vue/icons/DocumentIcon.js && \
    grep -q 'DocumentIcon' /opt/ambt_icons/dist/react/icons/index.js && \
    grep -q 'DocumentIcon' /opt/ambt_icons/dist/vue/icons/index.js

# В образе подменяем registry-зависимость на sibling checkout и сбрасываем
# lockfile: иначе pnpm всё равно ходит за tarball'ом из GitHub Packages.
RUN node -e "const fs=require('fs'); const p=JSON.parse(fs.readFileSync('package.json','utf8')); p.dependencies=p.dependencies||{}; p.dependencies['@ambt-app/icons']='file:/opt/ambt_icons'; fs.writeFileSync('package.json', JSON.stringify(p,null,2)+'\n');" && \
    rm -f pnpm-lock.yaml

# Версия pnpm — packageManager в package.json.
# verify-deps-before-run=false: bind-mount вернёт semver в package.json, без этого
# `pnpm storybook` снова полезет в GitHub Packages (ADR-002 / AGENTS.md).
# --ignore-scripts: lefthook prepare требует git, которого нет в alpine.
RUN corepack enable pnpm && corepack install && \
    pnpm config set ignore-scripts true && \
    pnpm config set verify-deps-before-run false && \
    pnpm install --ignore-scripts

COPY ambt_ui_kit/docker-entrypoint-storybook.sh /docker-entrypoint-storybook.sh
RUN chmod +x /docker-entrypoint-storybook.sh
EXPOSE 6006 6007
CMD ["/docker-entrypoint-storybook.sh"]
