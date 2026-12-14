# Accounts and Tokens

You can browse and install public skills without an account. You need to sign in to see your team's internal skills, publish, star, rate or subscribe.

## Sign in to the website

1. Open the HT PLUS address and select **Login**.
2. Enter your username and password, or choose another sign-in method if one is shown.
3. Select **Login**.

The page shows only the methods that are enabled in your company. If you do not have an account and there is no sign-up link, ask an administrator to create one.

Signing in does not automatically let you publish to a team or review skills. That depends on your role in each team. See [Roles](./namespace.md#roles).

## Connect the CLI

The website and the CLI have separate logins, so signing in to the website does not sign in the CLI.

![The terminal shows a code, you enter and approve it in the browser, and the CLI is connected](/diagrams/cli-login-flow.svg)

1. Install the CLI. It requires Node.js 18 or later.

   ```bash
   npm install -g @htplus/skillhub
   ```

2. Start the login with your company's address:

   ```bash
   htplus login --registry https://skillhub.example.com
   ```

3. The terminal shows a URL and an 8-character code in the form `XXXX-XXXX`. The browser normally opens by itself. If it does not, open the URL yourself.
4. Sign in on the website if asked, enter the code and select **Authorize Device**. Only approve a code that you started yourself.
5. Go back to the terminal and check the result:

   ```bash
   htplus whoami
   ```

The CLI now remembers both the address and your login, so you do not need `--registry` in later commands.

On a server or another machine without a browser, run the login with `--no-open` and open the URL on your own computer.

To sign out of the CLI, run `htplus logout`. It removes the login saved on this computer only. Your installed skills stay, and the token still exists on the website until you revoke it.

## API tokens

A token lets a script or CI job use HT PLUS as you, without a browser. For everyday work on your own computer, use `htplus login` instead.

### Create a token

1. Open **Dashboard → API Tokens** and select **Create Token**.
2. Enter a name that says what the token is for, such as `ci-publish-docs`. It can have up to 64 characters and must be different from your other tokens.
3. Choose what the token can do:

   | Preset | Allows |
   | --- | --- |
   | **Read-only downloads** | Find and download skills you can access |
   | **Candidate submission** | Also upload skills and submit them for review |
   | **Private publication** | Also publish your private skills |
   | **Custom** | Only the capabilities you select |

   Choose the smallest one that works. Deleting skills, managing team members and managing tokens are available only under **Custom**.

4. Choose an expiration. The default is **Never expires**; for automation, 30 or 90 days is safer.
5. Select **Create Token**, then **Copy Token**. **The full token is shown only once.** Save it in a password manager or your CI secrets before closing the window.

A token never gives you more access than your account has.

### Use a token

Set it as an environment variable:

```bash
export SKILLHUB_REGISTRY=https://skillhub.example.com
export SKILLHUB_TOKEN=sk_xxx
htplus whoami
```

Or save it in the CLI:

```bash
htplus login --token sk_xxx --registry https://skillhub.example.com
```

Never put a token in a skill, source code, a screenshot or a chat message.

### Change or revoke a token

On the API Tokens page you can search your tokens, see when each one was last used, and:

- select **Edit expiration** to change the expiry date;
- select **Revoke** to stop it working. This cannot be undone.

If you lose a token, create a new one, update the places that use it, and then revoke the old one. If a token may have been seen by someone else, revoke it first.

## Change your password

1. Open **Dashboard → Security**.
2. Enter your current password and a new one, then select **Update Password**.
3. Sign in again with the new password.

The new password must have at least 8 characters and 3 of these: lowercase letters, uppercase letters, numbers, special characters.

If the page says that password changes are unavailable, your account uses another sign-in service. Change the password there.

### If you forgot your password

1. On the login page, select **Forgot password?**
2. Enter the email address of your account and select **Send Verification Code**.
3. Enter the 6-digit code and your new password, then select **Reset Password**.

The page shows the same message whether or not the email address belongs to an account. If no code arrives, check the address and the spam folder, then ask an administrator.

## Change your display name

Open **Dashboard → Profile**, select **Edit**, change the name and save. It must have 2 to 32 characters. The change may need approval by an administrator before others see it.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Signed in on the website, but the CLI says you are not | Run `htplus login`. They are separate logins |
| The CLI uses the wrong account | `--token` is used first, then `SKILLHUB_TOKEN`, then the saved login. Run `unset SKILLHUB_TOKEN` if an old one is set |
| `login` keeps rejecting a token | The token in `--token` or `SKILLHUB_TOKEN` has expired or was revoked. Remove it and run `htplus login` again |
| HTTP 401 | The login or token is not valid. Sign in again |
| HTTP 403 | You are signed in but do not have permission. Check the token's capabilities and your team role |
| You see an invalid code on the device page | Run `htplus login` again and use the new code |

When you ask for help, send the error message and the `requestId`. Never send a token, password or verification code.
