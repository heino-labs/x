# Frontend analytics: local setup

HT PLUS supports configuration-only integration with Umami and DataFinder. Collection is off by default. Enabled collection observes configured actions without making normal business operations wait for the statistics platform. No business JS edits or hand-written Nginx injection are required.

See the [detailed operator guide](./frontend-analytics-guide.md) (Chinese) and the [interface and privacy contract](./frontend-analytics-reference.md) (English).

## Configure a platform

You need an existing Umami 3.4.1 or DataFinder application. Umami requires the public website UUID; DataFinder requires its numeric app ID and collection origin. Never place administration passwords, API tokens or App Keys in browser configuration.

Set the two Web environment variables in the same shell that starts the web dev server:

```bash
export SKILLHUB_WEB_ANALYTICS_CONFIG='{"enabled":true,"adapter":"umami","consent":"granted","adapterConfig":{"websiteId":"YOUR-UUID"}}'
export SKILLHUB_WEB_ANALYTICS_UPSTREAM=https://stats.example.com
make dev-web
```

`consent=granted` records the configuration's authorization; it does not mean every user clicked a consent dialog. Use `denied` initially when per-user approval is required and integrate an existing consent component.

The web dev server creates a same-origin proxy at `/_skillhub-analytics/` and forwards events to the configured platform. Collection failures must not break normal business operations.

## Verify behavior

Disabled or unauthorized new pages must load no collection module or SDK and send no events. Enabled pages should send only configured actions, without search text, real resource paths or login credentials. Platform failures must leave normal business behavior intact.

HTTP 200 alone is not evidence of storage. Verify records in the platform; DataFinder additionally requires `e:0` and `sc:1`. Actions describe intent rather than successful download, installation or publication.

`consent=granted` records the deployment's authorization; it does not mean every user clicked a consent dialog. Integrate an existing consent component when per-user approval is required.
