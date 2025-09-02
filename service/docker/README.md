# Docker Setup for GateKeeper Service

This folder contains all Docker-related configurations organized by environment and purpose.

## 📁 Folder Structure

```
docker/
├── production/           # Production environment files
│   ├── Dockerfile       # Production Dockerfile
│   └── docker-compose.yml
├── development/          # Development environment files
│   ├── Dockerfile.dev   # Development Dockerfile
│   └── docker-compose.dev.yml
├── config/              # Configuration files
│   ├── .dockerignore    # Docker build exclusions
│   └── .env.production  # Production environment template
├── Makefile             # Docker management commands
├── DOCKER.md            # Comprehensive Docker documentation
└── README.md            # This file
```

## 🚀 Quick Start

### From the docker folder:
```bash
cd docker

# Development
make dev

# Production
make prod

# View help
make help
```

### From the root folder:
```bash
# Development
docker-compose -f docker/development/docker-compose.dev.yml up -d

# Production
docker-compose -f docker/production/docker-compose.yml up -d
```

## 🔧 Available Commands

### Development
- `make dev` - Start development environment
- `make dev-build` - Build development containers
- `make dev-logs` - View development logs
- `make dev-shell` - Access development service shell

### Production
- `make prod` - Start production environment
- `make prod-build` - Build production containers
- `make prod-logs` - View production logs
- `make prod-shell` - Access production service shell

### Utility
- `make clean` - Clean up all containers and volumes
- `make status` - Check service status
- `make setup-dev` - Setup development environment
- `make setup-prod` - Setup production environment

## 📋 Environment Setup

### Development
```bash
cd docker
make setup-dev
```

### Production
```bash
cd docker
make setup-prod
```

## 🔍 Service Ports

### Development
- **GateKeeper Service**: 8000
- **PostgreSQL**: 5433 (external), 5432 (internal)
- **Redis**: 6380 (external), 6379 (internal)

### Production
- **GateKeeper Service**: 8000
- **PostgreSQL**: 5432
- **Redis**: 6379

## 📚 Documentation

- **`DOCKER.md`** - Complete Docker setup guide
- **`Makefile`** - Command shortcuts and automation
- **`README.md`** - This overview file

## 🚨 Important Notes

1. **Port Conflicts**: Development uses different external ports to avoid conflicts
2. **Environment Files**: Copy from `config/` folder to root as `.env`
3. **Networks**: Each environment uses separate networks for isolation
4. **Volumes**: Development and production use separate volumes

## 🔄 Updates

To update the Docker setup:
```bash
cd docker
make clean
make dev-build  # or prod-build
make dev        # or prod
```
