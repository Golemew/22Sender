FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm install --production=false

COPY . .

RUN npm run server:build

ARG EXPO_PUBLIC_DOMAIN
ENV EXPO_PUBLIC_DOMAIN=${EXPO_PUBLIC_DOMAIN}

RUN EXPO_PUBLIC_DOMAIN=${EXPO_PUBLIC_DOMAIN} node scripts/build.js

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["npm", "run", "server:prod"]
