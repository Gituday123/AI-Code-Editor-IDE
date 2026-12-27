FROM node:22-bookworm-slim AS build
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/terminal/package*.json ./services/terminal/
RUN cd services/terminal && npm ci --omit=dev --no-audit --no-fund

COPY services/terminal ./services/terminal
COPY shared ./shared

FROM node:22-bookworm-slim
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/services/terminal ./services/terminal
COPY --from=build /app/shared ./shared

WORKDIR /app/services/terminal

CMD [ "npm","start" ]