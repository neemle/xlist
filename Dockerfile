FROM node:24-alpine AS backend-deps

WORKDIR /backend

COPY apps/backend/package.json ./package.json

RUN npm install

FROM node:24-alpine AS backend-build

WORKDIR /backend

COPY --from=backend-deps /backend/package.json ./package.json
COPY --from=backend-deps /backend/node_modules ./node_modules
COPY apps/backend/tsconfig.json ./tsconfig.json
COPY apps/backend/tsconfig.build.json ./tsconfig.build.json
COPY apps/backend/nest-cli.json ./nest-cli.json
COPY apps/backend/src ./src

RUN npm run build
RUN npm prune --omit=dev

FROM node:24-alpine AS frontend-deps

WORKDIR /frontend

COPY apps/frontend/package.json ./package.json

RUN npm install

FROM node:24-alpine AS frontend-build

WORKDIR /frontend

COPY --from=frontend-deps /frontend/node_modules ./node_modules
COPY apps/frontend/ ./

RUN npm run build

FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=backend-build /backend/node_modules ./node_modules
COPY --from=backend-build /backend/dist ./dist
COPY --from=frontend-build /frontend/dist/frontend/browser ./public

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "dist/src/main.js"]

