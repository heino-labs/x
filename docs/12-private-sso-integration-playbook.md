# Private SSO Integration Compatibility Layer Implementation Playbook

## 1. Document purpose

This document is for two kinds of readers:

- Developers who will later integrate enterprise SSO in the private repository
- Coding agents that need to continue development based on the current open-source compatibility layer

This document is not an authentication architecture overview. It is an implementation playbook. The goal is to let a later executor start integration work directly from the current results, without full historical context. It also aims to keep the differences between the private repository and the open-source repository within the provider implementation layer and a small configuration layer.

Related documents:

- [03-authentication-design.md](./03-authentication-design.md)
- [06-api-design.md](./06-api-design.md)
- [08-frontend-architecture.md](./08-frontend-architecture.md)
- [11-auth-extensibility-and-private-sso.md](./11-auth-extensibility-and-private-sso.md)

## 2. Current context and confirmed constraints

The real goal of this round of changes is not to implement private SSO in the open-source version. The goal is to first turn the open-source frontend and backend into a stable compatible integration layer.

The confirmed business premises are:

- Private SSO returns a stable and unique UID
- The username/password verification endpoint and the Cookie-based session verification endpoint return the same UID
- HT PLUS Private Edition and private SSO are deployed under a single main domain, for example `skill.xxx.com` and `sso.xxx.com`
- The private edition can call the username/password verification capability of SSO through an internal endpoint or RPC
- The first SSO login automatically creates an HT PLUS account
- Account merging is not considered
- The system does not depend on the email field
- Linked logout is not required, but a low-priority extension point can be kept

This means the correct way to integrate private SSO later is:

- Model SSO as a new authentication source `private-sso`
- Represent the external identity with `providerCode + subject`, where `subject` is the SSO UID
- Reuse the current platform's unified Session creation logic. Do not build another login state mechanism

## 3. What the current compatibility layer already provides

### 3.1 Backend extension points

The current open-source version already provides the following backend compatibility capabilities:

- `DirectAuthProvider`
  - For the pattern where the frontend collects the username and password and the backend calls the external system to verify them
- `PassiveSessionAuthenticator`
  - For the pattern where the browser automatically sends the SSO Cookie and the backend reads the request and verifies it with SSO
- `PlatformSessionService`
  - For unified creation of the HT PLUS Web Session

Key code locations:

- [DirectAuthProvider.java](../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/direct/DirectAuthProvider.java)
- [PassiveSessionAuthenticator.java](../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/bootstrap/PassiveSessionAuthenticator.java)
- [PlatformSessionService.java](../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/session/PlatformSessionService.java)

### 3.2 Backend public endpoints

The current open-source version already provides the following compatibility endpoints:

- `POST /api/v1/auth/direct/login`
- `POST /api/v1/auth/session/bootstrap`
- `GET /api/v1/auth/methods`

The design principles of these endpoints are:

- Off by default
- No private SSO implementation by default
- Driven by provider extensions after they are enabled
- On success, always create a standard Spring Security Session
- Do not replace the existing `/api/v1/auth/local/login`
- Do not replace the existing OAuth login

### 3.3 Frontend compatibility layer

The current open-source frontend already supports enabling the compatibility entries through runtime configuration:

- `SKILLHUB_WEB_AUTH_DIRECT_ENABLED`
- `SKILLHUB_WEB_AUTH_DIRECT_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_ENABLED`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_PROVIDER`
- `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_AUTO`

The frontend design principles are:

- Do not enable any private login entry by default
- After enabling, switch through the compatibility layer. Do not break the default behavior of the existing login page
- Prefer the unified directory endpoint `/api/v1/auth/methods`
- For passive session login, prefer explicit bootstrap. Do not silently try many times on page load

## 4. Recommended integration approach for private SSO

### 4.1 Recommended overall strategy

The best practice is not to select only one method. Support both paths at the same time:

1. Main path: `DirectAuthProvider`
   - The login page shows the enterprise SSO username/password form
   - The backend calls private SSO verification through an internal endpoint or RPC
   - After successful verification, create an HT PLUS Session for the user

2. Supplementary path: `PassiveSessionAuthenticator`
   - This applies when the user has already logged in to the SSO system and the browser automatically sends the shared Cookie
   - The login page lets the user actively click "Sign in from enterprise SSO"
   - Or, under very careful conditions, try bootstrap once automatically

Reasons for this approach:

- It covers two user states: "not yet logged in to SSO" and "already logged in to SSO"
- It does not depend on the browser always holding the Cookie
- It does not stake all login success rates on details such as the Cookie domain, SameSite, and expiry policy
- It does not change the original open-source login logic

### 4.2 Discouraged practices

Do not use the following practices in the private edition:

- Automatically trying SSO login for all anonymous requests in a global servlet filter
- Hand-writing `HttpSession` and `SecurityContext` logic directly in a controller, filter, or provider
- Mapping the private SSO UID to a temporary integer ID and then using it as the main user identity
- Automatically merging accounts by email
- Letting the frontend call the internal verification endpoint of private SSO directly
- Adding a full parallel "private login session mechanism" to the private edition alongside the open-source version

## 5. Minimum-difference implementation plan for the private edition

### 5.1 What the backend should add

The private repository should add only the following implementation classes. Do not change the main path:

1. One `DirectAuthProvider` implementation
2. One `PassiveSessionAuthenticator` implementation
3. An optional `LogoutPropagationHandler` implementation (the private repository provides this interface as needed. The open-source repository does not include it)
4. A private configuration properties class or private configuration entries
5. If SSO returns an external UID instead of an existing platform user, add a private service that queries or creates a platform user by SSO UID

Suggested naming examples:

- `PrivateSsoDirectAuthProvider`
- `PrivateSsoPassiveSessionAuthenticator`
- `PrivateSsoLogoutPropagationHandler`
- `PrivateSsoProperties`
- `PrivateSsoIdentityService`

Do not modify the responsibilities of these public classes:

- `PlatformSessionService`
- `LocalAuthController`
- `AuthController`
- `SecurityConfig`

### 5.2 Suggested backend implementation steps

#### Step 1: Define the provider code

The private edition uses one stable provider code:

```text
private-sso
```

Requirements:

- `DirectAuthProvider.providerCode()` and `PassiveSessionAuthenticator.providerCode()` return the same value
- Do not define two different provider codes for "username/password login" and "Cookie login"
- If you need friendlier login page text, also override the provider's `displayName()`. This avoids a second private display name mapping in the frontend

#### Step 2: Encapsulate the SSO client

Do not scatter HTTP or RPC calls directly in the provider implementation. First extract a private client layer:

```java
public interface PrivateSsoClient {
    PrivateSsoUser verifyPassword(String username, String password);
    Optional<PrivateSsoUser> verifySession(HttpServletRequest request);
}
```

`PrivateSsoUser` should contain at least:

- `uid`
- `username`
- `displayName`

Best practices:

- Put all timeouts, retries, log masking, and error code translation in the client layer
- The provider layer only maps external results to the identity object that the platform requires
- Never log plaintext passwords

#### Step 3: Implement the user mapping service

Private SSO does not depend on email and does not merge accounts. Therefore the private edition should implement a dedicated service:

```java
public interface PrivateSsoIdentityService {
    PlatformPrincipal resolveOrCreate(PrivateSsoUser ssoUser);
}
```

Recommended logic:

1. Look up an existing binding by `providerCode=private-sso` and `subject=ssoUid`
2. If it exists, load the corresponding platform user
3. If it does not exist, automatically create a platform user
4. Create a new identity binding
5. Return `PlatformPrincipal`

Requirements:

- The automatically created user should be `ACTIVE` by default
- Do not try to merge with an existing local account or OAuth account by email

#### Step 4: Implement `DirectAuthProvider`

Pseudo code:

```java
@Component
public class PrivateSsoDirectAuthProvider implements DirectAuthProvider {

    @Override
    public String providerCode() {
        return "private-sso";
    }

    @Override
    public PlatformPrincipal authenticate(DirectAuthRequest request) {
        PrivateSsoUser ssoUser = privateSsoClient.verifyPassword(
            request.username(),
            request.password()
        );
        return privateSsoIdentityService.resolveOrCreate(ssoUser);
    }
}
```

Requirements:

- Return only the `PlatformPrincipal` after successful authentication
- Do not create a Session here
- Do not write `SecurityContext` here

#### Step 5: Implement `PassiveSessionAuthenticator`

Pseudo code:

```java
@Component
public class PrivateSsoPassiveSessionAuthenticator implements PassiveSessionAuthenticator {

    @Override
    public String providerCode() {
        return "private-sso";
    }

    @Override
    public Optional<PlatformPrincipal> authenticate(HttpServletRequest request) {
        return privateSsoClient.verifySession(request)
            .map(privateSsoIdentityService::resolveOrCreate);
    }
}
```

Requirements:

- Consume only the Cookie or other passive credentials that the current request already carries
- Do not actively redirect to SSO
- Do not create a Session here

#### Step 6: Enable configuration

Enable the following when the private edition is deployed:

```yaml
skillhub:
  auth:
    direct:
      enabled: true
    session-bootstrap:
      enabled: true
```

Recommendations:

- In the staging environment, enable only direct auth first
- Enable passive bootstrap after you confirm that the Cookie domain and SameSite behavior are reliable

## 6. Frontend best practices

### 6.1 Recommended login page strategy

For the private edition, keep the current open-source login page structure and add an enterprise SSO entry:

- Keep the OAuth buttons
- The private edition decides whether to keep local account login
- Add an enterprise SSO username/password form, or switch the existing password form to the direct auth compatibility endpoint
- Add a "Sign in from enterprise SSO" button that maps to `session/bootstrap`

Recommended priority:

1. First provide a clearly visible enterprise username/password login
2. Second provide the "Sign in from enterprise SSO" button
3. Consider automatic bootstrap only last

### 6.2 Recommendations for automatic bootstrap

Enable `SKILLHUB_WEB_AUTH_SESSION_BOOTSTRAP_AUTO=true` only when all of the following conditions are met:

- You have confirmed that the browser reliably sends the SSO Cookie under `skill.xxx.com`
- On failure, the UI does not freeze or retry repeatedly
- The page tries automatically only once
- A failed automatic attempt does not block normal password login in the frontend

If these conditions are not met, show only an explicit button and let the user trigger it.

### 6.3 Frontend prohibitions

- Do not submit the password to any backend address other than HT PLUS
- Do not parse or manipulate the internal Cookie details of private SSO in the browser
- Do not treat a bootstrap failure as a fatal page-level error

## 7. Spring Session Redis constraints

The unified Web login state of the current platform is Spring Session.

When the private edition continues integration, it must obey the following rules:

- Every successful login must go through `PlatformSessionService`
- Every Web session is persisted through `HttpSession`
- Do not manually maintain a second "private SSO session"
- Do not define another authentication cache structure in Redis to replace the Session

The current unified service does the following:

- Writes `platformPrincipal`
- Writes `SPRING_SECURITY_CONTEXT`
- Rotates the session id in interactive login flows

## 8. Security best practices

### 8.1 Username/password direct connection scenario

- The HT PLUS backend and private SSO must communicate over the intranet or trusted RPC
- A plaintext password may exist only in the transient path between browser submission and the backend call to SSO
- Never let a password appear in logs, telemetry, or exception messages
- Set timeouts and circuit breaker policies for downstream SSO calls

### 8.2 Cookie passive session scenario

- First confirm that the Cookie domain, path, SameSite, and Secure policy work for `skill.xxx.com`
- The bootstrap endpoint should keep CSRF protection
- On failure, return only an authentication failure. Do not leak too many Cookie verification details
- Do not build a site-wide silent automatic login filter unless there is an explicit product requirement

### 8.3 Identity mapping scenario

- Trust only the stable UID. Do not trust the display name as the main identity basis
- Do not merge by email
- Do not merge by username

## 9. Suggested test matrix

### 9.1 Backend unit tests

- `DirectAuthProvider` authenticates successfully
- `DirectAuthProvider` fails authentication
- `PassiveSessionAuthenticator` returns the principal successfully with a valid Cookie
- `PassiveSessionAuthenticator` returns empty or fails with an invalid Cookie
- `PrivateSsoIdentityService` creates an account automatically on first login
- `PrivateSsoIdentityService` reuses the existing binding on a later login

### 9.2 Backend integration tests

- `POST /api/v1/auth/direct/login` creates a Session after configuration is enabled
- `POST /api/v1/auth/session/bootstrap` creates a Session after configuration is enabled
- After a successful login, `/api/v1/auth/me` returns the correct user
- Direct auth and the existing `/api/v1/auth/local/login` do not affect each other
- When bootstrap is off, the endpoint still returns `403`
- When direct auth is off, the endpoint still returns `403`

### 9.3 Frontend tests

- When no runtime switch is enabled, the login page matches the default behavior of the open-source version
- After direct auth is enabled, the password form request goes to `/api/v1/auth/direct/login`
- After the bootstrap button is enabled, a click triggers a bootstrap request
- After automatic bootstrap fails, the user can still use other login entries

### 9.4 Manual acceptance

- In a browser already logged in to SSO, bootstrap creates an HT PLUS login state successfully
- In a browser not logged in to SSO, bootstrap fails but does not affect password login
- After a successful direct auth login, the login state persists after a page refresh
- In a multi-Pod environment, with Spring Session Redis, the session stays valid after switching instances

## 10. Recommended development order

If integration actually starts in the private repository later, proceed in the following order:

1. Implement `PrivateSsoClient`
2. Implement `PrivateSsoIdentityService`
3. Implement `PrivateSsoDirectAuthProvider`
4. Enable `skillhub.auth.direct.enabled=true` first
5. Connect the frontend to the direct auth entry and complete tests
6. Then implement `PrivateSsoPassiveSessionAuthenticator`
7. Confirm the Cookie scope and browser behavior
8. Enable `session-bootstrap`
9. Decide whether to enable automatic bootstrap as needed

## 11. Execution instructions for coding agents

If an AI later continues the integration on the private repository, follow these execution rules strictly:

- Read [11-auth-extensibility-and-private-sso.md](./11-auth-extensibility-and-private-sso.md) and this document first
- Do not refactor the existing public authentication main path unless you find a clear bug
- Write the concrete private SSO implementation as a provider, authenticator, client, and identity service first
- Do not copy the logic of `PlatformSessionService`
- Do not repeat Session creation code in several controllers or filters
- Every new frontend behavior must have no effect on the open-source version when runtime configuration is off
- Update the documentation together with every new endpoint and runtime configuration
- Run the backend tests after each completed stage. For frontend changes, also run `pnpm typecheck` and `pnpm build`

## 12. Definition of done

When private SSO integration is complete, it should meet the following criteria:

- The default login methods of the open-source version are still unchanged
- The private edition integrates only through extension points and does not copy a separate login architecture
- Direct auth works
- Session bootstrap works
- The first SSO login creates an account automatically
- Spring Session Redis carries the Web login state in a unified way
- `/api/v1/auth/me`, RBAC, and the existing business endpoints are unaware of the login source
- Documentation, configuration, and tests are complete
