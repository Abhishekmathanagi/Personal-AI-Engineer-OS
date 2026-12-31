FROM node:24-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# These are public, and become part of the pages when they are built. Never pass a secret here.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_API_URL
RUN npm run build && chown -R node:node .next

USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
