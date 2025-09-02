# GateKeeper Service Docker Management

.PHONY: help dev prod dev-build prod-build dev-logs prod-logs dev-shell prod-shell clean

help: ## Show this help message
	@echo "GateKeeper Service Docker Management"
	@echo "=================================="
	@echo ""
	@echo "Development Commands:"
	@echo "  dev         - Start development environment"
	@echo "  dev-build   - Build development containers"
	@echo "  dev-logs    - View development logs"
	@echo "  dev-shell   - Access development service shell"
	@echo ""
	@echo "Production Commands:"
	@echo "  prod        - Start production environment"
	@echo "  prod-build  - Build production containers"
	@echo "  prod-logs   - View production logs"
	@echo "  prod-shell  - Access production service shell"
	@echo ""
	@echo "Utility Commands:"
	@echo "  clean       - Clean up all containers and volumes"
	@echo "  help        - Show this help message"

# Development Commands
dev: ## Start development environment
	docker-compose -f development/docker-compose.dev.yml up -d

dev-build: ## Build development containers
	docker-compose -f development/docker-compose.dev.yml build --no-cache

dev-logs: ## View development logs
	docker-compose -f development/docker-compose.dev.yml logs -f

dev-shell: ## Access development service shell
	docker exec -it gatekeeper-service-dev sh

# Production Commands
prod: ## Start production environment
	docker-compose -f production/docker-compose.yml up -d

prod-build: ## Build production containers
	docker-compose -f production/docker-compose.yml build --no-cache

prod-logs: ## View production logs
	docker-compose -f production/docker-compose.yml logs -f

prod-shell: ## Access production service shell
	docker exec -it gatekeeper-service sh

# Utility Commands
clean: ## Clean up all containers and volumes
	docker-compose -f development/docker-compose.dev.yml down -v
	docker-compose -f production/docker-compose.yml down -v
	docker system prune -f

status: ## Check service status
	@echo "Development Services:"
	docker-compose -f development/docker-compose.dev.yml ps
	@echo ""
	@echo "Production Services:"
	docker-compose -f production/docker-compose.yml ps

restart-dev: ## Restart development services
	docker-compose -f development/docker-compose.dev.yml restart

restart-prod: ## Restart production services
	docker-compose -f production/docker-compose.yml restart

# Quick setup commands
setup-dev: ## Setup development environment
	@echo "Setting up development environment..."
	cp config/.env.production ../.env
	@echo "Development environment ready!"

setup-prod: ## Setup production environment
	@echo "Setting up production environment..."
	cp config/.env.production ../.env
	@echo "Production environment ready!"
