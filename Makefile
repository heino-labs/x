.DEFAULT_GOAL := help
-include .env
export $(shell sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p' .env 2>/dev/null)
.PHONY: $(shell sed -n 's/^\([a-z0-9-]*\):.*/\1/p' $(MAKEFILE_LIST))

DEV_DIR        := .dev
DEV_SERVER_PID := $(DEV_DIR)/server.pid
DEV_SERVER_LOG := $(DEV_DIR)/server.log
DEV_WEB_PID    := $(DEV_DIR)/web.pid
DEV_WEB_LOG    := $(DEV_DIR)/web.log

DEV_WEB_HOST    ?= 127.0.0.1
DEV_WEB_URL     := http://localhost:3000
DEV_API_URL     := http://localhost:8080
DEV_SCANNER_URL := http://localhost:8000

DEV_HANDOVER_ENABLED             ?= true
DEV_OWNERSHIP_CONVERSION_ENABLED ?= true
BACKEND_TEST_JAVA_OPTIONS        ?= -XX:+EnableDynamicAgentLoading
DEV_COMPOSE_PROJECT_NAME         ?= skillhub

DEV_SERVER_PREPARE     := true
DEV_SERVER_CMD         := ./scripts/run-dev-app.sh
DEV_SERVER_SCANNER_ENV := \
	SKILLHUB_SECURITY_SCANNER_ENABLED=true \
	SKILLHUB_SECURITY_SCANNER_URL=$(DEV_SCANNER_URL) \
	SKILLHUB_SECURITY_SCANNER_MODE=upload \
	SKILLHUB_HANDOVER_ENABLED=$(DEV_HANDOVER_ENABLED) \
	SKILLHUB_OWNERSHIP_CONVERSION_ENABLED=$(DEV_OWNERSHIP_CONVERSION_ENABLED)
DEV_SERVER_RUN := bash -lc '$(DEV_SERVER_PREPARE) && exec env $(DEV_SERVER_SCANNER_ENV) $(DEV_SERVER_CMD)'
DEV_WEB_RUN    := pnpm exec vite --host $(DEV_WEB_HOST) --strictPort

DEV_COMPOSE  := docker compose -p $(DEV_COMPOSE_PROJECT_NAME)
FULL_COMPOSE := docker compose -f docker-compose.yml
DEV_PROCESS  := bash scripts/dev-process.sh
MVNW         := cd server && ./mvnw
MVNW_TEST    := cd server && JDK_JAVA_OPTIONS="$(BACKEND_TEST_JAVA_OPTIONS)" ./mvnw

# start_bg,<name>,<pid>,<log>,<cwd>,<cmd>
start_bg = if $(DEV_PROCESS) status --pid-file $(2) >/dev/null 2>&1; then \
		echo "$(1) already running (PID $$(cat $(2)))."; \
	else \
		echo "Starting $(1)..."; \
		$(DEV_PROCESS) start --pid-file $(2) --log-file $(3) --cwd $(4) -- $(5) >/dev/null; \
	fi

# wait_for,<name>,<url>,<attempts>,<hint>[,<pid>]
wait_for = echo "Waiting for $(1) on $(2) ..."; \
	for i in $$(seq 1 $(3)); do \
		if curl -sf $(2) >/dev/null; then echo "$(1) ready."; exit 0; fi; \
		$(if $(5),$(DEV_PROCESS) status --pid-file $(5) >/dev/null 2>&1 || break;) \
		sleep 2; \
	done; \
	echo "$(1) did not become ready. $(4)" >&2; exit 1

help: ## Show this help
	@awk 'BEGIN {FS = ":.*## "} \
		/^##@/ {printf "\n\033[1m%s\033[0m\n", substr($$0, 5)} \
		/^[a-z0-9-]+:.*## / {printf "  \033[36m%-24s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

##@ Local development

dev: ## Start dependency services
	$(DEV_COMPOSE) up -d --wait --remove-orphans

dev-all: ## Start dependencies, backend and web
	@mkdir -p $(DEV_DIR)
	@$(MAKE) --no-print-directory dev web-deps
	@$(call start_bg,Backend,$(DEV_SERVER_PID),$(DEV_SERVER_LOG),server,$(DEV_SERVER_RUN))
	@$(call start_bg,Frontend,$(DEV_WEB_PID),$(DEV_WEB_LOG),web,$(DEV_WEB_RUN))
	@$(call wait_for,Backend,$(DEV_API_URL)/actuator/health,120,Check $(DEV_SERVER_LOG),$(DEV_SERVER_PID))
	@$(call wait_for,Scanner,$(DEV_SCANNER_URL)/health,30,Check: $(DEV_COMPOSE) logs)
	@$(call wait_for,Frontend,$(DEV_WEB_URL),60,Check $(DEV_WEB_LOG),$(DEV_WEB_PID))
	@echo "Web $(DEV_WEB_URL) | API $(DEV_API_URL) | Scanner $(DEV_SCANNER_URL)"
	@echo "Mock users (X-Mock-User-Id): local-user, local-admin"

dev-down: ## Stop dependency services
	$(DEV_COMPOSE) down --remove-orphans

dev-all-down: ## Stop backend, web and dependencies
	@$(DEV_PROCESS) stop --pid-file $(DEV_SERVER_PID)
	@$(DEV_PROCESS) stop --pid-file $(DEV_WEB_PID)
	@$(MAKE) --no-print-directory dev-down

dev-all-reset: ## Wipe dev data volumes and restart everything
	@$(DEV_PROCESS) stop --pid-file $(DEV_SERVER_PID)
	@$(DEV_PROCESS) stop --pid-file $(DEV_WEB_PID)
	$(DEV_COMPOSE) down -v --remove-orphans
	rm -rf $(DEV_DIR)
	@$(MAKE) --no-print-directory dev-all

dev-server: ## Run backend in foreground
	cd server && bash -lc '$(DEV_SERVER_PREPARE) && exec env $(DEV_SERVER_SCANNER_ENV) $(DEV_SERVER_CMD)'

dev-server-restart: ## Restart background backend
	@mkdir -p $(DEV_DIR)
	@$(DEV_PROCESS) stop --pid-file $(DEV_SERVER_PID)
	@$(call start_bg,Backend,$(DEV_SERVER_PID),$(DEV_SERVER_LOG),server,$(DEV_SERVER_RUN))
	@$(call wait_for,Backend,$(DEV_API_URL)/actuator/health,60,Check $(DEV_SERVER_LOG),$(DEV_SERVER_PID))

dev-web: ## Run web in foreground
	cd web && pnpm exec vite --host $(DEV_WEB_HOST)

dev-logs: ## Follow logs (SERVICE=backend|frontend)
	@case "$${SERVICE:-backend}" in \
		backend)  tail -f $(DEV_SERVER_LOG) ;; \
		frontend) tail -f $(DEV_WEB_LOG) ;; \
		*) echo "Use SERVICE=backend or SERVICE=frontend" >&2; exit 1 ;; \
	esac

dev-github-sync: ## Run GitHub sync worker (needs SKILLHUB_GITHUB_SYNC_SERVICE_TOKEN)
	@test -n "$${SKILLHUB_GITHUB_SYNC_SERVICE_TOKEN:-}" || { echo "SKILLHUB_GITHUB_SYNC_SERVICE_TOKEN is required" >&2; exit 1; }
	@mkdir -p $(DEV_DIR)/github-sync-tmp
	cd github-sync-go && go build -o ../$(DEV_DIR)/github-sync ./cmd/github-sync
	SKILLHUB_GITHUB_SYNC_JAVA_URL=$(DEV_API_URL)/internal/github-sync/v1 \
	SKILLHUB_GITHUB_SYNC_TEMP_ROOT=$(abspath $(DEV_DIR))/github-sync-tmp \
	SKILLHUB_GITHUB_SYNC_MAX_WORKSPACE_BYTES=$${SKILLHUB_GITHUB_SYNC_MAX_WORKSPACE_BYTES:-536870912} \
	SKILLHUB_GITHUB_SYNC_TOTAL_WORKSPACE_BYTES=$${SKILLHUB_GITHUB_SYNC_TOTAL_WORKSPACE_BYTES:-536870912} \
	SKILLHUB_GITHUB_SYNC_MIN_FREE_BYTES=$${SKILLHUB_GITHUB_SYNC_MIN_FREE_BYTES:-134217728} \
	$(DEV_DIR)/github-sync

db-reset: ## Wipe dev database and re-run migrations
	$(DEV_COMPOSE) down -v --remove-orphans
	$(DEV_COMPOSE) up -d --wait --remove-orphans postgres
	$(MVNW) flyway:migrate -pl skillhub-app

##@ Docker stack

docker-up: ## Build and start full stack
	$(FULL_COMPOSE) up -d --build
docker-down: ## Stop full stack
	$(FULL_COMPOSE) down --remove-orphans
docker-reset: ## Stop full stack and wipe volumes
	$(FULL_COMPOSE) down -v --remove-orphans
docker-backup: ## Run a backup now
	./scripts/docker-backup.sh
docker-monitoring-up: ## Start Prometheus + Grafana
	$(FULL_COMPOSE) --profile monitoring up -d prometheus grafana
docker-monitoring-down: ## Stop Prometheus + Grafana
	$(FULL_COMPOSE) --profile monitoring stop prometheus grafana

##@ Build and test

build: build-backend build-frontend ## Build backend and web
test: test-backend test-frontend ## Run backend and web tests
clean: ## Remove build output, dev volumes and .dev/
	$(MVNW) clean
	$(DEV_COMPOSE) down -v
	rm -rf $(DEV_DIR)

generate-api: ## Regenerate OpenAPI types
	cd web && pnpm run generate-api

##@ Backend

build-backend: ## Build all modules
	$(MVNW) clean package -DskipTests
build-backend-app: ## Build skillhub-app with dependencies
	$(MVNW) -pl skillhub-app -am clean package -DskipTests
test-backend: ## Run all backend tests
	$(MVNW_TEST) test
test-backend-app: ## Run skillhub-app tests with dependencies
	$(MVNW_TEST) -pl skillhub-app -am test
##@ Web

web-deps: ## Install dependencies if missing or outdated
	@[ -f web/node_modules/.modules.yaml ] && [ ! web/pnpm-lock.yaml -nt web/node_modules/.modules.yaml ] \
		|| (cd web && CI=true pnpm install --frozen-lockfile)
build-frontend: web-deps ## Build web
	cd web && pnpm run build
test-frontend: web-deps ## Run unit tests
	cd web && pnpm run test
test-e2e-frontend: web-deps ## Run E2E tests
	cd web && pnpm run test:e2e
test-e2e-smoke-frontend: web-deps ## Run E2E smoke tests
	cd web && pnpm run test:e2e:smoke
typecheck-web: ## Type-check
	cd web && pnpm run typecheck
lint-web: ## Lint
	cd web && pnpm run lint

##@ CLI

build-cli: ## Build
	cd cli && bun run build
test-cli: ## Test
	cd cli && bun test
lint-cli: ## Lint
	cd cli && bun run lint
typecheck-cli: ## Type-check
	cd cli && bun run typecheck
publish-cli: ## Release patch version
	./cli/scripts/publish-cli.sh patch
publish-cli-minor: ## Release minor version
	./cli/scripts/publish-cli.sh minor
publish-cli-major: ## Release major version
	./cli/scripts/publish-cli.sh major

##@ Smoke tests

suite-smoke: ## Skill Suite lifecycle
	./scripts/suite-smoke-test.sh $(DEV_API_URL)
