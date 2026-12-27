FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/auth/package*.json ./services/auth/
RUN cd services/auth && npm ci --omit=dev --no-audit --no-fund

COPY services/auth ./services/auth
COPY shared ./shared

WORKDIR /app/services/auth

CMD [ "npm","start" ]