ARG APP_PATH=.

FROM node:24-alpine AS deps

ARG APP_PATH

WORKDIR /app

COPY ${APP_PATH}/package.json ./package.json

RUN npm install

FROM node:24-alpine AS build

ARG APP_PATH

WORKDIR /app

COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY ${APP_PATH}/tsconfig.json ./tsconfig.json
COPY ${APP_PATH}/tsconfig.build.json ./tsconfig.build.json
COPY ${APP_PATH}/nest-cli.json ./nest-cli.json
COPY ${APP_PATH}/src ./src

RUN npm run build

FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "dist/src/main.js"]
