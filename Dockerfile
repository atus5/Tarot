FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /build/backend
COPY backend/pom.xml ./
COPY backend/src ./src
RUN mvn --batch-mode --no-transfer-progress package \
    && cp target/tarot-*.jar /build/tarot.jar

FROM node:24-bookworm-slim AS frontend-build
WORKDIR /build/frontend
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN TAROT_BUILD_STANDALONE=1 npm run build

FROM eclipse-temurin:21-jre-jammy AS java-runtime

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    JAVA_HOME=/opt/java/openjdk
COPY --from=java-runtime /opt/java/openjdk /opt/java/openjdk
COPY --from=backend-build /build/tarot.jar /app/tarot.jar
COPY --from=frontend-build --chown=node:node /build/frontend/.next/standalone /app/frontend
COPY --from=frontend-build --chown=node:node /build/frontend/.next/static /app/frontend/.next/static
COPY --from=frontend-build --chown=node:node /build/frontend/public /app/frontend/public
COPY deploy/start.sh /app/start.sh
RUN sed -i 's/\r$//' /app/start.sh
USER node
EXPOSE 10000
ENTRYPOINT ["/bin/bash", "/app/start.sh"]
