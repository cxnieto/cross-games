FROM node:24-slim AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web .
RUN npm run build

FROM node:24-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server .
COPY --from=web /web/dist /app/web/dist
RUN mkdir -p uploads && chown -R node:node .
USER node
ENV NODE_ENV=production WEB_DIST=../web/dist
EXPOSE 3000
CMD ["npm", "start"]
