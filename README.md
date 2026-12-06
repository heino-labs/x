<div align="center">
  <img src="./skillhub-logo.svg" alt="HT PLUS Logo" width="120" height="120" />
  <h1>HT PLUS</h1>
  <p>An enterprise-grade, open-source agent skill registry — publish, discover, and manage reusable skill packages across your organization. </p>
  <p><a href="./docs/skillhub/quickstart.md">Getting started · Use your first skill in Codex</a></p>
</div>

<div align="center">

[![DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/iflytek/skillhub)
[![Docs](https://img.shields.io/badge/docs-zread.ai-4A90E2?logo=gitbook&logoColor=white)](https://zread.ai/iflytek/skillhub)
[![Discord](https://img.shields.io/badge/discord-join-5865F2?logo=discord&logoColor=white)](https://discord.gg/qHYvtDNPHS)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
[![Backend tests](https://github.com/iflytek/skillhub/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/iflytek/skillhub/actions/workflows/backend-tests.yml)
[![Docker](https://img.shields.io/badge/docker-ghcr.io-2496ED?logo=docker&logoColor=white)](https://ghcr.io/iflytek/skillhub)
[![Java](https://img.shields.io/badge/java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/21/)
[![React](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)](https://react.dev)

[![GitHub Stars](https://img.shields.io/github/stars/iflytek/skillhub?style=social)](https://github.com/iflytek/skillhub/stargazers)
[![GitHub Watchers](https://img.shields.io/github/watchers/iflytek/skillhub?style=social)](https://github.com/iflytek/skillhub/watchers)

</div>

<div align="center">

<a href="https://trendshift.io/repositories/24384?utm_source=repository-badge&amp;utm_medium=badge&amp;utm_campaign=badge-repository-24384" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/repositories/24384" alt="iflytek%2Fskillhub | Trendshift" width="250" height="55"/></a>&nbsp;&nbsp;<a href="https://aaif.io/" target="_blank" rel="noopener noreferrer"><img src="https://cdn.sanity.io/images/4o10fa7h/production/16dd7d8270b673d376cadca831ab3d5ea003bb89-838x203.svg" alt="AAIF Associate Member" height="55"/></a>

</div>

<div align="center">

English

</div>

---

<div align="center">
  <img src="https://xfyun-doc.xfyun.cn/lc-sp-skillhub-demo-1775551643410.gif" alt="HT PLUS Demo" width="800" />
</div>

HT PLUS is a self-hosted platform that gives teams a private,
governed place to share agent skills. Publish a skill package, push
it to a namespace, and let others find it through search or
install it via CLI. Built for on-premise deployment behind your
firewall, with the same polish you'd expect from a public registry.

> ⭐ If HT PLUS fits your team, **star** the repo to help other teams find it, and **Watch → Custom → Releases** to get notified when a new version ships.

## Share Great Skills

Great Skills become more valuable when they are shared. If you have a Skill that has
proved useful in real work or everyday life, share it with the HT PLUS community and
help grow an open, practical Skill ecosystem. We welcome Skills for daily life, office
work, learning and research, travel and events, content creation, data analysis, and
software development—not only engineering workflows.

High-quality community contributions may join the curated starter collection, making new
HT PLUS deployments useful from day one. You do not need to finish the full adaptation
before joining in: [open an issue](https://github.com/iflytek/skillhub/issues/new/choose)
with the Skill's source and the problem it solves, or submit a PR by following the
[Skill sharing guide](./builtin-skills/README.md).

## Documentation

- **[User Guide](https://iflytek.github.io/skillhub/)** — [English](docs/skillhub/quickstart.md): find, install, and use skills in your agent
- **[CLI reference](cli/README.md)** — Authentication, installation, upgrades, namespace synchronization, and local inventory
- **[Skill Suites](docs/skillhub/guide/skill-suites.md)** — Install a versioned collection and use its entry skill; [Suite Bundle import](docs/skillhub/guide/suite-bundle.md) is the separate authoring workflow
- **[Local deployment](docs/skillhub/guide/deployment.md)** — Run the registry locally with Docker Compose
- **[Developer workflow](docs/dev-workflow.md)** — Source development, checks, and documentation maintenance; [local run reference](docs/09-deployment.md) for local configuration
- **[Generated code overview](https://zread.ai/iflytek/skillhub)** — Supplementary architecture exploration; repository source and versioned documentation define current behavior
- **[Python Examples](./examples/python)** — Search, download, and publish skills via the REST API

## Governance and Safety

- **[Privacy and Data Governance](docs/PRIVACY_AND_DATA_GOVERNANCE.md)** —
  Data categories, operator responsibilities, retention, portability, and incident
  handling for public and self-hosted instances
- **[Content Safety](docs/CONTENT_SAFETY.md)** — Package safety expectations,
  review and reporting controls, appeals, and child-safety responsibilities
- **[Code of Conduct](CODE_OF_CONDUCT.md)** — Community standards and the private
  reporting channel
- **[Security Policy](https://github.com/iflytek/.github/blob/main/SECURITY.md)** —
  Private vulnerability reporting and coordinated disclosure

## Highlights

- **Self-Hosted & Private** — Deploy on your own infrastructure.
  Keep proprietary skills behind your firewall with full data
  sovereignty. One `make dev-all` command to get running locally.
- **Publish & Version** — Upload agent skill packages with semantic
  versioning, custom tags (`beta`, `stable`), and automatic
  `latest` tracking.
- **Discover** — Full-text search with filters by namespace,
  downloads, ratings, and recency. Visibility rules ensure
  users only see what they're authorized to.
- **Team Namespaces** — Organize skills under team or global scopes.
  Each namespace has its own members, roles (Owner / Admin /
  Member), and publishing policies.
- **Review & Governance** — Team admins review within their namespace;
  platform admins gate promotions to the global scope. Governance
  actions are audit-logged for compliance.
- **Social Features** — Star skills, rate them, and track downloads.
  Build a community around your organization's best practices.
- **Account Merging** — Consolidate multiple OAuth identities and
  API tokens under a single user account.
- **API Token Management** — Generate scoped tokens for CLI and
  programmatic access with prefix-based secure hashing.
- **CLI-First** — Native REST API plus a compatibility layer for
  existing ClawHub-style registry clients. Native CLI APIs are the
  primary supported path while protocol compatibility continues to
  expand.
- **Pluggable Storage** — Local filesystem for development, S3 /
  MinIO for optional object storage. Swap via config.
- **Internationalization** — Multi-language support with i18next: English, Vietnamese, and Japanese.

## Quick Start

Run the complete stack in Docker:

```bash
make docker-up
```

Open `http://localhost:3000`. The bootstrap admin is `admin` /
`ChangeMe!2026` (override with `BOOTSTRAP_ADMIN_PASSWORD`). Stop with
`make docker-down`; `make docker-reset` also removes local data volumes.

For host-based development, Docker Compose starts only the dependency services
while the backend and web UI run on the host:

```bash
make dev-all
```

See [Local Development](#local-development) for prerequisites and local users.

## HT PLUS CLI

Install and manage Agent skills from the command line:

```bash
# Install CLI
npm install -g @htplus/skillhub

# Or run directly
npx @htplus/skillhub@latest version

# Login
htplus login --token sk_xxx --registry https://skill.xfyun.cn

# Search and install skills
htplus search pdf
htplus install pdf-parser --agent codex

# List installed skills
htplus list
```

📖 Full guide: [docs/skillhub/guide/cli.md](docs/skillhub/guide/cli.md)

### Prerequisites

- Docker & Docker Compose for local dependency services
- For source development: Java 21, Node.js 22.13+ (22.x) or 24.x, and the pnpm version declared in `web/package.json`
- For CLI development: Bun (see [`cli/README.md`](cli/README.md))

### Local Development

```bash
make dev-all
```

> **For developers in China**: If Maven dependency download times out, configure Aliyun mirror. See [Local Development Guide](docs/dev-workflow.md) for details.

Then open:

- Web UI: `http://localhost:3000`
- Backend API: `http://localhost:8080`

By default, `make dev-all` starts the backend with the `local` profile.
In that mode, local development keeps the mock-auth users below and also
creates a password-based bootstrap admin account by default:

- `local-user` for normal publishing and namespace operations
- `local-admin` with `SUPER_ADMIN` for review and admin flows

Use them with the `X-Mock-User-Id` header in local development.

The local bootstrap admin is enabled by default in `application-local.yml`:

- username: `admin`
- password: `ChangeMe!2026`
- To disable it, set `BOOTSTRAP_ADMIN_ENABLED=false` before starting the backend.

Stop everything with:

```bash
make dev-all-down
```

Only when deliberately discarding local dependency data, reset with:

```bash
make dev-all-reset
```

Run `make help` to see all available commands.

Useful backend commands:

```bash
make test
make test-backend-app
make build-backend-app
```

Do not run `./mvnw -pl skillhub-app clean test` directly under `server/`.
`skillhub-app` depends on sibling modules in the same repo, and a standalone clean build
can fall back to stale artifacts from the local Maven repository, which surfaces misleading
`cannot find symbol` and signature-mismatch errors. Use `-am`, or the `make test-backend-app`
and `make build-backend-app` targets above.

For the full development workflow (local dev → PR), see [docs/dev-workflow.md](docs/dev-workflow.md).

### API Contract Sync

OpenAPI types for the web client are checked into the repository.
When backend API contracts change, regenerate the SDK and commit the
updated generated file:

```bash
make generate-api
```

For a stricter end-to-end drift check, run:

```bash
./scripts/check-openapi-generated.sh
```

This starts local dependencies, boots the backend, regenerates the
frontend schema, and fails if the checked-in SDK is stale.

### Upload Allowlist Override

Skill package upload validation uses the default extension allowlist from
[`SkillPackagePolicy.java`](./server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/validation/SkillPackagePolicy.java).
`SkillPublishProperties` uses that same list by default for
`skillhub.publish.allowed-file-extensions`.

If you need to replace the default allowlist at runtime, set:

```bash
SKILLHUB_PUBLISH_ALLOWED_FILE_EXTENSIONS=.md,.json,.xsd,.xsl,.dtd,.docx,.xlsx,.pptx
```

Spring Boot binds this environment variable to
`skillhub.publish.allowed-file-extensions`. When set, it replaces the default
allowlist instead of appending to it.

### Monitoring

The optional [`monitoring/`](./monitoring) directory provides Prometheus and Grafana deployment examples. It is not a ready-to-scrape backend configuration: the default application exposes only `health` and `info` Actuator endpoints. `/actuator/prometheus` also requires the `SUPER_ADMIN` or `AUDITOR` role under the current route policy, while the example scraper has no credentials configured.

Before enabling monitoring, configure metrics exposure and an authenticated access path appropriate to your deployment; verify that the scraper can actually read the endpoint. Do not make management endpoints public merely to satisfy the example. The example targets `host.docker.internal:8080`, which must resolve to your backend from the Prometheus container.

After adapting that configuration, start the optional stack:

```bash
cd monitoring
docker compose -f docker-compose.monitoring.yml up -d
```

Prometheus uses port `9090` and Grafana uses port `3001`. Replace the example Grafana administrator credentials before exposing it. Confirm scrape targets are healthy and metrics are present; starting the containers alone does not establish monitoring coverage. For tracing and request correlation, see the [observability developer guide](docs/observability-developer-guide.md).

## Smoke Test

A lightweight smoke test script is available at [`scripts/smoke-test.sh`](./scripts/smoke-test.sh).

Run it against a local backend:

```bash
./scripts/smoke-test.sh http://localhost:8080
```

Local runs can keep using one backend URL. If Actuator is exposed on a separate
host or port, set a separate Actuator target:

```bash
ACTUATOR_BASE_URL=http://skillhub-server:8080 \
  ./scripts/smoke-test.sh https://skillhub.example.com
```

The health check requires an Actuator JSON response, so an HTML SPA fallback is
reported as a routing or target error instead of a successful health response.

Admin label-management smoke checks run only when current admin credentials are
supplied explicitly:

```bash
SMOKE_ADMIN_USERNAME=admin SMOKE_ADMIN_PASSWORD='current-password' \
  ./scripts/smoke-test.sh http://localhost:8080
```

Use `SMOKE_ADMIN_CHECKS=false` for persistent environments where only non-admin
smoke checks should run. The script no longer falls back to bootstrap admin
password defaults.

## Architecture

<div align="center">
  <img src="./docs/skillhub/public/diagrams/architecture-overview.png" alt="HT PLUS system architecture" width="900" />
</div>

**Backend (Spring Boot 3.2.3, Java 21):**
- Multi-module Maven project with clean architecture
- Modules: app, domain, auth, search, storage, infra
- PostgreSQL with Flyway migrations (16 by default, 17 verified)
- Redis for session management
- S3/MinIO for skill package storage

**Frontend (React 19, TypeScript, Vite):**
- TanStack Router for routing
- TanStack Query for data fetching
- Tailwind CSS + Radix UI for styling
- OpenAPI TypeScript for type-safe API client
- i18next for internationalization

## HT PLUS and the Agent Skills Ecosystem

HT PLUS is a **registry and governance platform** — not a skill collection.
It is complementary to open skill catalogs such as
[`anthropics/skills`](https://github.com/anthropics/skills): that repository
popularized the **Agent Skill format** (a `SKILL.md` with `name` / `description`
frontmatter plus supporting files) and ships a curated set of example skills.
HT PLUS is where your organization **hosts, versions, governs, and distributes**
those skills privately.

|  | [`anthropics/skills`](https://github.com/anthropics/skills) | **HT PLUS** |
|---|---|---|
| What it is | A curated collection of example Agent Skills + the format spec | A self-hosted registry & governance platform for skills |
| Layer | Content — the skills themselves | Infrastructure — hosting, versioning, discovery, access control |
| Hosting | Public GitHub repository | Your own infrastructure, behind your firewall |
| Versioning | Git history | Semantic versions, tags (`beta` / `stable`), `latest` tracking |
| Access control | Public | Namespaces, RBAC, review & audit logging |
| Distribution | Clone / copy files | Full-text search + CLI install |

Because HT PLUS speaks the same `SKILL.md` format, skills from `anthropics/skills`
— or any Agent Skill folder — publish straight into your registry:

```bash
# Grab a skill from an open collection...
git clone https://github.com/anthropics/skills

# ...and publish it into your private HT PLUS registry
export SKILLHUB_REGISTRY=https://skillhub.your-company.com
export SKILLHUB_TOKEN=YOUR_API_TOKEN
npx @htplus/skillhub@latest publish ./skills/<category>/<skill-name>
```

> ⚖️ **Licensing**: honor each skill's own license when republishing. Most skills in
> `anthropics/skills` are Apache 2.0, but the document skills (DOCX/PDF/PPTX/XLSX) are
> source-available rather than open source — check the skill's `LICENSE` before redistributing.

**In short: use collections like `anthropics/skills` for content, and HT PLUS to
distribute it across your organization under governance.**

## Usage with Agent Platforms

HT PLUS works as a skill registry backend for several agent platforms. Point any of the clients below at your HT PLUS instance to publish, discover, and install skills.

### [OpenClaw](https://github.com/openclaw/openclaw)

[OpenClaw](https://github.com/openclaw/openclaw) is an open-source agent skill CLI. Configure it to use your HT PLUS endpoint as the registry:

```bash
# Configure registry URL
export CLAWHUB_REGISTRY=https://skillhub.your-company.com

# Authenticate once if needed
clawhub login --token YOUR_API_TOKEN

# Search and install skills
npx clawhub search email
npx clawhub install my-skill
npx clawhub install my-namespace--my-skill

# Publishing uses the first-party HT PLUS CLI
export SKILLHUB_REGISTRY=https://skillhub.your-company.com
export SKILLHUB_TOKEN=YOUR_API_TOKEN
npx @htplus/skillhub@latest publish ./my-skill --namespace my-space
```

`my-space--my-skill` is the canonical compat slug. HT PLUS parses it as
namespace `my-space` plus skill slug `my-skill`.

ClawHub compatibility covers search, inspection, and installation. Its publish
protocol is not compatible with HT PLUS; use the first-party CLI shown above.

> 💡 **Tip**: The above commands are not only applicable to OpenClaw, but also to other CLI Coding Agents or Agent assistants by specifying the installation directory (`--dir`). For example: `npx clawhub --dir ~/.claude/skills install my-skill`

📖 **[Complete OpenClaw Integration Guide →](./docs/openclaw-integration-en.md)**

### [Hermes Agent](https://github.com/NousResearch/hermes-agent)

[Hermes Agent](https://github.com/NousResearch/hermes-agent) uses the standard `SKILL.md` format and recursively discovers skills under `$HERMES_HOME/skills/`. Use HT PLUS CLI's explicit `--dir` option to install a complete HT PLUS package into Hermes without a registry adapter, then verify it with `hermes skills list`.

📖 **[Complete Hermes Agent Integration Guide →](./docs/hermes-integration-en.md)**

### [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`) discovers standard `SKILL.md` packages from `.dsh/skills` and the shared `.agents/skills` roots. Install directly into its skills directory with the HT PLUS CLI:

```bash
htplus install my-skill --dir ~/.dsh/skills
```

Project-scoped installs use `<repository>/.dsh/skills`; run them from the repository root. dsh watches its skill roots, so newly installed skills are discovered without restarting the process.

### [HarnessClaw Engine](https://github.com/harnessclaw/harnessclaw-engine)

[HarnessClaw Engine](https://github.com/harnessclaw/harnessclaw-engine) is a Go LLM programming assistant engine that exposes its capabilities over WebSocket. It loads skills from `SKILL.md` files with YAML frontmatter and parameter substitution, scanning each configured directory for `skill-name/SKILL.md` (default `~/.harnessclaw/workspace/skills/`, with earlier directories taking priority on name conflicts). Install a HT PLUS package straight into that directory with the CLI's `--dir` option, no registry adapter required:

```bash
npx clawhub --dir ~/.harnessclaw/workspace/skills install my-skill
```
### [AstronClaw](https://agent.xfyun.cn/astron-claw)

[AstronClaw](https://agent.xfyun.cn/astron-claw) is a cloud AI assistant built on OpenClaw's core capabilities, providing 24/7 online service through enterprise platforms like WeChat Work, DingTalk, and Feishu. It features a built-in skill system with over 130 official skills. You can connect it to a self-hosted HT PLUS registry to enable one-click skill installation, search repository, dialogue-based automatic installation, and even custom skills management within your organization.

### [Loomy](https://loomy.xunfei.cn/)

[Loomy](https://loomy.xunfei.cn/) is a desktop AI work partner focusing on real office scenarios. It integrates deeply with local files and system tools to build efficient automated workflows for individuals and small teams. By connecting Loomy to your HT PLUS registry, you can easily discover and install organization-specific skills to enhance your local desktop automation and productivity.

### [astron-agent](https://github.com/iflytek/astron-agent)

[astron-agent](https://github.com/iflytek/astron-agent) is the iFlytek Astron agent framework. Skills stored in HT PLUS can be referenced and loaded by astron-agent, enabling a governed, versioned skill lifecycle from development to production.

## Related Projects

HT PLUS is part of the **[iFlytek Astron](https://github.com/iflytek)** open-source ecosystem. If HT PLUS is useful to you, these sibling projects may be too:

- **[astron-agent](https://github.com/iflytek/astron-agent)** — Enterprise-grade, commercial-friendly agentic workflow platform for building next-generation SuperAgents. Skills published to HT PLUS can be loaded and run by astron-agent.
- **[astron-rpa](https://github.com/iflytek/astron-rpa)** — Agent-ready RPA suite with out-of-the-box automation tools, built for individuals and enterprises.

---

> 🌟 **Show & Tell** — Have you built something with HT PLUS? We'd love to hear about it!
> Share your use case, integration, or deployment story in the
> [**Discussions → Show and Tell**](https://github.com/iflytek/skillhub/discussions/categories/show-and-tell) category.

## Contributing

Contributions are welcome. Please open an issue first to discuss
what you'd like to change.

- Contribution guide: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Code of conduct: [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)

## 📞 Support

- 💬 **Community Discussion**: [GitHub Discussions](https://github.com/iflytek/skillhub/discussions)
- 🐛 **Bug Reports**: [Issues](https://github.com/iflytek/skillhub/issues)
- 👾 **Discord**: [Join our Server](https://discord.gg/qHYvtDNPHS)
- 👥 **WeChat Work Group**:

  ![WeChat Work Group](https://github.com/iflytek/astron-agent/raw/main/docs/imgs/WeCom_Group.png)

## License

Apache License 2.0
