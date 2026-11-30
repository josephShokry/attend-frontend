FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_ATTEND_API_URL=http://localhost:3000/api
ENV NEXT_PUBLIC_ATTEND_API_URL=${NEXT_PUBLIC_ATTEND_API_URL}
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY app ./app
COPY next.config.ts tsconfig.json next-env.d.ts ./
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/.next-prod/standalone ./
COPY --from=build /app/.next-prod/static ./.next-prod/static
EXPOSE 3001
CMD ["node", "server.js"]
