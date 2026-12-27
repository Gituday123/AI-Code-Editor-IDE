FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./gateway/package*.json ./gateway/
RUN cd gateway && npm ci --omit=dev --no-audit --no-fund

COPY gateway ./gateway
COPY shared ./shared

WORKDIR /app/gateway

CMD [ "npm","start" ]
