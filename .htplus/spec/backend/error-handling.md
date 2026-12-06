# Error Handling

This applies to domain failure, HTTP mapping and user-facing error messages.

- For a domain failure, use `LocalizedDomainException` and the existing bad-request/not-found/forbidden subclasses. Carry a message key and safe parameters. Do not return an HTTP DTO from the domain layer.
- The authentication chain, the Controller advice and the compatibility layer each follow the existing protocol. Do not assume all errors pass through the same advice.
- Reuse ApiResponseFactory and the existing message resources. A user-facing business message can be localized. Do not put internal exception details directly into the response.
- Do not match exception text to add a business category. If you find an existing special compatibility handling, keep its scope. Do not extend it into a general rule.
- For an error response, verify the HTTP status, the response structure, the message and the data state after the failure. An assertion that "an exception was thrown" does not prove transaction rollback.
- Do not swallow an infrastructure failure and return business success. Retry depends on the error category and the safety of repeated execution.

The current unified handler maps an optimistic-lock conflict to 409 and an object-storage access failure to 503. It hides internal error details.
These are implementation anchors. They do not mean all failures should convert to the same status code.

Sources: [exception implementation](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/exception/GlobalExceptionHandler.java),
[response and redaction assertions](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/exception/GlobalExceptionHandlerTest.java),
[domain exception](../../../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/shared/exception/LocalizedDomainException.java).

## Scenario: add a failure category or change the unified exception handling

First locate the boundary of the failure: domain, MVC parameter binding, authentication filter or object storage. Then select the existing exception and handler.
For example, an object-storage read failure must check `handleStorageAccess`. Do not catch it in the download service and return an empty ZIP as success.

| Input/scenario | Current observable contract | Regression anchor (GlobalExceptionHandlerTest) |
|---|---|---|
| `ObjectOptimisticLockingFailureException` | HTTP 409, response `code=409`, localized conflict message | `persistenceConflictsReturn409WithoutLeakingDatabaseDetails` |
| `StorageAccessException` | HTTP 503. The log has the requestId and the authentication state. It does not output a stable userId | `handleStorageAccess_shouldLogAuthenticationWithoutStableUserId` |
| MVC missing parameter, unreadable request body, type mismatch, native method parameter constraint | HTTP 400, ApiResponse `code=400`. Do not log it as an unhandled internal failure | `handleMvcBadRequest_shouldReturn400WithoutUnhandledErrorLog`, `handleMethodValidationDistinguishesInputFromReturnValueErrors` |
| Unsupported HTTP method | HTTP 405, ApiResponse `code=405`, keep the Allow response header | `handleMethodNotAllowed_shouldReturn405AndAllowHeader` |

Counterexamples: use `exception.getMessage().contains(...)` to assign a status code to a new business rule; assert only the status and miss the protocol header;
send the raw storage exception text directly to the client. The correct approach is to use a typed exception, the existing message key and the response factory.
In the related test, assert the status, the response fields and the sensitive-information boundary together.

For acceptance, run the related tests from [Backend testing](../testing/backend-testing.md). For a change of the filter chain or the real HTTP protocol, add Controller/security tests.
The table above is the current unit-test coverage. It does not prove transaction rollback, real storage availability, or that all entries pass through this handler.
