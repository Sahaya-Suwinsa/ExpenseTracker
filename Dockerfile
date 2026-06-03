# Dockerfile for containerized deployment
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Install dependency files first to utilize Docker layer caching
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Copy remaining codebase
COPY . .

# Build Next.js application
RUN npm run build

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Start production server
CMD ["npm", "run", "start"]
