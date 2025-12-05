# Backend Dockerfile
# Multi-stage build to keep runtime image small
FROM node:18-alpine AS build

# Install build tools required for compiling native modules (better-sqlite3)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy package files and install production deps (this will compile native modules)
COPY package*.json ./
RUN npm ci --only=production

# Copy source files
COPY . .

# Ensure data directory exists
RUN mkdir -p data


FROM node:18-alpine AS runtime
WORKDIR /app

# Copy only the production node_modules and application code from the build stage
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY --from=build /app/package*.json ./
COPY --from=build /app/data ./data

# Expose port used by the backend
EXPOSE 3001

# Use the production start script
CMD ["npm", "start"]
