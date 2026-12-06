# skillhub Authentication and Authorization Design

## 0. Identity Identifier Constraints

- `PlatformPrincipal.userId` must be a stable string identifier, not a `Long`.
- The primary contract of user identity in the system is the string `userId`; authentication, authorization, audit and resource owner decisions all use this string.
- The `subject` of an external identity source, an enterprise SSO UID, an employee-number string and similar values must enter the system as-is or through a deterministic mapping. Compressing them into an auto-increment integer first and then propagating that as the official user primary key across the whole chain is forbidden.
- All integer user primary key descriptions in historical drafts are discarded. The current authentication and authorization design recognizes only the string identity primary key.

## 1. Authentication Architecture

```
Request enters
  │
  ▼
┌─────────────────────────────┐
│  Layer 1: OAuth2/OIDC Login │  Spring Security OAuth2 Client
│  (GitHub/GitLab/OIDC extensible) │  Authorization Code mode
│  Layer 1b: Session Bootstrap│  explicit passive session bootstrap (disabled by default)
└─────────────┬───────────────┘
              │ OAuth2User
              ▼
┌─────────────────────────────┐
│  Layer 2: Access Policy     │  access policy decision
│  (authentication success ≠ right to use the platform) │  allowlist/email domain/open registration
└─────────────┬───────────────┘
              │ admission passed
              ▼
┌─────────────────────────────┐
│  Layer 3: Identity Mapping  │  OAuth2 user → platform user
│  (query/create identity_binding) │  auto registration + information sync
└─────────────┬───────────────┘
              │ PlatformPrincipal
              ▼
┌─────────────────────────────┐
│  Layer 4: Session / Token   │  Web: Spring Session (Redis)
│                             │  CLI: Device Flow + Bearer Token
└─────────────┬───────────────┘
              │ SecurityContext
              ▼
┌─────────────────────────────┐
│  Layer 5: Authorization     │  RBAC + resource-level decision
└─────────────────────────────┘
```

## 2. Access Policy

OAuth authentication success only means the identity is trusted. It does not mean the user has the right to use the platform. The access layer runs after authentication succeeds and before the platform user is created.

```java
// claims-based access policy, independent of the Provider
public interface AccessPolicy {
    AccessDecision evaluate(OAuthClaims claims);
}

public record OAuthClaims(
    String provider,          // github, google, wechat
    String subject,           // provider unique ID
    String email,             // nullable (WeChat and others may have no email)
    boolean emailVerified,    // whether verified
    String providerLogin,     // e.g. GitHub login
    Map<String, Object> extra
) {}

public enum AccessDecision {
    ALLOW,              // admit, continue creating/binding the platform user
    DENY,               // deny, do not create a Session, redirect to the denied page
    PENDING_APPROVAL    // wait for administrator approval, do not create a business Session
}
```

### 2.1 Policies Supported in Phase One (switched by configuration)

```yaml
skillhub:
  access-policy:
    mode: EMAIL_DOMAIN   # OPEN / PROVIDER_ALLOWLIST / EMAIL_DOMAIN / SUBJECT_WHITELIST
    allowed-providers:
      - github
    allowed-email-domains:
      - company.com
      - subsidiary.com
```

| Policy | Decision basis | Description |
|------|---------|------|
| `OPEN` | No limit | All OAuth login users are admitted automatically |
| `PROVIDER_ALLOWLIST` | `claims.provider` | Only the specified Provider can log in |
| `EMAIL_DOMAIN` | `claims.email` + `claims.emailVerified` | Only a verified email with a matching domain is allowed (empty or unverified email is DENY) |
| `SUBJECT_WHITELIST` | `claims.provider` + `claims.subject` | A `provider:subject` allowlist, pre-added by an administrator |

### 2.2 Access Failure Handling

- `DENY`: throw `OAuth2AccessDeniedException`, and `failureHandler` redirects to the `/access-denied` page. No user is created and no Session is established.
- `PENDING_APPROVAL`: create `user_account` (status=`PENDING`) but do not establish a business Session. Throw `AccountPendingException`, and `failureHandler` redirects to the `/pending-approval` page (a pure static notice page that needs no login state). After an administrator approves it in the backend, the status becomes `ACTIVE`, and the Session is established normally on the user's next OAuth login.

Security boundary: PENDING / DISABLED / MERGED users and the system account never get a business Session through interactive login. When an external identity matches these accounts, reject it before updating the user profile or loading roles.

### 2.3 Extensibility

When adding an OAuth Provider later (Google, GitLab, WeChat), the access policy is independent of the Provider and is decided uniformly in the AccessPolicy layer, so the onboarding logic does not need to be redone.

## 3. Web Authentication Flow (OAuth2 / OIDC Authorization Code)

```
Browser clicks "Login"
    │
    ▼
Frontend redirect: /oauth2/authorization/github
    │
    ▼
Spring Security redirects to the GitHub authorization page
    │
    ▼
User authorizes on GitHub
    │
    ▼
GitHub callback: /login/oauth2/code/github?code=xxx&state=xxx
    │
    ▼
Spring Security completes automatically:
  ① exchange code for access_token
  ② call the GitHub API to get user information
  ③ trigger the custom OAuth2UserService
    │
    ▼
CustomOAuth2UserService / CustomOidcUserService:
  ① extract provider + externalId from OAuth2User → build OAuthClaims
  ② AccessPolicy.evaluate(claims) → access decision
  │
  ├── DENY → throw OAuth2AccessDeniedException → failureHandler redirects /access-denied (no Session)
  ├── PENDING_APPROVAL → create PENDING user → throw AccountPendingException → failureHandler redirects /pending-approval (no Session)
  └── ALLOW ↓
  │
  ③ check whether identity_binding is already bound
  ├── bound → load the platform user, check user status (DISABLED → throw), sync the latest avatar/nickname
  └── not bound → create user_account(ACTIVE) + identity_binding
    │
    ▼
AuthenticationSuccessHandler:
  ① create Spring Session (Redis)
  ② redirect to the frontend page (configurable redirect_uri)
```

OIDC login follows the same business chain but is handled by the `oidcUserService` branch of Spring Security. `CustomOidcUserService` maps standard OIDC claims to `OAuthClaims`:

- `provider`: Spring OAuth2 client registration id, for example `okta`, `keycloak` or `oidc`
- `subject`: OIDC `sub`
- `email` / `emailVerified`: `email` and `email_verified`
- `providerLogin`: prefer `preferred_username`, then `name`, `email`, `sub`
- `picture` is synced as `avatar_url` for the existing avatar sync logic to reuse

So OIDC needs no new database table; the existing `identity_binding(provider_code, subject)` can store a stable user identifier under any OIDC issuer. Different IdPs should use different registration ids to avoid mixing the `sub` value spaces of multiple issuers.

### 3.1 Unified Session Establishment Constraints

All Web login entries must establish the login state through the unified `PlatformSessionService`, including:

- local username and password login
- the OAuth login success callback
- `POST /api/v1/auth/direct/login`
- `POST /api/v1/auth/session/bootstrap`
- the local development `MockAuthFilter`

The unified constraints are:

- write `platformPrincipal` uniformly
- write `SPRING_SECURITY_CONTEXT` uniformly
- persist through `HttpSession` uniformly, so Spring Session Redis can take over without difference
- interactive login calls `changeSessionId()` by default to reduce the session fixation risk
- an entry already authenticated by Spring Security can reuse the existing `Authentication` to avoid rebuilding the authentication result

This means that when a private edition adds an enterprise SSO provider later, it can only extend the authentication source itself and must not bypass the unified session service to operate on the Session directly.

## 3.3 Session Bootstrap Extension Point

To stay compatible with enterprise SSO passive login in future private deployments, the open-source edition reserves an explicit session bootstrap protocol:

- Interface: `POST /api/v1/auth/session/bootstrap`
- Purpose: in a same-domain scenario, the frontend explicitly triggers a process that "reads the external session and tries to exchange it for a skillhub Session"
- Default state: disabled; the open-source edition provides no `PassiveSessionAuthenticator` implementation
- Security boundary: no global automatic login filter by default, to avoid implicitly creating a session during anonymous access and increasing CSRF and audit complexity

The extension interface is:

```java
public interface PassiveSessionAuthenticator {
    String providerCode();
    Optional<PlatformPrincipal> authenticate(HttpServletRequest request);
}
```

The constraints are:

- `authenticate()` only verifies the external passive session and returns the principal needed for platform login
- whether this entry can be enabled is controlled by `skillhub.auth.session-bootstrap.enabled`, default `false`
- the endpoint returns `403` when not enabled
- returns `400` when enabled but the provider is not supported
- returns `401` when enabled but no valid external session exists in the request
- on success, establish a standard Spring Security Session and return a user structure consistent with `/api/v1/auth/me`

## 3.4 Direct Authentication Extension Point

To stay compatible with a future private deployment pattern where "the frontend collects the username and password and the backend validates them against enterprise SSO / RPC", the open-source edition adds a direct authentication abstraction that is disabled by default:

```java
public interface DirectAuthProvider {
    String providerCode();
    PlatformPrincipal authenticate(DirectAuthRequest request);
}
```

The corresponding public protocol:

- `POST /api/v1/auth/direct/login`

The constraints are:

- disabled by default in the open-source edition, controlled by `skillhub.auth.direct.enabled`
- returns `403` when disabled
- returns `400` when the provider is not supported
- when provider authentication fails, keep the provider's own authentication exception semantics
- on success, establish a standard Session and return a user structure consistent with `/api/v1/auth/me`
- the existing `/api/v1/auth/local/login` is unchanged; the compatibility layer only adds an optional entry

### 3.5 Spring Security Configuration Highlights

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .oauth2Login(oauth2 -> oauth2
                .userInfoEndpoint(info -> info
                    .userService(customOAuth2UserService))
                .successHandler(oAuth2SuccessHandler)
                .failureHandler(oAuth2FailureHandler)
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .csrf(csrf -> csrf
                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                .ignoringRequestMatchers("/api/v1/**"))
            // ...
        ;
    }
}
```

### 3.6 OAuth2 Provider Extension Design

Phase one implements only GitHub, but the architecture supports later extension:

```yaml
# application.yml
spring:
  security:
    oauth2:
      client:
        registration:
          github:
            client-id: ${OAUTH2_GITHUB_CLIENT_ID}
            client-secret: ${OAUTH2_GITHUB_CLIENT_SECRET}
            scope: read:user,user:email
          gitlab:
            client-id: ${OAUTH2_GITLAB_CLIENT_ID}
            client-secret: ${OAUTH2_GITLAB_CLIENT_SECRET}
            authorization-grant-type: authorization_code
          feishu:
            provider: feishu
            client-id: ${OAUTH2_FEISHU_CLIENT_ID}
            client-secret: ${OAUTH2_FEISHU_CLIENT_SECRET}
            # Feishu scope is configured on the open platform application, not passed here
            client-authentication-method: client_secret_post
            authorization-grant-type: authorization_code
          dingtalk:
            client-id: ${OAUTH2_DINGTALK_CLIENT_ID}
            client-secret: ${OAUTH2_DINGTALK_CLIENT_SECRET}
            # deliberately do not declare scope: the DingTalk authorization endpoint wants scope=openid, but declaring it here would make
            # Spring treat this registration as an OIDC client and add a nonce, which DingTalk does not accept.
            # scope=openid and prompt=consent are added by DingTalkAuthorizationRequestCustomizer
            # at the request stage.
            # DingTalk is a confidential client; the custom token client just puts the secret in the JSON body.
            # do not use none, to avoid Spring automatically adding a PKCE challenge this implementation cannot answer.
            client-authentication-method: client_secret_post
            authorization-grant-type: authorization_code
        provider:
          feishu:
            # Full endpoints are configurable for Lark, private deployments, and gateways.
            authorization-uri: ${OAUTH2_FEISHU_AUTHORIZATION_URI:${OAUTH2_FEISHU_AUTHORIZE_URI:https://accounts.feishu.cn}/open-apis/authen/v1/authorize}
            # OAUTH2_FEISHU_PROTOCOL_VERSION supports v2 and v3; default is v3.
            token-uri: ${OAUTH2_FEISHU_TOKEN_URI:https://accounts.feishu.cn/oauth/v3/token}
            user-info-uri: ${OAUTH2_FEISHU_USER_INFO_URI:${OAUTH2_FEISHU_BASE_URI:https://open.feishu.cn}/open-apis/authen/v1/user_info}
```

Spring Security OAuth2 Client natively supports multiple Providers side by side. Adding a Provider only needs:

1. add the registration and provider configuration to `application.yml`
2. implement an `OAuthClaimsExtractor` that maps the attributes of that Provider to the unified `OAuthClaims`
3. no code change on the login page: `/api/v1/auth/methods` returns only registrations with a real client id configured, and the icon is resolved by provider name as `/{provider}-logo.svg`

Step 2 registers one Bean per Provider, instead of branching on `registrationId` inside a class. Account matching, account creation, profile authority and account guards are shared after `OAuthClaims`, and the Provider does not make these decisions itself.

If the Provider protocol deviates from the standard, implement the corresponding strategy interface for the deviating step. Each interface declares which `registrationId` it handles, the framework dispatches it, and no branch is needed in a shared class:

| Deviating step | Strategy interface | Existing implementation |
|---|---|---|
| Authorization request parameters | `ProviderAuthorizationRequestCustomizer` | DingTalk adds `scope=openid` and `prompt=consent` |
| token exchange | `ProviderTokenResponseClient` | DingTalk uses a JSON body instead of a form |
| userinfo loading | `ProviderOAuth2UserService` | Feishu unwraps the envelope; DingTalk uses a custom token header |

Take userinfo as an example: Feishu uses a `{code, msg, data}` envelope and returns errors with HTTP 200, while DingTalk puts the token in `x-acs-dingtalk-access-token` instead of `Authorization: Bearer`. Both take over only the loading step and leave the rest of the flow unchanged. This override runs inside the `RemoteIdentityIoExecutor` boundary, so the Provider's HTTP call does not hold a database transaction.

A Provider implementation **must not** make account decisions itself: no account creation, no binding, no session creation. These are all left to the unified identity core; otherwise every Provider would grow its own account logic, which is exactly the problem unified identity authentication aims to eliminate.

The Provider side must also follow these rules: subject must be stable (do not use a field that may change between two logins as a fallback, or the same person is split into two platform accounts), set `emailVerified=true` only when the Provider has really proven email ownership, remote calls need a timeout and a response size limit, and the claims extraction process must not log subject/email/token.

The main subject of the DingTalk public Provider is fixed to `unionId`. `openId` is application-scoped and `userId` is organization-scoped, and neither can be an automatic fallback at login; otherwise one missing field or a change of connection could make the same user generate a new platform account. The current version performs no alias migration. To stay compatible later with historical `openId` / `userId` bindings, to switch subject, or to reuse the protocol code for an enterprise DingTalk connection, an explicit migration is required: first generate candidate aliases and a conflict report offline, then write the alias/binding records after administrator confirmation. Do not silently change keys at runtime, and do not merge accounts based only on email or nickname.

#### Feishu token Protocol Version

The Feishu token client supports explicitly selecting `v2` or `v3`, with a default of `v3`:

```bash
OAUTH2_FEISHU_PROTOCOL_VERSION=v3
OAUTH2_FEISHU_AUTHORIZATION_URI=https://accounts.feishu.cn/open-apis/authen/v1/authorize
OAUTH2_FEISHU_TOKEN_URI=https://accounts.feishu.cn/oauth/v3/token
OAUTH2_FEISHU_USER_INFO_URI=https://open.feishu.cn/open-apis/authen/v1/user_info
OAUTH2_FEISHU_REDIRECT_URI=

# a historical v2 application can switch explicitly:
# OAUTH2_FEISHU_PROTOCOL_VERSION=v2
# OAUTH2_FEISHU_TOKEN_URI=https://open.feishu.cn/open-apis/authen/v2/oauth/token
```

Both versions use a JSON authorization-code exchange, and the current implementation selects the corresponding standard token endpoint by protocol version; to use a proxy, a regional endpoint or a private endpoint, override it with `OAUTH2_FEISHU_TOKEN_URI`. The authorization and userinfo endpoints are also configured through `OAUTH2_FEISHU_AUTHORIZATION_URI` and `OAUTH2_FEISHU_USER_INFO_URI` respectively. When the protocol version is invalid, release configuration validation fails and the application also refuses to start. It does not automatically use v2 after v3 fails, because an authorization code can be used only once and an automatic retry could cause duplicate requests and hide a configuration error. The old `OAUTH2_FEISHU_AUTHORIZE_URI` and `OAUTH2_FEISHU_BASE_URI` remain as base-URI compatibility fallbacks, but new deployments should use the full endpoint variables.

## 4. Core Interface Design

```java
// custom OAuth2 user service, handling access + user mapping
@Service
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    @Override
    public OAuth2User loadUser(OAuth2UserRequest request) {
        OAuth2User oAuth2User = super.loadUser(request);
        String registrationId = request.getClientRegistration().getRegistrationId();

        // extract normalized claims (accessToken is passed for calling the Provider API, e.g. GitHub /user/emails)
        OAuthClaims claims = OAuthClaimsExtractor.extract(registrationId, oAuth2User, request.getAccessToken());

        // access policy decision (based on claims, independent of the Provider)
        AccessDecision decision = accessPolicy.evaluate(claims);
        if (decision == AccessDecision.DENY) {
            throw new OAuth2AccessDeniedException("Access denied by policy");
        }
        if (decision == AccessDecision.PENDING_APPROVAL) {
            // create a PENDING user but return no valid principal and establish no business Session
            identityBindingService.createPendingUser(registrationId, claims);
            throw new AccountPendingException("Account pending approval");
        }

        // bind or create the platform user (only ALLOW reaches here)
        UserAccount account = identityBindingService.bindOrCreate(registrationId, claims);
        if (account.getStatus() == UserStatus.DISABLED) {
            throw new AccountDisabledException("Account is disabled");
        }

        return new PlatformOAuth2User(account, oAuth2User.getAuthorities());
    }
}

// extract normalized claims per Provider (each Provider has its own trusted field contract)
public class OAuthClaimsExtractor {
    public static OAuthClaims extract(String registrationId, OAuth2User user,
                                      OAuth2AccessToken accessToken) {
        return switch (registrationId) {
            case "github" -> extractGitHub(user, accessToken);
            // extend other Providers later
            default -> throw new OAuth2AuthenticationException("Unsupported provider: " + registrationId);
        };
    }

    // GitHub: the public email may be empty; call the /user/emails API to get the verified email
    private static OAuthClaims extractGitHub(OAuth2User user, OAuth2AccessToken accessToken) {
        String verifiedEmail = GitHubEmailFetcher.fetchVerifiedEmail(accessToken);
        return new OAuthClaims(
            "github",
            String.valueOf(user.getAttribute("id")),
            verifiedEmail,                    // verified email from /user/emails, may be null
            verifiedEmail != null,            // true only when verified is confirmed
            user.getAttribute("login"),
            Map.of("avatar_url", user.getAttribute("avatar_url"))
        );
    }

    // GitHubEmailFetcher: calls the GitHub /user/emails API,
    // returns the primary + verified email, or null if none
}
```

### 4.1 Multi-Provider Account Merge Strategy

When the same employee logs in through different OAuth Providers, multiple `user_account` records may be created.

By default, accounts are not merged automatically by email. The current self-service merge requires both accounts to confirm identity separately: the initiating account creates a request valid for 30 minutes; the account to be merged views the merge target in its own authenticated session and approves; finally the initiating account confirms the migration within 30 minutes of approval; either account can revoke the request before completion. The request ID is used only to locate the request and is not an ownership credential for the second account. When the merge is confirmed, the two account rows are locked in ID order and their states are rechecked, to prevent multiple approved requests from completing concurrently. API Tokens already issued to the account to be merged are revoked on merge and are not transferred to the primary account; otherwise an old Token would inherit the primary account's permissions. The primary account's existing Tokens are unchanged, and callers that need automated access should issue a new Token. The account merge page is still not open, `/settings/accounts` stays redirected, and the flow above is enforced by the API.

- Phase one is GitHub-only: no automatic merge is needed, and each Provider login creates a user independently
- Multi-Provider scenarios use an explicit bind/merge flow; verifying an email alone cannot prove control of both accounts
- An administrator can manually merge two user_account records in the backend (merge identity_binding, migrate skill ownership, and union the roles)

Merge operation rules:
- the merge operation is written to the audit log
- after the merge, the original user_account is marked `MERGED` and the record is kept, not physically deleted
- no automatic merge by email is provided; even if the Provider declares the email verified, it cannot replace separate proof of control over the two accounts. Future binding/merge must use an explicit, auditable re-authentication flow.

## 5. CLI Authentication (OAuth Device Flow + Platform Credentials)

The CLI main authentication baseline is OAuth Device Flow. The user starts authorization in the CLI, completes login and confirmation in the browser, and the CLI polls, then gets the platform-issued credential and accesses the CLI API.

- Start: the CLI requests a device code and shows `user_code` and the verification address
- Authorize: the user completes GitHub OAuth login in the browser and confirms the binding
- Poll: the CLI polls the authorization result with `device_code`
- Complete: the server issues a CLI-usable credential, and the CLI calls later endpoints with `Authorization: Bearer <token>`

API Token is still kept, but its role changes from "the only CLI authentication method" to "a general platform credential capability":

- Purpose: automation scripts, compatibility-layer calls, manual Token management, later system integration
- Storage: store only the SHA-256 hash; show the plaintext once
- Validation: extract from `Authorization: Bearer <token>` → compare the hash → load the associated user → check user status
- Fail-closed behavior and identity priority: the shared authentication filter recognizes only the Bearer scheme. A valid Bearer overrides the loaded Web Session identity; when the Bearer is empty, malformed, unknown, expired, revoked, the user is missing or the user is disabled, return 401 immediately, even if a valid Session exists, and do not fall back. When the `Authorization` header is missing or Basic/another non-Bearer scheme is used, keep the valid Session; if there is no Session, public read endpoints run as anonymous and `whoami` returns 401
- Skill capabilities: `skill:read`, `skill:submit`, `skill:publish-private`, `skill:manage`, `skill:delete`;
  credential management additionally needs `token:manage`, which grants no skill capability.
- Creating a personal Token on the web needs only a name and an expiration time; permissions are no longer selected. When scopes are omitted, it issues
  `skill:read`, `skill:publish`, `skill:delete`, `namespace:manage` by default, including member read capability.
  The default permissions serve skill and team management, and operations are still constrained by the account identity, space role and resource state;
  `token:manage` is not granted by default, and API callers can still explicitly request smaller scopes.
- CLI Device Flow and browser redirect login issue only `skill:read + skill:submit`.
- Rejection reason: keep the numeric `code`, the localized `msg` and `requestId`; Token errors also return a stable
  `errorCode` and a string array `errorArgs`. Do not parse the translated text to decide capability.

### 5.1 Token Capability Limits and Compatibility

Effective Token permission = account / space permission ∩ effective Token capability ∩ resource state and governance rules.
A capability is not bound to a namespace and cannot replace membership; OWNER and SUPER_ADMIN also cannot expand Token capability.
Read routes keep the original compatibility policy, and not all historical read endpoints add a `skill:read` gate.

| Capability | Purpose |
|---|---|
| `skill:read` | read/download, my spaces and roles, subscription; does not grant resource access |
| `skill:submit` | upload a candidate, precheck, submit review, rerelease |
| `skill:publish-private` | explicitly confirm PRIVATE candidate publication |
| `skill:manage` | visibility scope, archive, yank, withdraw review, tags, scan retry and other skill management |
| `skill:delete` | delete a skill / version; different from the capability for tag deletion and unsubscription |

read + submit can complete a PRIVATE upload, submit it for review and query the version status, but cannot confirm private publication, manage or delete.
An upload that changes the visibility of an existing skill also needs manage and is rejected before the version is written; a PRIVATE rerelease stays `UPLOADED`.
A Token upload of PRIVATE no longer triggers SUPER_ADMIN direct publish and must be explicitly confirmed; a session keeps the original direct-publish behavior.

Keep the existing skill authorization of legacy Tokens; the migration only removes the unauthenticated
`namespace:read` / `namespace:manage` placeholder values that the old issuer could write, and does not automatically add permission to old Tokens.
`skill:publish` expands as a compatibility alias to submit, publish-private, manage
and the internal `suite:legacy-write`, and does not include delete or token:manage. `legacyCompat=true` marks this source.
Suite / Bundle routes that originally required publish keep the old authorization, and Suite deletion still needs delete; this phase does not split Suite capabilities further.
An internal Suite marker cannot be requested directly as a new Token scope and can only be expanded from the old publish alias.

Create, same-name rotation and renewal all validate the expanded capability subset and must not exceed the expiration time
of the calling Token (a Token with a finite lifetime cannot issue an indefinite credential). An unknown scope returns 400 `error.apiToken.scope.unknown`,
and an escalation returns 403 `error.apiToken.scope.escalation`, without revoking the old Token of the same name.
A session can request a valid capability combination; device code does not accept a custom scope.

Omitting `scopes` uses the default permissions above, with response `deprecatedDefault=false`; an explicit empty array grants no capability.
Historical Tokens keep their original authorization, and the default policy affects only newly issued or explicitly rotated Tokens.

`GET /api/cli/v1/auth/whoami` returns sorted `capabilities`, `legacyCompat` and `expiresAt`;
the capabilities of a session are null, and token:manage is not needed. `GET /api/{v1,web}/me/namespaces` and `/page`
return the existing spaces and `currentUserRole`, including spaces with no skills; the Token needs read.

CLI re-login no longer gets delete. For a remote delete, use a personal Token created with the web defaults,
then run `htplus login --token <token>`; a broader Token is not issued automatically. Existing old credentials keep their original capabilities.

A Bundle persists the initiation method and a capability snapshot when the operation is created; resume and retry only keep the original authorization and do not inherit the permission of the worker / retrier.
A historical empty snapshot has no reliable authorization evidence that can be linked to an operation ID; on a PRIVATE confirmation, stay `BLOCKED_RETRYABLE`
and state that the source is unknown. Create a new operation with explicit authorization; do not add permission through a retry.

## 6. RBAC Authorization Decision

```
permission decision = platform role permission (role → permission query) ∪ namespace role (namespace_member.role)
```

Phase one ships full RBAC, with platform roles split by least privilege:

| Platform role | Responsibility |
|---------|------|
| `SUPER_ADMIN` | all permissions, short-circuits the decision |
| `SKILL_ADMIN` | global space review, promotion review, hide/restore skill, withdraw a published version |
| `USER_ADMIN` | access approval, ban/unban, role assignment (cannot assign SUPER_ADMIN) |
| `AUDITOR` | read-only audit log |

- namespace permission is still decided by `namespace_member.role` (OWNER / ADMIN / MEMBER)
- one user can hold multiple platform roles
- a normal user has no platform role and gets operation permission only from namespace membership

Decision logic:
1. get the current user from the SecurityContext
2. check user status (`DISABLED` → reject all operations)
3. query the user's platform roles (`user_role_binding` → `role` → `role_permission`)
4. `SUPER_ADMIN` can short-circuit the account role check but cannot skip the Token capability limit
5. if a namespace resource is involved, query the user's role in that namespace (`namespace_member.role`)
6. check namespace status (`FROZEN` → reject write operations)
7. merge platform permission + namespace role and decide whether it is satisfied

| Operation | Required permission | Decision logic |
|------|---------|---------|
| Publish skill package | account publish permission; a Token also needs `skill:submit` | a normal user must be a member of the target space; a SUPER_ADMIN Token does not publish directly |
| Submit an existing version for review | `review:submit` | the owner, or namespace `ADMIN` / `OWNER`, or `SKILL_ADMIN` / `SUPER_ADMIN` |
| Manage skill (archive/version management) | `skill:manage` | namespace ADMIN or above, or the owner |
| Promote to global | `skill:promote` | namespace ADMIN or above, or the owner |
| Review skill publish | `review:approve` | namespace `ADMIN` / `OWNER`, or `SKILL_ADMIN` / `SUPER_ADMIN`; the submitter can review their own review task only as `SUPER_ADMIN` |
| Review promotion request | `promotion:approve` | holds SKILL_ADMIN / SUPER_ADMIN |
| Hide/restore skill | `skill:manage` | `SUPER_ADMIN` only |
| Withdraw a published version (YANK) | `skill:manage` | `SKILL_ADMIN` / `SUPER_ADMIN` |
| Manage user roles | `user:manage` | holds USER_ADMIN / SUPER_ADMIN |
| Approve user access | `user:approve` | holds USER_ADMIN / SUPER_ADMIN |
| View audit log | `audit:read` | holds AUDITOR / SUPER_ADMIN |

Permission axis notes:
- the namespace role is the main permission axis; namespace ADMIN has full management rights over all skills in the space, without an owner restriction
- `owner_id` means "primary maintainer"; an owner who is a MEMBER can manage only the skills they created
- enterprise staff turnover is frequent, and namespace ADMIN can still fully manage all skills after the owner leaves

### 6.1 Scope of Review and Promotion API Paths

| API path | Scope | Permission requirement |
|----------|---------|---------|
| `POST /api/v1/reviews/{id}/approve` | skill publish review | namespace `ADMIN` / `OWNER`, or `SKILL_ADMIN` / `SUPER_ADMIN` |
| `POST /api/v1/promotions/{id}/approve` | promote to global review | `SKILL_ADMIN` / `SUPER_ADMIN` |
| `GET /api/v1/admin/audit-logs` | audit log query | AUDITOR / SUPER_ADMIN |
| `PUT /api/v1/admin/users/{id}/roles` | user role management | USER_ADMIN / SUPER_ADMIN |
| `POST /api/v1/admin/users/{id}/approve` | user access approval | USER_ADMIN / SUPER_ADMIN |

In the current implementation, review and promotion both go through the unified portal API; whether an operation is allowed is decided jointly by the service layer from the namespace role and platform role, not expressed by forked routes.

## 7. Session Design

- Storage: Spring Session + Redis (required, a hard need in a multi-Pod environment)
- Serialization: JSON
- Expiration: 8 hours by default, cleaned automatically by the Redis TTL

### 7.1 Session Content

The Session stores the following fields:
- `userId`: platform user ID
- `displayName`: display name
- `oauthProvider`: the OAuth Provider used for login
- `currentNamespaceId`: the currently selected namespace (optional)
- `platformRoles`: platform role list (e.g. `["SKILL_ADMIN", "AUDITOR"]`), written at login from a `user_role_binding` → `role` query
- `roleVersion`: role version number, used for cache consistency

### 7.2 Role Cache Consistency Mechanism

A platform role change must take effect immediately (e.g. revoking a review permission) and cannot wait for the Session to expire:

1. read `roleVersion` from the Session on each request
2. compare it with `user:{userId}:roleVersion` in Redis
3. versions match → use `platformRoles` from the Session directly
4. versions differ → reload the roles from the database and update the Session

When an administrator changes a user's role, increment that user's `roleVersion` in Redis.

## 8. CSRF Protection

The Cookie-to-Header pattern is used:
- the backend sets the `XSRF-TOKEN` Cookie (`HttpOnly=false`)
- the frontend reads the Token from the Cookie and puts it in the request Header `X-XSRF-TOKEN`
- the backend checks that the Header and Cookie match
- the CLI API (`/api/v1/**`) and the compatibility layer (`/api/v1/**`) are exempt from CSRF (they use a Bearer Token, no Cookie)

## 9. Frontend Permission Control

### 9.1 `/api/v1/auth/me` Response Structure

```json
{
  "code": 0,
  "msg": "Fetched successfully",
  "data": {
    "userId": "usr_42",
    "displayName": "zhangsan",
    "email": "zhangsan@company.com",
    "avatarUrl": "https://...",
    "oauthProvider": "local",
    "canChangePassword": true,
    "platformRoles": ["SKILL_ADMIN", "AUDITOR"]
  },
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

Frontend platform-level permission decisions are based on `platformRoles`; whether to show the change-password entry and form is based on `canChangePassword` returned by the backend. The backend queries permission codes through the `role_permission` table.

Unified constraints:
- JSON responses such as `/api/v1/auth/me` and `/api/v1/auth/providers` must use the unified `code/msg/data/timestamp/requestId` outer structure.
- `/api/v1/auth/session/bootstrap` must also follow the same unified response structure.
- `msg` must use the standard Spring Boot `MessageSource` i18n mechanism.
- the locale must be obtained automatically from the request context and not passed explicitly in the controller.
- authentication failure returns `401`, but the JSON outer structure stays consistent, for example `{"code":401,"msg":"Login required first","data":null,...}`.

### 9.2 usePermission() Hook

```typescript
function usePermission() {
  const { data: me } = useQuery({ queryKey: ['auth', 'me'], queryFn: fetchMe })

  const hasRole = (role: string) => me?.platformRoles.includes(role) ?? false
  const isSuperAdmin = () => hasRole('SUPER_ADMIN')
  const isSkillAdmin = () => hasRole('SKILL_ADMIN') || isSuperAdmin()
  const isUserAdmin = () => hasRole('USER_ADMIN') || isSuperAdmin()
  const isAuditor = () => hasRole('AUDITOR') || isSuperAdmin()

  return {
    isLoggedIn: !!me,
    isSuperAdmin,
    isSkillAdmin,
    isUserAdmin,
    isAuditor,

    // namespace role decision
    getNamespaceRole: (slug: string) =>
      me?.namespaces.find(n => n.slug === slug)?.role,
    isNamespaceAdmin: (slug: string) =>
      ['OWNER', 'ADMIN'].includes(me?.namespaces.find(n => n.slug === slug)?.role ?? ''),
    isNamespaceMember: (slug: string) =>
      ['OWNER', 'ADMIN', 'MEMBER'].includes(me?.namespaces.find(n => n.slug === slug)?.role ?? ''),
  }
}
```

### 9.3 Route-Level Guards

Decided in TanStack Router `beforeLoad`:

| Route | Condition |
|------|------|
| `/dashboard/*` | logged in |
| `/dashboard/namespaces/{slug}/reviews` | logged in + ADMIN or above in that namespace |
| `/admin/*` | logged in + holds any platform role (SUPER_ADMIN / SKILL_ADMIN / USER_ADMIN / AUDITOR) |

When the condition is not met: not logged in → redirect to login; logged in without permission → show the 403 page.

### 9.4 Operation-Level Control

| Scenario | Decision logic | UI behavior |
|------|---------|---------|
| Skill detail "Submit publish" button | `isNamespaceMember(namespace)` | hidden for non-members |
| Review list "Approve/Reject" button | team space: `isNamespaceAdmin(namespace)`; global space: `isSkillAdmin()` | hidden without permission |
| User management page | `isUserAdmin()` | hidden without permission |
| User management page "Set as SUPER_ADMIN" | `isSuperAdmin()` | visible only to super admins |
| Audit log page | `isAuditor()` | hidden without permission |
| Skill detail "Archive" button | `isNamespaceAdmin(namespace)` or the current user is the owner | hidden otherwise |
| Namespace "Add member" button | `isNamespaceAdmin(namespace)` | hidden for non-administrators |
| Star/rating button | `isLoggedIn` | clicking when not logged in prompts login |

### 9.5 Login Interaction

```
Frontend login button
    │
    ▼
window.location.href = '/oauth2/authorization/github'
    │
    ▼
(backend OAuth2 flow, invisible to the user)
    │
    ▼
after the callback, redirect to the frontend (e.g. /?login=success)
    │
    ▼
the frontend detects the URL parameter → calls /api/v1/auth/me → updates the login state
```

The frontend needs no extra OAuth library, and the login flow is fully handled by backend Spring Security. The frontend only needs to:
- call `/api/v1/auth/providers` to get the available Provider list and render the login buttons dynamically
- handle the redirect after login
- detect the login state through `/api/v1/auth/me`

### 9.6 Security Boundary Principles

- frontend permission control is a UX optimization, not a security boundary
- every backend write endpoint checks permission independently and does not trust the frontend decision
- hiding a button on the frontend ≠ security; a user can call the API directly, and the backend must block it

## 10. Permission Matrix (Complete)

The following matrix lists the permission decision source of each API endpoint as the single reference for the backend implementation.

### 10.1 Public API (anonymous access)

| Endpoint | Anonymous | Logged in | Decision logic |
|------|------|--------|---------|
| `GET /api/v1/skills` (search) | `PUBLIC` only, and searches only `ACTIVE`, non-hidden, indexed skills | `PUBLIC + NAMESPACE_ONLY (member spaces) + PRIVATE (owner/admin)` | `SearchVisibilityScope` + search index state |
| `GET /api/v1/skills/{ns}/{slug}` | only a published and visible `PUBLIC` skill | same as the left, plus the owner can read an unpublished skill and namespace `ADMIN` / `OWNER` can read a hidden skill | `visibility + latest_version_id + hidden + namespace membership` |
| `GET /api/v1/skills/{ns}/{slug}/versions` | `PUBLISHED` versions only | the owner / namespace `ADMIN` / `OWNER` can see all five states | same as above + version status filter |
| `GET /api/v1/skills/{ns}/{slug}/download` | anonymous download is supported only for a skill that is `PUBLIC`, `ACTIVE`, non-hidden, with the namespace not archived and the target version installable | after login, decided by visibility; the target download version must be installable | visibility + namespace status + `SkillInstallability` |
| `GET /api/v1/skills/{ns}/{slug}/resolve` | anonymous access only for a skill that is `PUBLIC`, `ACTIVE`, non-hidden, with the namespace not archived and the target version installable | same as above | visibility + namespace status + `SkillInstallability` |
| `GET /api/v1/namespaces` | all | all | no limit |

### 10.2 Authenticated API

| Endpoint | Required permission | Decision source |
|------|---------|---------|
| `POST /api/v1/skills/{ns}/{slug}/star` | logged in | Session/Token |
| `POST /api/v1/skills/{ns}/{slug}/rating` | logged in | Session/Token |
| `POST /api/v1/reviews` | the owner, or namespace `ADMIN` / `OWNER`, or `SKILL_ADMIN` / `SUPER_ADMIN` | `skill.owner_id` / `namespace_member.role` / platform roles |
| `POST .../versions/{ver}/withdraw-review` | the submitter | `review_task.submitted_by` |
| `PUT /api/v1/skills/{ns}/{slug}/tags/{tag}` | namespace ADMIN or above or the owner | `namespace_member.role` or `skill.owner_id` |
| `POST /api/v1/skills/{ns}/{slug}/archive` | namespace ADMIN or above or the owner | `namespace_member.role` or `skill.owner_id` |
| `POST .../versions/{ver}/rerelease` | namespace ADMIN or above or the owner; the source version must be `PUBLISHED` | `namespace_member.role` or `skill.owner_id` + `skill_version.status` |
| `DELETE .../versions/{ver}` | namespace ADMIN or above or the owner (only `DRAFT` / `REJECTED`) | `namespace_member.role` or `skill.owner_id` + `skill_version.status` |
| `POST .../versions/{ver}/yank` | namespace ADMIN or above or the owner; the version must be `PUBLISHED`; a Token needs `skill:manage` | role / owner + version state |

### 10.3 CLI API

| Endpoint | Credential rule | Authorization and error semantics |
|------|---------|---------------|
| `GET /api/cli/v1/auth/whoami` | a valid Web Session or a valid Bearer Token | no valid identity returns 401; a bad Bearer returns 401 even if a Session exists |
| `GET /api/cli/v1/skills/search` | Session usable; anonymous when there is no Session; a supplied Bearer must be valid | anonymous returns only publicly installable skills; a valid Bearer overrides the Session; a bad Bearer returns 401 and must not degrade |
| `GET /api/cli/v1/skills/{namespace}/{slug}/resolve` | Session usable; anonymous read of public resources when there is no Session; a supplied Bearer must be valid | a valid Bearer overrides the Session; a bad Bearer returns 401; a valid identity without resource permission returns 403 |
| `GET /api/cli/v1/skills/{namespace}/{slug}/download` | Session usable; anonymous download of public resources when there is no Session; a supplied Bearer must be valid | a valid Bearer overrides the Session; a bad Bearer returns 401; a valid identity without resource permission returns 403 |
| `GET /api/cli/v1/skills/{namespace}/{slug}/versions/{version}/download` | Session usable; anonymous download of public resources when there is no Session; a supplied Bearer must be valid | a valid Bearer overrides the Session; a bad Bearer returns 401; a valid identity without resource permission returns 403 |

Spring Security loads the Web Session identity first, and the shared API token filter then handles only the Bearer scheme. A valid Bearer overrides the Session, to make the request use the token's user, roles and scope; when the Bearer is empty, malformed, unknown, expired, revoked, the user is missing or the user is disabled, the filter clears the current identity and returns 401 immediately, and must not fall back to the Session or an anonymous identity. When the `Authorization` header is entirely missing or Basic/another non-Bearer scheme is used, the filter does not change the existing Session; if there is no Session either, public read endpoints run as anonymous, and `whoami` returns 401. When the identity is verified but the token scope or resource visibility is insufficient, it returns 403; the server does not distinguish for the client whether the token does not exist, expired or was revoked. The `whoami.email` field is always present, but its value is `null` when no usable email exists.

### 10.4 Admin API

| Endpoint | Required platform role | Decision source |
|------|------------|---------|
| `POST /api/v1/admin/skills/{id}/hide` | SUPER_ADMIN | `user_role_binding` → `role_permission` |
| `POST /api/v1/admin/skills/{id}/unhide` | SUPER_ADMIN | same as above |
| `POST /api/v1/admin/skills/versions/{versionId}/yank` | SKILL_ADMIN / SUPER_ADMIN | same as above |
| `PUT /api/v1/admin/users/{id}/roles` | USER_ADMIN / SUPER_ADMIN | same as above, and USER_ADMIN cannot assign SUPER_ADMIN |
| `POST /api/v1/admin/users/{id}/approve` | USER_ADMIN / SUPER_ADMIN | same as above |
| `POST /api/v1/admin/users/{id}/ban` | USER_ADMIN / SUPER_ADMIN | same as above |
| `GET /api/v1/admin/audit-logs` | AUDITOR / SUPER_ADMIN | same as above |

### 10.5 Namespace API

| Endpoint | Required namespace role | Decision source |
|------|-------------------|---------|
| `POST /api/v1/namespaces/{slug}/members` | ADMIN or above in that space | `namespace_member.role` |
| `DELETE /api/v1/namespaces/{slug}/members/{userId}` | ADMIN or above in that space | `namespace_member.role` |
| `POST /api/v1/promotions` | ADMIN or above in that space or the owner | `namespace_member.role` or `skill.owner_id` |

### 10.6 Compatibility API (Bearer Token authentication)

| Endpoint | Required credential | Extra decision |
|------|---------|---------|
| `GET /api/v1/whoami` | any valid Bearer Token | none |
| `GET /api/v1/search` | optional (anonymous limited to PUBLIC) | `SearchVisibilityScope` |
| `GET /api/v1/resolve` | optional (anonymous limited to `PUBLIC`, `ACTIVE`, non-hidden, namespace not archived and target version installable) | visibility + namespace status + `SkillInstallability` |
| `GET /api/v1/download/{slug}/{version}` | optional (anonymous limited to `PUBLIC`, `ACTIVE`, non-hidden, namespace not archived and target version installable) | visibility + namespace status + `SkillInstallability` |
| `POST /api/v1/publish` | Bearer Token + `skill:submit` | still checks space permission; changing existing visibility also needs manage; no direct publish because of a Token administrator |
