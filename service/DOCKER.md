# Docker Setup for GateKeeper Service

This document explains how to use Docker to run the GateKeeper service in both development and production environments.

## 🏗️ Architecture

The service consists of three main components:
- **GateKeeper Service**: Node.js/TypeScript application
- **PostgreSQL**: Primary database
- **Redis**: Caching layer

## 📁 Docker Files

- `Dockerfile` - Production build with multi-stage optimization
- `Dockerfile.dev` - Development build with hot reloading
- `docker-compose.yml` - Production environment
- `docker-compose.dev.yml` - Development environment
- `.dockerignore` - Optimizes build context

## 🚀 Quick Start

### Development Environment

1. **Start development services:**
   ```bash
   docker-compose -f docker-compose.dev.yml up -d
   ```

2. **View logs:**
   ```bash
   docker-compose -f docker-compose.dev.yml logs -f gatekeeper-service
   ```

3. **Stop services:**
   ```bash
   docker-compose -f docker-compose.dev.yml down
   ```

### Production Environment

1. **Set production environment variables:**
   ```bash
   export JWT_SECRET="your-secure-jwt-secret"
   ```

2. **Start production services:**
   ```bash
   docker-compose up -d
   ```

3. **View logs:**
   ```bash
   docker-compose logs -f gatekeeper-service
   ```

4. **Stop services:**
   ```bash
   docker-compose down
   ```

## 🔧 Service Ports

### Development
- **GateKeeper Service**: 8000
- **PostgreSQL**: 5433 (external), 5432 (internal)
- **Redis**: 6380 (external), 6379 (internal)

### Production
- **GateKeeper Service**: 8000
- **PostgreSQL**: 5432
- **Redis**: 6379

## 📊 Health Checks

All services include health checks:
- **GateKeeper Service**: HTTP health endpoint at `/health`
- **PostgreSQL**: `pg_isready` command
- **Redis**: `redis-cli ping` command

## 🔒 Security Features

- Non-root user in production containers
- Health checks for service monitoring
- Network isolation with custom bridges
- Environment variable configuration
- SSL/TLS support (configurable)

## 📈 Monitoring

### Check Service Status
```bash
# Development
docker-compose -f docker-compose.dev.yml ps

# Production
docker-compose ps
```

### View Service Logs
```bash
# Development
docker-compose -f docker-compose.dev.yml logs [service-name]

# Production
docker-compose logs [service-name]
```

### Access Service Shells
```bash
# Development
docker exec -it gatekeeper-service-dev sh

# Production
docker exec -it gatekeeper-service sh
```

## 🗄️ Data Persistence

### Development
- Uses separate volumes to avoid conflicts
- Data is preserved between container restarts

### Production
- Persistent volumes for database and cache
- Automatic backups with volume mounting

## 🔄 Updates and Maintenance

### Rebuild Services
```bash
# Development
docker-compose -f docker-compose.dev.yml build --no-cache

# Production
docker-compose build --no-cache
```

### Update Dependencies
```bash
# Rebuild and restart
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml build --no-cache
docker-compose -f docker-compose.dev.yml up -d
```

## 🚨 Troubleshooting

### Common Issues

1. **Port Conflicts**: Ensure ports 8000, 5432/5433, 6379/6380 are available
2. **Permission Issues**: Check file permissions for mounted volumes
3. **Memory Issues**: Adjust Redis memory limits in docker-compose files

### Reset Everything
```bash
# Stop and remove all containers, networks, and volumes
docker-compose -f docker-compose.dev.yml down -v
docker-compose down -v

# Remove all images
docker rmi $(docker images -q)
```

## 📝 Environment Variables

### Required
- `NODE_ENV`: Environment mode (development/production)
- `SERVICE_PORT`: Service port (default: 8000)
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: JWT signing secret

### Optional
- `CORS_ORIGIN`: Allowed CORS origins
- `RATE_LIMIT_WINDOW_MS`: Rate limiting window
- `RATE_LIMIT_MAX_REQUESTS`: Maximum requests per window
- `LOG_LEVEL`: Logging level
- `LOG_FILE`: Log file path

## 🔗 External Services

The service can connect to external PostgreSQL and Redis instances by updating the environment variables in the docker-compose files.
