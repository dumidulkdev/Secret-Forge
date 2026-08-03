# ── Build stage ────────────────────────────────────────────────────────
# NEXT_PUBLIC_SITE_URL must be set here, not at runtime — the static HTML
# embeds it. Pass it as a build arg:
#   docker build --build-arg SITE_URL=https://your-domain.com -t secret-forge .

FROM node:22-alpine AS build
ARG SITE_URL=https://secretforge.example
ENV NEXT_PUBLIC_SITE_URL=$SITE_URL

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
RUN npm install
COPY . .
RUN npx next build

# ── Serve stage ────────────────────────────────────────────────────────
# 7 MB total: nginx-alpine (~3 MB) + static files (~4 MB).
FROM nginx:alpine AS serve
COPY --from=build /app/out /usr/share/nginx/html

# All routes end with / (trailingSlash: true). nginx looks for
# /password/index.html when the request is /password/.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# The CSP meta tag in layout.tsx ships with the built HTML — no nginx-level
# header needed for the connect-src 'none' guarantee. But if you want the
# double layer, uncomment:
# ENV CSP_HEADER="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'"

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
