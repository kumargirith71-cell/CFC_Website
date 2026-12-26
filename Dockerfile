# =============================================================================
# Frontend Dockerfile — React + Vite + Three.js Production Image
# Multi-stage build: Node 22 Alpine -> Nginx 1.27 Alpine SPA server
# =============================================================================

# --- Stage 1: Build ---
FROM node:22-alpine AS builder

WORKDIR /app

# Optional build-time API base URL.
# Leave empty ("") when served behind the same-origin Nginx reverse proxy (/api).
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Install dependencies using clean lockfile install when available
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy application source and build static bundle
COPY . .
RUN npm run build

# --- Stage 2: Serve ---
FROM nginx:1.27-alpine AS runtime

LABEL org.opencontainers.image.title="Girith Kumar Portfolio Frontend" \
      org.opencontainers.image.description="React Three Fiber 3D portfolio and Admin CMS served via Nginx"

# Remove default site and write a self-contained SPA config so standalone builds work.
# docker-compose.yml mounts ../nginx/frontend.conf over this file for centralized config.
RUN rm -f /etc/nginx/conf.d/default.conf \
    && cat <<'EOF' > /etc/nginx/conf.d/default.conf
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(?:js|css|svg|png|jpg|jpeg|gif|ico|webp|woff|woff2|ttf|eot|glb|gltf)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location = /healthz {
        access_log off;
        return 200 "ok\n";
        add_header Content-Type text/plain;
    }
}
EOF

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
