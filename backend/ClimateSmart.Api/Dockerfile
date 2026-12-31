# Single-container deployment for the Climate Smart Design Toolkit:
# React/Vite frontend (same-origin) + .NET 8 API + headless Blender for real GLB conversion.
# Build context is the repository root.

FROM node:20-bookworm-slim AS frontend
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tailwind.config.ts postcss.config.js tsconfig.json tsconfig.node.json ./
COPY src ./src
COPY public ./public
# Empty by default: the frontend calls the API on the same origin as this container.
ARG VITE_API_BASE=""
ENV VITE_API_BASE=${VITE_API_BASE}
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS backend-build
WORKDIR /src
COPY backend/ClimateSmart.Api/ClimateSmart.Api.csproj backend/ClimateSmart.Api/
RUN dotnet restore backend/ClimateSmart.Api/ClimateSmart.Api.csproj
COPY backend/ClimateSmart.Api/ backend/ClimateSmart.Api/
RUN dotnet publish backend/ClimateSmart.Api/ClimateSmart.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0-bookworm-slim AS final
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      xz-utils \
      libx11-6 \
      libxrender1 \
      libxi6 \
      libxxf86vm1 \
      libxfixes3 \
      libsm6 \
      libice6 \
      libgl1 \
      libglu1-mesa \
      libxkbcommon0 \
    && rm -rf /var/lib/apt/lists/*

# Official Blender 4.2 LTS headless build (matches the Python conversion script API).
RUN curl -fsSL https://download.blender.org/release/Blender4.2/blender-4.2.9-linux-x64.tar.xz -o /tmp/blender.tar.xz \
    && mkdir -p /opt/blender \
    && tar -xf /tmp/blender.tar.xz -C /opt/blender --strip-components=1 \
    && rm /tmp/blender.tar.xz \
    && ln -s /opt/blender/blender /usr/local/bin/blender

WORKDIR /app
COPY --from=backend-build /app/publish .
COPY --from=frontend /src/dist ./wwwroot

ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    Processing__BlenderPath=/opt/blender/blender \
    Storage__Provider=Local \
    Storage__LocalRoot=/app/App_Data/storage \
    Database__Path=/app/App_Data/climatesmart.db

EXPOSE 8080
ENTRYPOINT ["dotnet", "ClimateSmart.Api.dll"]
