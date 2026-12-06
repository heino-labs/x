# HT PLUS SMTP Email Configuration Guide (Verification Code Mail)

This page explains how to configure SMTP for HT PLUS, to send "password reset verification code" mail.

For business mail such as review, publication and subscription updates, and for notification recipient verification, see [Email Notification Setup and Use](notification-email.md). The two kinds of mail reuse the SMTP connection. But the sender configuration, the purpose of the verification code and the user subscriptions are independent of each other.

Applicable scenarios:
- Local integration environment (inject backend environment variables directly)

Additional notes:
- SMTP is essentially a mail transfer protocol. It is not a single vendor product.
- You can use enterprise mail, cloud mail or a local test SMTP service (for example MailHog) as the SMTP server.

Current password reset page entry points:
- The frontend currently uses the `/reset-password` page for all cases.
- This page contains both steps, "send verification code" and "submit new password". The separate `/forgot-password` page is no longer used.

## 1. Environment Variables to Configure

The backend reads the following variables:

| Variable name | Description | Example |
|---|---|---|
| `SPRING_MAIL_HOST` | SMTP server address | `smtp.example.com` |
| `SPRING_MAIL_PORT` | SMTP port (application default `25`; in production choose 465/SSL or 587/STARTTLS according to the provider) | `465` |
| `SPRING_MAIL_USERNAME` | SMTP username | `noreply@example.com` |
| `SPRING_MAIL_PASSWORD` | SMTP password/app password | `xxxxxx` |
| `SPRING_MAIL_SMTP_AUTH` | Enable SMTP AUTH | `true` |
| `SPRING_MAIL_SMTP_STARTTLS_ENABLE` | Enable STARTTLS | `false` |
| `SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE` | Enable direct SMTP SSL | `true` |
| `SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_TRUST` | SSL trusted host (used to avoid certificate chain validation failures in some environments) | `smtp.mail.example` |
| `SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY` | Verification code validity period (ISO-8601 Duration) | `PT10M` |
| `SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS` | Sender email address | `noreply@example.com` |
| `SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME` | Sender name | `HT PLUS` |

Notes:
- The examples on this page use the `465 + SSL` configuration. `587 + STARTTLS` also works; choose between them according to the provider requirements. When nothing overrides them, the application defaults to `SPRING_MAIL_PORT=25`, `STARTTLS=false` and `SSL_ENABLE=false`. These defaults are for local integration only; production must configure them explicitly.
- With `465`, set `STARTTLS=false` and `SSL_ENABLE=true`.
- If `PKIX path building failed` or `SSLHandshakeException` occurs, first check the SMTP certificate chain and the JVM trust store. Do not simply disable TLS or bypass certificate validation.
- By default you must not configure `SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_TRUST`, so that the JVM certificate trust store is used. If the environment contains an empty `SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_TRUST=`, you must delete this setting and restart the backend. An empty string causes `Server is not trusted`; you cannot use it to mean "use the default trust store". Fill in an explicit host name only for a confirmed certificate trust exception. Never use `*`.
- `SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY` accepts values such as `PT5M`, `PT10M` and `PT30M`.

## 1.1 Configuration Options Quick Reference (Recommended)

### A. General SMTP Mailbox (local direct connection to a real mailbox)

```dotenv
SPRING_MAIL_HOST=smtp.mail.example
SPRING_MAIL_PORT=465
SPRING_MAIL_USERNAME=mailer@example.com
SPRING_MAIL_PASSWORD=your-smtp-app-password
SPRING_MAIL_SMTP_AUTH=true
SPRING_MAIL_SMTP_STARTTLS_ENABLE=false
SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=true
SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY=PT10M
SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=mailer@example.com
SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=your-from-name
```

Local `export` example:

```bash
export SPRING_MAIL_HOST=smtp.mail.example
export SPRING_MAIL_PORT=465
export SPRING_MAIL_USERNAME=mailer@example.com
export SPRING_MAIL_PASSWORD=your-smtp-app-password
export SPRING_MAIL_SMTP_AUTH=true
export SPRING_MAIL_SMTP_STARTTLS_ENABLE=false
export SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=true
export SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY=PT10M
export SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=mailer@example.com
export SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=your-from-name
```

### B. MailHog (recommended for local integration)

```dotenv
SPRING_MAIL_HOST=127.0.0.1
SPRING_MAIL_PORT=1025
SPRING_MAIL_USERNAME=
SPRING_MAIL_PASSWORD=
SPRING_MAIL_SMTP_AUTH=false
SPRING_MAIL_SMTP_STARTTLS_ENABLE=false
SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=false
SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=noreply@skillhub.local
SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=HT PLUS
```

### C. Real Mailbox (port 465 example)

```dotenv
SPRING_MAIL_HOST=smtp.mail.example
SPRING_MAIL_PORT=465
SPRING_MAIL_USERNAME=mailer@example.com
SPRING_MAIL_PASSWORD=your-smtp-app-password
SPRING_MAIL_SMTP_AUTH=true
SPRING_MAIL_SMTP_STARTTLS_ENABLE=false
SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=true
SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY=PT10M
SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=mailer@example.com
SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=your-from-name
```

## 2. Local Development Configuration and Verification

### 3.1 One-time Temporary Setting (recommended)

This is suitable for a temporary test in the current terminal. It stops working when you reopen the terminal.

```bash
SPRING_MAIL_HOST=smtp.mail.example \
SPRING_MAIL_PORT=465 \
SPRING_MAIL_USERNAME=mailer@example.com \
SPRING_MAIL_PASSWORD=your-smtp-app-password \
SPRING_MAIL_SMTP_AUTH=true \
SPRING_MAIL_SMTP_STARTTLS_ENABLE=false \
SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=true \
SKILLHUB_AUTH_PASSWORD_RESET_CODE_EXPIRY=PT10M \
SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=mailer@example.com \
SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=your-from-name \
make dev-server
```

### 3.2 Persistent Setting (shell configuration)

If you write the settings to `~/.zshrc`, note the following:
- You must run `source ~/.zshrc` or reopen the terminal before the variables take effect.
- You must start `make dev-server` in "the same terminal".

Check only whether the required variables exist, without printing their values:

```bash
for key in SPRING_MAIL_HOST SPRING_MAIL_USERNAME SPRING_MAIL_PASSWORD SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS; do
  if [ -n "$(printenv "$key")" ]; then
    printf '%s: configured\n' "$key"
  else
    printf '%s: missing\n' "$key"
  fi
done
```

### 3.3 Recommended Integration Method (MailHog)

If you only want to verify the verification code flow locally, we recommend MailHog as the local SMTP service:

1. Start MailHog:

```bash
docker run -d --name skillhub-mailhog \
  -p 1025:1025 \
  -p 8025:8025 \
  mailhog/mailhog
```

2. Start the dependent services (Postgres/Redis):

```bash
make dev
```

3. Inject the SMTP environment variables when you start the backend (example):

```bash
SPRING_MAIL_HOST=127.0.0.1 \
SPRING_MAIL_PORT=1025 \
SPRING_MAIL_USERNAME= \
SPRING_MAIL_PASSWORD= \
SPRING_MAIL_SMTP_AUTH=false \
SPRING_MAIL_SMTP_STARTTLS_ENABLE=false \
SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_ENABLE=false \
SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS=noreply@skillhub.local \
SKILLHUB_AUTH_PASSWORD_RESET_FROM_NAME=HT PLUS \
make dev-server
```

4. Open the MailHog Web UI to view mail:

```text
http://localhost:8025
```

5. Verify the flow on the HT PLUS page:
- Open `/reset-password`
- Enter the email address and click "send verification code"
- View the verification code mail in MailHog
- Enter the email address, the verification code and the new password to complete the reset

6. You can also use the API for a quick check (example):

```bash
curl -X POST http://localhost:8080/api/v1/auth/local/password-reset/request \
  -H 'Content-Type: application/json' \
  -d '{"email":"your-email@example.com"}'
```

## 3. Functional Verification (Verification Code Mail)

### 3.1 User Self-service Recovery

After the user clicks "send verification code" on the `/reset-password` page, the system tries to send the verification code mail.

Notes:
- To prevent account enumeration, the self-service API always returns a generic success message.
- The API may return success even when mail delivery fails. Check the backend logs to confirm the actual result.

### 3.2 Administrator-triggered Reset

When an administrator triggers "reset password" on the user management page, the system must send a verification code.
If SMTP delivery fails, the system returns an error (to help operations troubleshoot).

## 4. Common Troubleshooting

### 4.1 Authentication Failure (`535 Authentication failed`)

Check the following:
- Is the username or password correct?
- Does the mail service require a "client authorization code" instead of the login password?
- Has the sender account enabled SMTP service?

### 4.2 Connection Timeout or Connection Refused

Check the following:
- Is port `465` of the SMTP service reachable from the host?
- Do the security group or firewall allow the outbound connection?
- Is the SMTP service address correct?

### 4.3 Variables Configured Locally but Not Taking Effect

Check the following:
- Did you only edit `~/.zshrc` without running `source ~/.zshrc`?
- Is the terminal that started the backend the same terminal that set the variables?
- Is `8080` occupied by an old process, so that the new process did not start?

You can run the following commands for a quick check:

```bash
# Check whether 8080 is occupied by an old process
lsof -nP -iTCP:8080 -sTCP:LISTEN

# Check whether the current shell has the SMTP environment variables
for key in SPRING_MAIL_HOST SPRING_MAIL_USERNAME SPRING_MAIL_PASSWORD SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS; do
  if [ -n "$(printenv "$key")" ]; then
    printf '%s: configured\n' "$key"
  else
    printf '%s: missing\n' "$key"
  fi
done
```

### 4.4 Sender Rejected

Check the following:
- Does `SKILLHUB_AUTH_PASSWORD_RESET_FROM_ADDRESS` match the SMTP account, or is it verified?
- Does the mail service restrict alias senders?

### 4.5 Does the Health Check Validate SMTP?

With the default configuration, the mail health check is disabled. SMTP being unreachable does not cause `health` to fail.

To include SMTP connectivity in the health check, set:

```dotenv
MANAGEMENT_HEALTH_MAIL_ENABLED=true
```

### 4.6 SMTP Reports `PKIX path building failed` (Certificate Chain Validation Failure)

Typical log entries:
- `SSLHandshakeException`
- `unable to find valid certification path to requested target`

First check the SMTP certificate chain and the JVM trust store. An enterprise self-signed CA must be imported into the trust store through an approved certificate management process. Do not simply disable TLS or configure a wildcard trust.

Only for a confirmed temporary host trust exception, set an explicit `SPRING_MAIL_PROPERTIES_MAIL_SMTP_SSL_TRUST` host name as described in section 1. You must remove this exception after you fix the certificate chain. Restart the backend after you change the configuration, then verify the SMTP connection and actual mail delivery.

## 5. Security Recommendations

- Do not commit the SMTP password to the repository. Inject it only through environment variables or a secret management system.
- Use a dedicated sending account. Avoid the primary password of a personal mailbox.
- In production, rotate the SMTP authorization code regularly.
