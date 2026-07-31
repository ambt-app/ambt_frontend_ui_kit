# syntax=docker/dockerfile:1

# Build context is this package directory (./frontend/ambt_ui_kit).

FROM node:22-alpine AS base
WORKDIR /app
ENV PNPM_HOME=/pnpm CI=true
ENV PATH=$PNPM_HOME:$PATH
# Manifests only: dependency layer stays cached while sources change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# packageManager in package.json pins the pnpm version.
# --ignore-scripts: lefthook prepare needs git, which alpine node image lacks;
# hooks are for local checkouts, not the container runtime.
RUN corepack enable pnpm && corepack install && pnpm install --frozen-lockfile --ignore-scripts

# Dev: Storybook dev-server, sources bind-mounted at /app.
# node_modules come from this image via anonymous volumes (see docker-compose.yml).
FROM base AS dev
EXPOSE 6006
CMD ["pnpm", "storybook"]

# Library build: produces dist/ for publishing or for copying into another image.
# The package is consumed from GitHub Packages, so there is no nginx/prod stage here.
FROM base AS builder
COPY . .
RUN pnpm build
