FROM node:22-bookworm-slim

WORKDIR /app

# System deps for Playwright Chromium + yt-dlp (music)
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl python3 python3-pip \
    && curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp \
       -o /usr/local/bin/yt-dlp && chmod a+rx /usr/local/bin/yt-dlp \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npx playwright install --with-deps chromium

COPY . .
RUN mkdir -p data && chown -R node:node /app

USER node
ENV NODE_ENV=production
CMD ["node", "src/index.js"]
