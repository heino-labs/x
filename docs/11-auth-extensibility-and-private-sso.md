# Authentication Extensibility and Private SSO Compatibility Design

## 1. Goal

Without affecting the current open-source OAuth and local account login capability, reserve stable extension points for future enterprise SSO access in a private repository, and keep the code differences in the provider implementation layer and a small configuration layer.

## 2. Confirmed constraints

- Private SSO can provide a stable unique UID
- Username/password validation and Cookie session validation both return the same stable UID
- The expected production deployment is `skill.xxx.com` and `sso.xxx.com`
- The private edition can validate the username and password against SSO through an internal backend interface/RPC on behalf of the user
- The first SSO login creates a skillhub account automatically
- No account merge design, and no dependency on email
- Logout propagation can keep an extension point, but it is not a near-term goal

## 3. Open-source edition compatibility strategy

### 3.1 Do not change the existing main chain

- The existing OAuth login flow stays unchanged
- The existing local username/password login stays unchanged
- The existing `/api/v1/auth/providers` protocol stays unchanged
- Do not introduce a real private SSO implementation into the open-source edition

### 3.2 New public extension protocol

The open-source edition adds an explicit passive session bootstrap endpoint:

- `POST /api/v1/auth/session/bootstrap`

Request:

```json
{
  "provider": "private-sso"
}
```

Behavior constraints:

- Disabled by default, controlled by `skillhub.auth.session-bootstrap.enabled=false`
- Returns `403` when disabled
- Returns `400` when the provider does not exist
- Returns `401` when external session validation fails
- On success, creates a skillhub Session and returns the current user information

It also adds a direct authentication compatible endpoint, disabled by default:

- `POST /api/v1/auth/direct/login`

Request:

```json
{
  "provider": "private-sso",
  "username": "alice",
  "password": "secret"
}
```

Behavior constraints:

- Disabled by default, controlled by `skillhub.auth.direct.enabled=false`
- Returns `403` when disabled
- Returns `400` when the provider does not exist
- On success, creates a skillhub Session and returns the current user information
- The open-source edition still keeps the original `/api/v1/auth/local/login`

### 3.3 Code-level extension points

```java
public interface PassiveSessionAuthenticator {
    String providerCode();
    Optional<PlatformPrincipal> authenticate(HttpServletRequest request);
}
```

```java
public interface DirectAuthProvider {
    String providerCode();
    PlatformPrincipal authenticate(DirectAuthRequest request);
}
```

The private edition only needs to add implementations, for example:

- `private-sso-cookie`: reads the shared Cookie and validates it against SSO
- If needed later, it can also add a "username/password direct authentication provider" extension point

To reduce frontend hard-coding in the private fork, an extension provider can declare a display name additionally:

- `DirectAuthProvider.displayName()` falls back to `providerCode()` by default
- `PassiveSessionAuthenticator.displayName()` falls back to `providerCode()` by default
- `GET /api/v1/auth/methods` returns this display name for the login page to render directly

## 4. What this round delivered

- Added the `PassiveSessionAuthenticator` SPI
- Added the `DirectAuthProvider` SPI
- Added the unified session creation service `PlatformSessionService`
- Added the `POST /api/v1/auth/session/bootstrap` protocol
- Added the `POST /api/v1/auth/direct/login` protocol
- Added the `skillhub.auth.direct.enabled` switch, disabled by default
- Added the `skillhub.auth.session-bootstrap.enabled` switch, disabled by default
- Frontend: added an account-password compatible integration layer based on runtime configuration
- Frontend: added a passive session compatible entry based on runtime configuration
- Frontend: added an explicit button and optional auto-attempt logic, both disabled by default
- Added controller integration tests that verify:
  - The existing system is not affected when disabled by default
  - A skillhub Session can be created when enabled and an authenticator is provided

Unified session creation constraints:

- Local login, the OAuth success callback, direct auth, session bootstrap and the mock login bypass all go through `PlatformSessionService`
- Session writes depend uniformly on the `HttpSession` attributes: `platformPrincipal` and `SPRING_SECURITY_CONTEXT`
- Therefore, when Spring Session Redis is enabled in production, there is no need to handle Session serialization or storage logic separately for each login method
- Interactive login rotates the session id by default; OAuth and similar flows already inside the Spring Security authentication chain reuse the existing `Authentication`

Frontend runtime configuration:

- `SKILLHUB_WEB_AUTH_DIRECT_ENABLED`
- `SKILLHUB_WEB_AUTH_DIRECT_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_ENABLED`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_AUTO`

Usage:

1. For password direct, enable `skillhub.auth.direct.enabled=true` on the backend
2. The private edition provides a `DirectAuthProvider` implementation
3. The frontend sets `SKILLHUB_WEB_AUTH_DIRECT_*`
4. For passive session, enable `skillhub.auth.session-bootstrap.enabled=true` on the backend
5. The private edition provides a `PassiveSessionAuthenticator` implementation
6. The frontend sets the bootstrap provider and switch
7. The login page shows the compatible entry, or tries bootstrap once automatically when the configuration allows it

## 5. Follow-up recommendations

- When the private edition implements `DirectAuthProvider` and/or `PassiveSessionAuthenticator`, extend only the provider layer and do not copy the session creation logic
- The private edition should prefer explicit bootstrap over a transparent global interceptor with automatic login
- If logout propagation is needed later, extend only through `LogoutPropagationHandler`, and do not change the existing main logout chain

## 6. Implementation playbook

For more detailed private SSO integration steps, best practices, a test matrix and execution constraints for later coding agents, see:

- [12-private-sso-integration-playbook.md](./12-private-sso-integration-playbook.md)
