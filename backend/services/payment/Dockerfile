FROM node:22-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY ./services/payment/package*.json ./services/payment/
RUN cd services/payment && npm ci --omit=dev --no-audit --no-fund

COPY services/payment ./services/payment
COPY shared ./shared

WORKDIR /app/services/payment

CMD [ "npm","start" ]