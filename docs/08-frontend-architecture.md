# skillhub Frontend Architecture Design

## 1 Tech stack

| Category | Choice | Description |
|------|------|------|
| Framework | React 19 + TypeScript | |
| Build | Vite | |
| Routing | TanStack Router | |
| Data fetching | TanStack Query | Manages all server data (API response cache, loading/error state) |
| UI components | shadcn/ui + Radix UI | |
| Styling | Tailwind CSS | |
| Local state | Zustand | Manages pure client state only |
| API client | openapi-fetch + openapi-typescript | |
| Icons | Lucide React | |

### 1.1 Responsibility boundary between Zustand and TanStack Query

- **TanStack Query**: manages all server data (API response cache, loading/error state)
- **Zustand**: manages pure client state only (UI preferences, sidebar expansion, theme, the currently selected namespace filter and so on)
- Do not cache server data in Zustand

## 2 Page structure

### 2.1 Portal area (public, anonymous access)

| Page | Path | Description |
|------|------|------|
| Home | `/` | Featured/popular/latest, search entry |
| Search page | `/search` | Keyword search + filter + sort |
| Skill suite market | `/suites` | Browse and search published skill suites |
| Skill suite detail | `/suite/{namespace}/{slug}` | Suite description, member skills and installation plan |
| Namespace home | `/space/{namespace}` | Space introduction + skill list |
| Skill detail page | `/space/{namespace}/{slug}` | README rendering, versions, rating, star, download; anonymous access to public skills is allowed |
| Version history | `/space/{namespace}/{slug}/versions` | Version list + changelog |

The portal area is open for anonymous browsing of PUBLIC skills that meet the read conditions. PUBLIC by itself does not guarantee downloadability. The hidden and visibility checks, the requirement that the container is ACTIVE at download time, and the publish and install gates of the target version still apply. Readable metadata of an archived skill does not mean it is downloadable.

### 2.2 Personal center (login required)

| Page | Path | Description |
|------|------|------|
| My skills | `/dashboard/skills` | Skills I published + unified lifecycle state |
| My skill suites | `/dashboard/suites` | Create and manage the skill suites I maintain |
| Publish skill | `/dashboard/publish` | Zip upload + preview + submit review |
| My stars | `/dashboard/stars` | Star list |
| Token management | `/dashboard/tokens` | Create/view/revoke |
| My namespaces | `/dashboard/namespaces` | Namespaces I take part in |

### 2.3 Namespace management (needs space ADMIN)

| Page | Path | Description |
|------|------|------|
| Member management | `/dashboard/namespaces/{slug}/members` | Member management |
| Space review | `/dashboard/namespaces/{slug}/reviews` | Pending review list |

### 2.4 Platform management (needs the corresponding platform role)

| Page | Path | Required role | Description |
|------|------|---------|------|
| Review center | `/dashboard/reviews` | SKILL_ADMIN | Global pending review list |
| Promotion review | `/dashboard/promotions` | SKILL_ADMIN | Review and history of first promotion, re-update and revocation requests |
| Skill management | `/dashboard/governance` | SKILL_ADMIN | Hide/restore skills, withdraw published versions |
| User management | `/admin/users` | USER_ADMIN | User list, role assignment, admission approval, ban/unban |
| Audit log | `/admin/audit-log` | AUDITOR | Operation log query |
| Namespace management | `/admin/namespaces` | SUPER_ADMIN | Create/archive/freeze |

SUPER_ADMIN can access all management pages. The route guard checks whether the user holds the corresponding role. The namespace home `/space/{namespace}` needs login; the single skill detail page allows anonymous access to public skills, and restricted content is still checked by the server.

## 3 Layout structure

- Portal area: top navigation + content area, no sidebar, to emphasize the browsing experience
- Dashboard / Admin: top navigation + left sidebar, management efficiency first
- Responsive: the mobile sidebar collapses into a drawer

## 3.1 Lifecycle display model

The frontend no longer assembles the skill lifecycle from `status + hidden + latestVersionStatus + viewingVersionStatus`. It consumes the projection returned by the backend uniformly:

- `headlineVersion`: the default main display candidate of the projection; the frontend can choose the display content by selected version or management preview, and each page is not guaranteed to show this field directly
- `publishedVersion`: the current latest published version
- `ownerPreviewVersion`: a new round of unpublished version visible to the owner / namespace manager; not limited to the pending review state, see the [lifecycle read model](14-skill-lifecycle.md#32-lifecycle-projection) for the selection rules. A display projection is not equal to download or operation permission.
- `resolutionMode`: `PUBLISHED` / `OWNER_PREVIEW` / `NONE`

Constraints:

- The detail page shows the corresponding information by selected version. When the "My skills" card has an `ownerPreviewVersion` that differs from the published version and is not YANKED, it shows its title, summary and status first, and a click opens that preview version. If the title/summary is missing, fall back to the skill display information, and then fall back the status to `headlineVersion.status` / skill status; the hidden filter or the archived/hidden container state overrides the version status; under the hidden filter the card does not navigate
- Default install/download uses the latest published version as the candidate; an explicit version or custom tag can point to another published version. A promotion can select any `PUBLISHED` version of the source skill, not limited to `publishedVersion`; each operation must still pass the corresponding authorization and readiness checks
- `hidden` is an independent governance overlay and is not part of the version lifecycle state machine

## 4 Login and authentication

### 4.1 OAuth2 login flow (frontend view)

```
The user clicks the "login" button
    │
    ▼
The frontend calls GET /api/v1/auth/providers
    │
    ▼
Render the available OAuth Provider buttons (phase one has only GitHub)
    │
    ▼
The user clicks "Sign in with GitHub"
    │
    ▼
window.location.href = "/oauth2/authorization/github"
    │
    ▼
(The browser redirects to GitHub → authorizes → calls back to the backend → the backend creates a Session)
    │
    ▼
The backend redirects back to the frontend page (such as / or the page the user visited before)
    │
    ▼
The frontend detects the Session Cookie and calls GET /api/v1/auth/me
    │
    ▼
Gets the user information and renders the logged-in UI
```

The frontend needs no OAuth library. Spring Security on the backend fully handles login. The frontend only:
1. Calls `/api/v1/auth/providers` to get the available Provider list
2. Redirects to the corresponding `authorizationUrl`
3. Detects the login state through `/api/v1/auth/me` after the callback

### 4.2 Reserved passive session bootstrap

For future enterprise SSO compatibility in private deployments, the frontend can call the following explicitly on the login page or during application initialization:

- `POST /api/v1/auth/session/bootstrap`

This endpoint is disabled by default in the open-source edition. After it is enabled in the private edition, the frontend can call it once when it detects that the user is not logged in, to try to exchange the external SSO Cookie for a skillhub Session. This flow must stay explicitly triggered, and must not depend on a global transparent interceptor by default.

The frontend compatible integration layer constraints are as follows:

- Disabled by default. When the runtime configuration is not enabled, the login page and global behavior are fully identical to the open-source edition
- The account-password login compatibility layer and the passive session compatibility layer are independent, and each can be enabled alone
- After enabling, an "Enterprise SSO" compatible entry appears on the login page
- After enabling the password compatibility layer, the account-password form on the login page calls the generic direct authentication endpoint instead
- The frontend should consume `/api/v1/auth/methods` first as the unified login method catalog; `/api/v1/auth/providers` is kept only for compatibility
- An optional auto attempt is possible, but it is still limited to the login page and does not probe automatically on every anonymous visit across the site
- When bootstrap fails, fall back silently to the existing local login and OAuth login, and do not interrupt the normal flow

Frontend runtime configuration items:

- `SKILLHUB_WEB_AUTH_DIRECT_ENABLED`
- `SKILLHUB_WEB_AUTH_DIRECT_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_ENABLED`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_AUTO`
- `SKILLHUB_WEB_AUTH_ENTERPRISE_OIDC_ENABLED`

Recommended strategy:

- Private edition password direct: `auth_direct_enabled=true`, `auth_direct_provider=private-sso`
- Private edition early stage: `enabled=true`, `provider=private-sso`, `auto=false`
- After stable verification: evaluate whether to switch to `auto=true`
- The organization OIDC entry is opened separately by `SKILLHUB_WEB_AUTH_ENTERPRISE_OIDC_ENABLED=true`; it shows only the organization identifier lookup and the opaque login action returned by the server, and does not replace the personal account or public OAuth entries.

### 4.3 Login state detection

```
Page load → GET /api/v1/auth/me
              │
    ┌─────────┴──────────┐
    │ 200: logged in      │ 401: not logged in
    │ store in global state│ portal page shows normally (anonymous browsing)
    │ render logged-in UI  │ Dashboard/Admin redirect to login
    └────────────────────┘
```

- TanStack Router `beforeLoad` does the route guard
- Admin routes check the role additionally
- See the frontend permission granularity section of [03-authentication-design.md](./03-authentication-design.md) for the details

## 5 API integration workflow

```
Backend Springdoc → openapi.json
    → openapi-typescript generates types
    → openapi-fetch creates the client
    → TanStack Query wraps them as hooks
```

## 6 File upload

Phase one Web side: zip upload → backend unzip and validation → return preview → user confirmation → submit review.
Supports drag-and-drop + a progress bar.

## 7 Key interactions

**Skill detail page**: SKILL.md Markdown rendering, right information panel (version/download count/rating/star/tags/space), version switch, one-click copy of the install command (shows both the skillhub CLI format `install @namespace/slug` and the ClawHub CLI format `install canonical-slug`). Anonymous users can browse and download, and the star/rating buttons prompt login.

**Search page**: live search (debounce 300ms), skill cards, sort (relevance/download count/rating/latest), namespace filter. Anonymous users can search PUBLIC skills. Note: phase one search is based only on the latest version content, and does not support search by tag/version (see section 5.1 of `04-search-architecture.md`).

**Review page**: left list + right content preview (Markdown + file tree), approve/reject + comment input.
