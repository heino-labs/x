# Frontend Action Analytics Integration Guide

<!-- #region analytics-body -->
## 1. Off by Default, Enabled on Demand

When you do not configure it, it does not load the collection module or SDK and does not send analytics requests. Normal business does not wait for the analytics platform.
For local development, you only configure Web environment variables. You do not need to change JS, copy files or write Nginx by hand.
It currently supports Umami 3.4.1 and DataFinder (Volcano Engine Growth Analytics). Other platforms need a new registered adapter that you develop and publish. They are not arbitrary remote script plugins.
The instructions below reuse the configuration method of an existing platform.

A download click is only a download intent, not a successful download or install. A publish submission is not a successful publish.
The deployer is responsible for the consent policy, platform security, data retention and compliance. For the API and event boundary, see [the English contract][analytics-reference].

## 2. Reuse an Existing Umami

Prerequisites: HT PLUS runs locally; the Web version includes this feature; Umami 3.4.1 is reachable.
First create a website in Umami and get its public website UUID. Do not put the administrator password or API token in the frontend configuration.
Make sure the Web process can reach the HTTP(S) origin of the platform. The system CA must trust the HTTPS certificate.
For a self-signed platform, first configure a trusted CA per the organization policy. Do not disable certificate validation.

For local development, set the two items below in the same shell that starts Web, then restart `make dev-web`.
Replace the example UUID with your website UUID. Keep the JSON on one line.

```bash
export SKILLHUB_WEB_ANALYTICS_CONFIG='{"enabled":true,"adapter":"umami","consent":"granted","adapterConfig":{"websiteId":"4398de8e-40df-4483-9eea-ed213643525f"}}'
export SKILLHUB_WEB_ANALYTICS_UPSTREAM=https://stats.example.com
make dev-web
```

`granted` means the configurator confirms that the current policy allows collection. It does not mean that each user clicked consent.
When you need separate user consent, start with `denied` and then integrate the public API in section 4. This feature does not provide a consent dialog.

When the Web dev server starts, it generates a same-origin proxy automatically. It opens only `/_skillhub-analytics/script.js` and
`/_skillhub-analytics/api/send`. Other collection paths return 404. It does not expose the Umami administration interface.
The analytics DNS resolves at request time. It is not a prerequisite for Web startup. An analytics configuration error disables only analytics; the
`[analytics]` hints in the log show field names and do not echo original values. Do not relax the CSP.

## 2.1 Integrate DataFinder (Volcano Engine Growth Analytics)

This suits platforms that already have a public cloud or private deployment. First create an application on the platform.
Open the Web SDK integration page of that application and find the numeric `app_id` and the channel domain.
It can be different for each private deployment. Enter the channel domain, not the administration console address, and without `/list`.
Make sure the network, DNS and HTTPS certificate from the Web container to that domain are correct.

Replace the Umami configuration in section 2 with the two items below. `123456` is a fictional application ID. Replace it with your value.

```dotenv
SKILLHUB_WEB_ANALYTICS_CONFIG='{"enabled":true,"adapter":"datafinder","consent":"granted","adapterConfig":{"appId":123456,"product":"skillhub"}}'
SKILLHUB_WEB_ANALYTICS_UPSTREAM=https://collector.example.com
```

Use the environment variable method from section 2. Do not install the official JS SDK and do not load a remote script.
The browser sends POST only through the same-origin `/_skillhub-analytics/list`. The subpath adds the prefix automatically.
Other collection paths (including Umami script.js and api/send) stay 404.
The browser configuration does not contain the channel domain. The proxy keeps the browser User-Agent.

`appId` must be an integer from 1 to 2147483647. You can omit `product`; the default is `skillhub`.
product must start with a lowercase letter, followed by lowercase letters, digits or underscores, with a maximum of 32 characters.
All other adapterConfig fields are rejected. Do not enter the App Key (`X-MCS-AppKey`).
It is for server-side HTTP integration and is not part of browser collection.

How to verify:

1. Open a new page. In Network, confirm that the application mounts first and then loads the collection chunk. It does not send a pageview automatically.
2. Search or click an action that the configuration allows. Check the JSON array of POST `/list`. Each time there is one batch and one event.
   `events[0].event` is the original action ID, for example `skill.download.request`; dots are not replaced.
   `params` is a JSON string, for example `{"event":"click"}`, not an object.
3. `header.app_id` is the application ID. `header.custom.product` and `header.custom.module` appear as common properties on the platform.
   product distinguishes products under the same application. module is the route template of the page where the action occurs, for example `/space/$namespace/$slug`.
   It does not contain the real namespace, slug, query or hash; an unmatched page is `other`. The event in params is an event property.
4. The response must have `e:0` and `sc:1`. HTTP 200 alone does not mean success.
   Then check the real-time event page or event analysis page of the application by action name, product and module.
5. After you call stop, continue to operate. The business must work normally and there must be no new `/list`. A new page that is off by default or denied does not load the collection chunk
   and does not generate a browser analytics ID; denied runs only after an explicit start. The consent method and the disable steps are the same as in sections 5 and 7.

When you troubleshoot, do not share the full configuration or the browser ID in an event:

| Symptom | Check |
| --- | --- |
| `/list` 400 `UserAgent is not allowed` | The platform rejects a non-browser UA. Verify with a real browser. Check if an extra proxy clears or replaces the User-Agent. Do not forge it in the frontend. |
| HTTP 200 but `sc:0` | No event was received. An empty array is also sc:0. Check the array, appId, events and the params string, then check the platform application. |
| `/list` 502 or timeout | Check the channel domain, DNS, network and certificate. Do not disable TLS validation. The business does not wait for collection, and there is no automatic retry. |
| Configuration disabled | Check appId, product and extra fields. The log shows only field names and does not echo original values. |
| The platform does not show the event | Confirm the application, time range, action rule and consent. Check e/sc, not only the HTTP status. |

Privacy boundary: The DataFinder adapter generates a random anonymous browser ID (UUID v4).
It prefers crypto.randomUUID. A pure HTTP intranet deployment does not have it, so it uses crypto.getRandomValues to generate an ID of the same format.
It stores the ID in localStorage under `skillhub.analytics.datafinder.browser-id` and uses it as user_unique_id and web_id.
This supports UV statistics for the same browser. It is not identity-free data; the deployer decides if it is acceptable.
Clearing this key makes later persistable collection generate a new ID. When storage is not available, the current page uses only an in-memory ID.
It does not bind to an HT PLUS login account and does not read the account ID. The page sends only the template, not the actual URL or parameter values.
There is still transport metadata such as IP and User-Agent. Follow the logging, permission, retention and consent review requirements in section 6.
Each send lasts a maximum of three seconds, with no SDK, batch wait, event persistence or retry. stop cannot withdraw a request that is already sent.

## 3. Fields, Rules and Dynamic Consent

`SKILLHUB_WEB_ANALYTICS_CONFIG` is an optional JSON object with a maximum of 64 KiB and at most 32 nesting levels.
An empty value is the same as off. Duplicate JSON keys are rejected, to prevent a difference between the deployment and browser interpretation.

| Field | Meaning |
| --- | --- |
| enabled | Boolean, default false. Master switch; start() cannot bypass it. |
| adapter | Static registration name: umami or datafinder. |
| consent | denied or granted, default denied. |
| rules | Optional rule object. If omitted, the default 12 rules are used; an explicit value replaces them; an empty object collects nothing. |
| adapterConfig | Public adapter parameters. Umami accepts only a websiteId UUID; DataFinder accepts appId and an optional product, see section 2.1. |

An unknown configuration field or an invalid platform parameter disables analytics. rules follows the active/skipped
semantics of the pure `resolveRules`: an invalid container has no active rules, invalid entries are skipped, and other valid rules continue to work. The log does not output invalid IDs
or the original configuration. Developers can check `resolveRules(rules).skipped` locally. Do not send diagnostics to the platform.

`SKILLHUB_WEB_ANALYTICS_UPSTREAM` is for the deployment proxy only and does not enter the browser configuration.
It accepts only an HTTP(S) origin, without credentials, path, query, fragment, whitespace or a trailing slash.
Do not put a platform administration key in it. Web generates the browser prefix automatically; you cannot configure an arbitrary script URL.

The default rules are frozen:

| ID | Type |
| --- | --- |
| search.query.submit | submit |
| skill.card.open | card |
| suite.card.open | card |
| skill.download.request | click |
| skill.file.download | click |
| skill.command.copy | click |
| skill.prompt.copy | click |
| skill.publish.request | click |
| skill.publish.confirm | click |
| skill.publish.cancel | click |
| skill.delete.confirm | click |
| skill.delete.cancel | click |

For example, to collect only search and home navigation, add this to the JSON:

```json
{"rules":{"search.query.submit":"submit","navigation.home.open":"click"}}
```

This is an example of the rules field, not a complete enabled configuration. To keep the default values, you must also write the default entries explicitly.
IDs match `^[a-z]+(?:\.[a-z]+){2,}$` and use only static action categories, without user or resource information.
`click` is for normal buttons/links and excludes forms, selectors, text fields and non-button INPUT; `submit` is for
FORM only; `card` is for a DIV role=link that already has keyboard handling. Selection, file, drag-and-drop and crop do not support these rules;
do not guess them as click. `skill.detail.render` is not an automatic pageview.

The interface is available after the current page mounts, so you can integrate an existing consent component. You can also use the browser Console for acceptance:

```js
window.skillhubAnalytics.stop()
// Only after consent again:
await window.skillhubAnalytics.start()
```

start() is an explicit consent for the current page and supports an initial consent=denied. A repeated start does not install again.
stop() is idempotent; a pending module/adapter cannot restart collection later. After stop returns, no new request is dispatched,
but a fetch that has started cannot be withdrawn. For a rule change, use stop and then initialize again.
After you change an environment variable, you must restart the Web dev server. An old tab does not receive the new configuration automatically; the user must refresh or close it.

## 4. Root Path, Subpath and Acceptance

The root path does not need a route change. For a subpath, keep the existing three items consistent:

```dotenv
SKILLHUB_WEB_BASE_PATH=/skillhub/
SKILLHUB_WEB_API_BASE_URL=/skillhub
SKILLHUB_PUBLIC_BASE_URL=https://skills.example.com/skillhub
```

The browser collection path becomes `/skillhub/_skillhub-analytics/` automatically, and the normal entry rewrites only once.
`/_skillhub-analytics/` is a reserved prefix and cannot be the Web base path.
Keep the current CSP; it must allow the approved same-origin external script and connection. A nonce-only/strict-dynamic deployment still needs
consent under its own security policy; if you cannot consent, do not enable it. Do not add unsafe-inline, unsafe-eval or a wildcard.

Verify in order. The commands below use the default local Web port. Replace the origin and subpath for your environment:

```sh
curl -i http://localhost/runtime-config.js
curl -i http://localhost/_skillhub-analytics/script.js
curl -i http://localhost/_skillhub-analytics/api/websites
```

1. runtime-config is no-store; the original API/auth keys are still present; it must not contain upstream.
2. When enabled and granted, script.js must be JS 200; an unregistered path must be 404.
3. Open a new HT PLUS page and keep the log in Network. You see the application mount first, then the controller, adapter
   and script.js load on demand. It does not send a pageview automatically.
4. Type local test text in the search box, click search, then press Enter to search. Each action must produce one api/send, and the page navigates normally.
5. Check the actual outbound JSON. Only `{type:'event',payload:{website,name,data:{event}}}` is allowed.
   For search, name is search.query.submit and event is submit. There must be no query text, URL, title, identity or extra data.
6. Check the event and count on the Umami website event page. HTTP 200 alone does not prove that the event is stored.
7. Call stop, then search again. The business continues and no new send is allowed. After start again, it can continue.
8. Disable the configuration or set denied, rebuild Web, and open a new page: the controller/adapter, script.js and send must not load.
   A denied page loads only after an explicit start.
9. In an isolated test environment, stop Umami, or start Web with an unresolvable internal domain. Web must still be ready, and search,
   login, cards and download must still follow the original business behavior. Do not stop a shared or production platform for a test.
10. Test normal upload (more than 1 MiB and business-valid), login and download on both the root path and subpath. Analytics does not mean business success.

## 5. Troubleshoot, Upgrade and Disable

| Symptom | Check |
| --- | --- |
| No module/event | Master switch, consent, whether the container was rebuilt, whether it is a new page; off by default is normal. |
| Configuration error | Read the `[analytics]` field diagnostics; use double quotes in JSON, make enabled a boolean, and use a correct UUID; do not expose original values. |
| script.js 502 | DNS, network, port or certificate from Web to the platform; the origin has no path; the business must still work. |
| No event after SDK failure | There is no retry after a load failure/timeout; after the platform recovers, open a new page, or stop and start again. |
| Module/resource returns HTML | Check the deployment version, base path and entry route; you cannot change it to an arbitrary remote script. |
| CSP blocks | Give consent under the original policy; do not delete the CSP or relax it with a wildcard. |
| send returns 400 Website not found | websiteId is a valid UUID, but the website does not exist in Umami. The event is not stored; configuration validation checks only the format, and a pass does not mean collection success. Check storage on the platform as in section 4. |
| Click but no analytics | The rule is not configured, the host does not support it, the Umami name is more than 50 characters, or a best-effort loss. |
| Upload 413 | Check the entire outer proxy chain. Normal Web is still 100M, and analytics did not reduce it. |

Before you upgrade Web, back up the local database and object storage and disable analytics. After the upgrade, set the environment variables again and restart the
Web dev server. The configuration is read at startup; do not assume that a hot update works.
Before an upgrade, compare the [manifest](https://github.com/iflytek/skillhub/blob/main/docs/frontend-analytics-manifest.json). The meaning of existing IDs is frozen, and new IDs do not join the default rules automatically.
A configuration ID that no longer exists does not trigger. The SDK is fixed to Umami 3.4.1. An upgrade needs a retest of the real payload, stop, concurrency and
root/subpath business. To roll back the Web image, also use a configuration that the version supports. Disabling analytics first is safest.

Permanent disable: leave the configuration empty or set enabled to false, then restart the Web dev server. A new page must have zero module/SDK/request.
An old tab does not update automatically; make the user close/refresh it, or call stop in the existing consent component.
For an urgent global block, disable reception on the platform or the separate collection route, then handle the old pages. You cannot withdraw a request that is already sent.

To delete analytics data, back it up separately and confirm first. Then handle only the `analytics_postgres_data` volume of the corresponding project.
Do not use `down -v` for the entire project.

## 6. Privacy and Custom Development Boundary

The helper keeps only static IDs and native events. It does not read content, input values, URL, Cookie, storage or identity.
For the anonymous browser ID and page template boundary of DataFinder, see section 2.1. The SDK notes below apply to Umami only.
Before sanitization, the SDK still reads the page title, URL, referrer and its own localStorage switch.
Fewer fields does not mean anonymous: IP, User-Agent and Origin still reach the platform; Umami also has website, the actual hostname and
session cache request headers. Nginx removes Cookie, Authorization and Referer before the analytics upstream and hides Set-Cookie.
The browser-to-Web traffic itself can still carry these HTTP metadata; manage it under the original Web log and permission policy.
Umami can still derive browser, system, device, region and session from transport metadata. When the database has no URL, the fallback
is an empty path/query and localhost, not the current user path. Review access logs, retention and permissions separately.

It sends best-effort, with no retry or persistent queue. During SDK load, it buffers at most 20 items in memory and waits three seconds by default; excess, failure,
timeout or stop discards them. After it is ready, requests are independent. Do not load a second Umami tracker at the same time.
The dispatch protection of stop depends on the synchronous serialization order before fetch in the fixed version. An upgrade must be verified again.

A custom adapter is part of the development process, not the deployment process. In addition to the frontend adapter, change the deployment side:
add parameter validation and a send/stop factory in `web/src/features/analytics/adapters/` and register it in the static registry;
add the exact local proxy endpoint for that platform in `web/vite.config.ts` as needed; and add frontend unit tests.
The factory creates the SDK only after it checks the cancel signal. The generic controller does not know vendor fields, and business components provide only passive labels.
Reuse the single `skillhub-intents.mjs`; do not copy the helper and do not open a remote JS URL.
When you add a label, run `node web/scripts/analytics-manifest.mjs --write` and review the meaning and the native interaction.
The test command is `pnpm -C web test src/features/analytics`.
<!-- #endregion analytics-body -->

[analytics-reference]: frontend-analytics.md
