# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /workspace
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY src ./src
COPY public ./public
COPY index.html tsconfig.json vite.config.ts ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
ENV BACKEND_ORIGIN=http://portal-api:8080 \
    NGINX_ENVSUBST_FILTER="^BACKEND_ORIGIN$" \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp
COPY nginx.conf.template /etc/nginx/templates/portal.conf.template
COPY --from=build /workspace/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=15s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["nginx", "-c", "/tmp/portal.conf", "-g", "daemon off;"]
