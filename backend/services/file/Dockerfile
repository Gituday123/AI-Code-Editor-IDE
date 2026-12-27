FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/file/package*.json ./services/file/
RUN cd services/file && npm ci --omit=dev --no-audit --no-fund

COPY services/file ./services/file
COPY shared ./shared

WORKDIR /app/services/file

CMD [ "npm","start" ]