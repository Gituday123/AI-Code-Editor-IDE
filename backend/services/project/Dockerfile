FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/project/package*.json ./services/project/
RUN cd services/project && npm ci --omit=dev --no-audit --no-fund

COPY services/project ./services/project
COPY shared ./shared

WORKDIR /app/services/project

CMD [ "npm","start" ]