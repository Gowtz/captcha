# Docker Setup for GateKeeper Service

This document explains how to use Docker to run the GateKeeper service in both development and production environments.

## 🏗️ Architecture

The service consists of three main components:
- **GateKeeper Service**: Node.js/TypeScript application
- **PostgreSQL**: Primary database
- **Redis**: Caching layer

## 📁 Docker Files Structure

```
docker/
├── production/           # Production environment files
│   ├── Dockerfile       # Production build with multi-stage optimization
│   └── docker-compose.yml
├── development/          # Development environment files
│   ├── Dockerfile.dev   # Development build with hot reloading
│   └── docker-compose.dev.yml
├── config/              # Configuration files
│   ├── .dockerignore    # Optimizes build context
│   └── .env.production  # Production environment template
├── Makefile             # Easy command shortcuts
├── DOCKER.md            # This comprehensive documentation
└── README.md            # Quick overview and folder structure
```

## 🚀 Quick Start

### Development Environment

1. **Navigate to docker folder:**
   ```bash
   cd docker
   ```

2. **Start development services:**
   ```bash
   make dev
   ```

3. **View logs:**
   ```bash
   make dev-logs
   ```

4. **Stop services:**
   ```bash
   docker-compose -f development/docker-compose.dev.yml down
   ```

### Production Environment

1. **Navigate to docker folder:**
   ```bash
   cd docker
   ```

2. **Set production environment variables:**
   ```bash
   export JWT_SECRET="your-secure-jwt-secret"
   ```

3. **Start production services:**
   ```bash
   make prod
   ```

4. **View logs:**
   ```bash
   make prod-logs
   ```

5. **Stop services:**
   ```bash
   docker-compose -f production/docker-compose.yml down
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
# From docker folder
make status

# Or manually
docker-compose -f development/docker-compose.dev.yml ps
docker-compose -f production/docker-compose.yml ps
```

### View Service Logs
```bash
# Development
make dev-logs

# Production
make prod-logs
```

### Access Service Shells
```bash
# Development
make dev-shell

# Production
make prod-shell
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
make dev-build

# Production
make prod-build
```

### Update Dependencies
```bash
# From docker folder
make clean
make dev-build  # or prod-build
make dev        # or prod
```

## 🚨 Troubleshooting

### Common Issues

1. **Port Conflicts**: Ensure ports 8000, 5432/5433, 6379/6380 are available
2. **Permission Issues**: Check file permissions for mounted volumes
3. **Memory Issues**: Adjust Redis memory limits in docker-compose files

### Reset Everything
```bash
# From docker folder
make clean

# Or manually
docker-compose -f development/docker-compose.dev.yml down -v
docker-compose -f production/docker-compose.yml down -v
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

## 🎯 Makefile Commands

### Quick Reference
```bash
cd docker

# Development
make dev          # Start development
make dev-build    # Build development
make dev-logs     # View development logs
make dev-shell    # Access development shell

# Production
make prod         # Start production
make prod-build   # Build production
make prod-logs    # View production logs
make prod-shell   # Access production shell

# Utility
make clean        # Clean everything
make status       # Check status
make help         # Show all commands
```

## 📚 Additional Resources

- **`README.md`** - Quick overview and folder structure
- **`Makefile`** - All available commands with descriptions
- **`config/`** - Configuration templates and build optimizations
