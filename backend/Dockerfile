# Build stage: compile and package the app with the project's Maven wrapper.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

# Download dependencies first so they are cached between builds when only the code changes.
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src src
# Tests need a database and API keys, so they are not run during the image build.
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

# GeoIP stage: the free DB-IP "IP to City Lite" database (CC BY 4.0; the admin view shows the
# attribution). Not in git. This month's file may not be out yet, so last month's is the fallback.
# If both downloads fail the image still builds and countries/cities stay empty.
FROM alpine:3.20 AS geoip
RUN mkdir /geoip && for month in "$(date -u +%Y-%m)" "$(date -u -d "@$(( $(date +%s) - 2678400 ))" +%Y-%m)"; do       if wget -q -O /tmp/db.mmdb.gz "https://download.db-ip.com/free/dbip-city-lite-${month}.mmdb.gz"; then         gunzip -c /tmp/db.mmdb.gz > /geoip/dbip-city-lite.mmdb && rm /tmp/db.mmdb.gz && break;       fi;     done;     [ -s /geoip/dbip-city-lite.mmdb ] || echo "WARNING: DB-IP download failed; GeoIP will be empty."

# Run stage: JRE only, as a non-root user.
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 spring
COPY --from=build /workspace/app.jar app.jar
# Read from app.geoip.database (data/dbip-city-lite.mmdb, relative to /app).
COPY --from=geoip --chown=spring /geoip/ data/
USER spring

# application.properties binds to 127.0.0.1 for local use; in a container the app must listen on
# all interfaces so Render can reach it. Render sets PORT; server.port defaults to 8080.
ENV SERVER_ADDRESS=0.0.0.0
EXPOSE 8080

ENTRYPOINT ["java", "-Xmx300m", "-jar", "app.jar"]
