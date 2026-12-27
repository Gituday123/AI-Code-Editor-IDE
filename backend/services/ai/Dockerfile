FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/ai/package*.json ./services/ai/
RUN cd services/ai && npm ci --omit=dev --no-audit --no-fund

COPY services/ai ./services/ai
COPY shared ./shared

WORKDIR /app/services/ai

CMD [ "npm","start" ]