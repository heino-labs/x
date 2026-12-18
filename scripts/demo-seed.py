#!/usr/bin/env python3
"""Seed demo data on a DEMO / STAGING HT PLUS server. Do not run on production.

What it does:
  suites  Create and publish topic Suites from @global skills through the public API
          (audit trail kept). Needs a SUPER_ADMIN account, which may approve its own Suite.
  stats   Add fake engagement to published @global skills and to Suites:
          downloads, stars, ratings (score only, no review text), subscriptions,
          Suite install requests. Stars/ratings/subscriptions belong to dedicated demo
          users (id prefix 'demo-seed-user-') that have no login credential, so no real
          person appears to have starred or rated anything.
  all     suites, then stats.
  clean   Remove everything 'stats' added: demo users and their rows, and subtract the
          exact download/install deltas that were added. Real activity is kept.
          Suites are archived through the API only with --archive-suites.

Usage on the server (from the repository root, next to docker-compose.yml):
  SEED_ADMIN_USERNAME=admin python3 scripts/demo-seed.py all
  python3 scripts/demo-seed.py all --dry-run      # preview, writes nothing
  python3 scripts/demo-seed.py clean --archive-suites

The password is read from SEED_ADMIN_PASSWORD or asked interactively; it is never printed.
'stats' is idempotent: running it again does not add more data (use clean first).
Only the Python 3 standard library and `docker compose` are required.
"""
import argparse
import getpass
import http.cookiejar
import json
import os
import random
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

NAMESPACE = "global"
DEMO_USER_PREFIX = "demo-seed-user-"
DEMO_USER_COUNT = 40

# slug, display name, summary, entry skill, members (entry included)
SUITES = [
    ("engineering-workflow", "Engineering Workflow",
     "From idea to verified change: brainstorm, plan, build test-first, debug, review and ship.",
     "brainstorming",
     ["brainstorming", "writing-plans", "executing-plans", "test-driven-development",
      "systematic-debugging", "verification-before-completion", "code-review-workflow",
      "git-workflow", "git-worktrees"]),
    ("google-cloud-starter", "Google Cloud Starter",
     "Set up a Google Cloud project and deploy common services: auth, Cloud Run, Cloud SQL, GKE, Firebase.",
     "google-cloud-recipe-onboarding",
     ["google-cloud-recipe-onboarding", "google-cloud-recipe-auth", "gcloud", "cloud-run-basics",
      "cloud-sql-basics", "gke-basics", "firebase-basics"]),
    ("google-cloud-well-architected", "Google Cloud Well-Architected",
     "Review a Google Cloud workload for security, reliability and cost, with a threat model.",
     "google-cloud-waf-security",
     ["google-cloud-waf-security", "google-cloud-waf-reliability", "google-cloud-waf-cost-optimization",
      "security-threat-model"]),
    ("frontend-react", "Frontend with React",
     "Build React and React Native apps in TypeScript with sound component patterns and tests.",
     "react",
     ["react", "react-native", "typescript", "composition-patterns", "unit-test"]),
    ("backend-api", "Backend API",
     "Design and build REST APIs with Laravel, test-first and with unit tests.",
     "restful-api",
     ["restful-api", "laravel", "unit-test", "test-driven-development"]),
    ("architecture-decisions", "Architecture Decisions",
     "Shape a design, challenge it, and record it: architecture, DDD, coupling, ADRs and RFCs.",
     "architect",
     ["architect", "tactical-ddd", "coupling-analysis", "devils-advocate", "create-adr", "create-rfc"]),
    ("codebase-quality", "Codebase Quality",
     "Understand an unfamiliar codebase and keep it clean: guidelines, comment and agent-doc audits.",
     "explain-codebase",
     ["explain-codebase", "coding-guidelines", "comment-audit", "agent-docs-audit"]),
    ("japanese-documentation", "Japanese Documentation",
     "Write Japanese business documents: style guide, incident reports, quality reports, test specifications.",
     "japanese-style-writing",
     ["japanese-style-writing", "jp-incident-report", "jp-quality-report", "jp-test-specification"]),
    ("agent-authoring", "Agent Authoring",
     "Write skills and agent docs in plain technical English, and run work in parallel agents.",
     "writing-skills",
     ["writing-skills", "simplified-technical-english", "dispatching-parallel-agents", "htplus-cli"]),
]


def fail(message):
    print(f"error: {message}", file=sys.stderr)
    sys.exit(1)


# ---------------------------------------------------------------- database

def psql(args, sql, capture=False):
    command = ["docker", "compose", "-f", args.compose_file, "exec", "-T", "postgres",
               "psql", "-U", args.db_user, "-d", args.db_name, "-v", "ON_ERROR_STOP=1", "-q", "-At"]
    result = subprocess.run(command, input=sql, text=True, capture_output=True)
    if result.returncode != 0:
        fail(f"psql failed:\n{result.stderr.strip()}")
    return result.stdout if capture else None


def sql_str(value):
    return "'" + str(value).replace("'", "''") + "'"


# ---------------------------------------------------------------- API

class Api:
    def __init__(self, base_url):
        self.base = base_url.rstrip("/")
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def _csrf(self):
        return next((c.value for c in self.jar if c.name == "XSRF-TOKEN"), None)

    def call(self, method, path, body=None, ok_statuses=(200,)):
        headers = {"Accept": "application/json"}
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        if method != "GET":
            if self._csrf() is None:
                self.call("GET", "/api/v1/auth/local/capabilities", ok_statuses=(200, 401, 403, 404))
            token = self._csrf()
            if token:
                headers["X-XSRF-TOKEN"] = token
        request = urllib.request.Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with self.opener.open(request, timeout=60) as response:
                status, raw = response.status, response.read()
        except urllib.error.HTTPError as error:
            status, raw = error.code, error.read()
        except urllib.error.URLError as error:
            fail(f"cannot reach {self.base}: {error.reason}")
        try:
            payload = json.loads(raw) if raw else {}
        except ValueError:
            payload = {"msg": raw[:200].decode(errors="replace")}
        if status not in ok_statuses:
            raise ApiError(status, payload.get("msg") or payload)
        return status, payload.get("data") if isinstance(payload, dict) else payload

    def login(self, username, password):
        try:
            self.call("POST", "/api/v1/auth/local/login", {"username": username, "password": password})
        except ApiError as error:
            fail(f"login as {username} failed ({error.status}): {error.message}")
        _, me = self.call("GET", "/api/v1/auth/me")
        roles = set((me or {}).get("platformRoles") or [])
        if "SUPER_ADMIN" not in roles:
            fail(f"{username} must have SUPER_ADMIN to approve its own Suites (has: {sorted(roles) or 'none'})")


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(f"{status}: {message}")
        self.status, self.message = status, message


def admin_api(args):
    username = os.environ.get("SEED_ADMIN_USERNAME") or input("SUPER_ADMIN username: ").strip()
    password = os.environ.get("SEED_ADMIN_PASSWORD") or getpass.getpass(f"Password for {username}: ")
    api = Api(args.api_url)
    api.login(username, password)
    return api


# ---------------------------------------------------------------- suites

def published_version(api, slug):
    try:
        _, skill = api.call("GET", f"/api/web/skills/{NAMESPACE}/{urllib.parse.quote(slug)}")
    except ApiError:
        return None
    version = (skill or {}).get("publishedVersion")
    return {"skillVersionId": version["id"], "namespace": NAMESPACE, "slug": slug,
            "version": version["version"]} if version else None


def find_pending_review(api, version_id):
    _, page = api.call("GET", "/api/v1/reviews?" + urllib.parse.urlencode(
        {"status": "PENDING", "reviewKind": "SUITE_PUBLISH", "size": 100}))
    for item in (page or {}).get("items", []):
        if item.get("subjectVersionId") == version_id:
            return item["id"]
    return None


def seed_suites(args):
    api = Api(args.api_url) if args.dry_run else admin_api(args)
    created = 0
    for slug, name, summary, entry, member_slugs in SUITES:
        status, _ = api.call("GET", f"/api/web/suites/{NAMESPACE}/{slug}", ok_statuses=(200, 403, 404))
        if status == 200:
            print(f"  = @{NAMESPACE}/{slug} already exists, skipped")
            continue
        members = [m for m in (published_version(api, s) for s in member_slugs) if m]
        missing = sorted(set(member_slugs) - {m["slug"] for m in members})
        entry_member = next((m for m in members if m["slug"] == entry), None)
        if entry_member is None or len(members) < 2:
            print(f"  ! @{NAMESPACE}/{slug} skipped: entry or members not published (missing: {missing})")
            continue
        if args.dry_run:
            note = f", missing: {', '.join(missing)}" if missing else ""
            print(f"  ~ @{NAMESPACE}/{slug}: would publish {len(members)} skills, entry {entry}{note}")
            continue
        body = {"namespace": NAMESPACE, "slug": slug, "displayName": name, "summary": summary,
                "overview": summary, "version": "1.0.0", "visibility": "PUBLIC",
                "changelog": "Initial version.", "entrySkill": entry_member, "members": members}
        try:
            _, suite = api.call("POST", "/api/v1/suites", body)
            suite_id, version_id = suite["id"], suite["versionId"]
            api.call("POST", f"/api/v1/suites/{suite_id}/versions/{version_id}/submit")
            review_id = find_pending_review(api, version_id)
            if review_id is None:
                fail(f"submitted @{NAMESPACE}/{slug} but cannot find its pending review")
            api.call("POST", f"/api/v1/suites/reviews/{review_id}/approve",
                     {"comment": "Demo seed: curated from built-in company skills."})
        except ApiError as error:
            fail(f"@{NAMESPACE}/{slug}: {error}")
        created += 1
        note = f" (missing members: {', '.join(missing)})" if missing else ""
        print(f"  + @{NAMESPACE}/{slug} published with {len(members)} skills{note}")
    print(f"Suites: {created} created.")


def archive_suites(args):
    api = admin_api(args)
    for slug, *_ in SUITES:
        status, suite = api.call("GET", f"/api/web/suites/{NAMESPACE}/{slug}", ok_statuses=(200, 403, 404))
        if status != 200:
            continue
        try:
            api.call("POST", f"/api/v1/suites/{suite['id']}/archive")
            print(f"  - @{NAMESPACE}/{slug} archived")
        except ApiError as error:
            print(f"  ! @{NAMESPACE}/{slug}: {error}")


# ---------------------------------------------------------------- stats

def seed_stats(args):
    rows = psql(args, f"""
        SELECT s.id, s.slug, s.latest_version_id
        FROM skill s JOIN namespace n ON n.id = s.namespace_id
        WHERE n.slug = {sql_str(NAMESPACE)} AND s.status = 'ACTIVE' AND NOT s.hidden
          AND s.latest_version_id IS NOT NULL
        ORDER BY s.id;
        SELECT 'SUITES';
        SELECT st.id FROM skill_suite st JOIN namespace n ON n.id = st.namespace_id
        WHERE n.slug = {sql_str(NAMESPACE)} AND st.latest_version_id IS NOT NULL ORDER BY st.id;
        SELECT 'SEEDED';
        SELECT to_regclass('public.demo_seed_delta') IS NOT NULL;
    """, capture=True).split("\n")
    marker = rows.index("SUITES")
    skills = [line.split("|") for line in rows[:marker] if line]
    suites = [line for line in rows[marker + 1:rows.index("SEEDED")] if line]
    if rows[rows.index("SEEDED") + 1] == "t":
        fail("demo stats are already seeded; run 'clean' first to reseed")
    if not skills:
        fail(f"no published skills in @{NAMESPACE}")

    rng = random.Random(args.seed)
    users = [f"{DEMO_USER_PREFIX}{i:03d}" for i in range(1, DEMO_USER_COUNT + 1)]
    sql = ["BEGIN;",
           "CREATE TABLE demo_seed_delta (kind text NOT NULL, id bigint NOT NULL, amount bigint NOT NULL,"
           " PRIMARY KEY (kind, id));",
           "INSERT INTO user_account (id, display_name, status, system_account) VALUES " + ",".join(
               f"({sql_str(u)}, {sql_str('Demo User ' + u[-3:])}, 'ACTIVE', false)" for u in users)
           + " ON CONFLICT (id) DO NOTHING;"]
    stars, ratings, subs = [], [], []
    total_downloads = 0
    order = list(range(len(skills)))
    rng.shuffle(order)
    for rank, index in enumerate(order):
        skill_id, _, version_id = skills[index]
        popularity = 1 / (rank + 1) ** 0.75  # a few popular skills, a long tail
        downloads = int(4 + 140 * popularity * rng.uniform(0.7, 1.3))  # company scale
        total_downloads += downloads
        star_users = rng.sample(users, min(len(users), max(1, int(downloads * rng.uniform(0.08, 0.15)))))
        for user in star_users:
            days = rng.randint(1, 120)
            stars.append(f"({skill_id}, {sql_str(user)}, now() - interval '{days} days')")
        for user in rng.sample(star_users, max(1, int(len(star_users) * rng.uniform(0.4, 0.7)))):
            score = rng.choices([3, 4, 5], weights=[1, 4, 6])[0]
            days = rng.randint(1, 90)
            ratings.append(f"({skill_id}, {sql_str(user)}, {score}, now() - interval '{days} days',"
                           f" now() - interval '{days} days', 'VISIBLE')")
        for user in rng.sample(star_users, max(1, int(len(star_users) * rng.uniform(0.2, 0.4)))):
            subs.append(f"({skill_id}, {sql_str(user)}, now() - interval '{rng.randint(1, 90)} days')")
        sql += [
            f"INSERT INTO demo_seed_delta VALUES ('skill', {skill_id}, {downloads});",
            f"UPDATE skill SET download_count = download_count + {downloads} WHERE id = {skill_id};",
            "INSERT INTO skill_version_stats (skill_version_id, skill_id, download_count, updated_at)"
            f" VALUES ({version_id}, {skill_id}, {downloads}, now()) ON CONFLICT (skill_version_id)"
            f" DO UPDATE SET download_count = skill_version_stats.download_count + {downloads}, updated_at = now();",
            f"INSERT INTO demo_seed_delta VALUES ('version', {version_id}, {downloads});",
        ]
    for suite_id in suites:
        installs = rng.randint(3, 35)
        sql += [f"INSERT INTO demo_seed_delta VALUES ('suite', {suite_id}, {installs});",
                f"UPDATE skill_suite SET install_request_count = install_request_count + {installs}"
                f" WHERE id = {suite_id};"]
    sql += [
        "INSERT INTO skill_star (skill_id, user_id, created_at) VALUES " + ",".join(stars)
        + " ON CONFLICT DO NOTHING;",
        "INSERT INTO skill_rating (skill_id, user_id, score, created_at, updated_at, review_status) VALUES "
        + ",".join(ratings) + " ON CONFLICT DO NOTHING;",
        "INSERT INTO skill_subscription (skill_id, user_id, created_at) VALUES " + ",".join(subs)
        + " ON CONFLICT DO NOTHING;",
        refresh_counters_sql(),
        "COMMIT;",
    ]
    if args.dry_run:
        print(f"Stats (dry run, nothing written): would add {total_downloads} downloads;"
              f" {len(stars)} stars, {len(ratings)} ratings, {len(subs)} subscriptions to {len(skills)} skills;"
              f" install requests to {len(suites)} suites.")
        return
    psql(args, "\n".join(sql))
    print(f"Stats: {len(skills)} skills, {len(suites)} suites; {len(stars)} stars, {len(ratings)} ratings,"
          f" {len(subs)} subscriptions from {len(users)} demo users.")


def refresh_counters_sql():
    # Same aggregates the application uses (SkillEngagementProjectionService), for every affected skill.
    return f"""
        WITH affected AS (SELECT id FROM demo_seed_delta WHERE kind = 'skill')
        UPDATE skill s SET
            star_count = (SELECT count(*) FROM skill_star x WHERE x.skill_id = s.id),
            rating_count = (SELECT count(*) FROM skill_rating x WHERE x.skill_id = s.id),
            rating_avg = (SELECT COALESCE(round(avg(score)::numeric, 2), 0) FROM skill_rating x WHERE x.skill_id = s.id),
            subscription_count = (SELECT count(*) FROM skill_subscription x WHERE x.skill_id = s.id)
        WHERE s.id IN (SELECT id FROM affected);"""


def clean_stats(args):
    if psql(args, "SELECT to_regclass('public.demo_seed_delta') IS NOT NULL;", capture=True).strip() != "t":
        print("Stats: nothing to clean.")
        return
    like = sql_str(DEMO_USER_PREFIX + "%")
    psql(args, f"""
        BEGIN;
        DELETE FROM skill_star WHERE user_id LIKE {like};
        DELETE FROM skill_rating WHERE user_id LIKE {like};
        DELETE FROM skill_subscription WHERE user_id LIKE {like};
        UPDATE skill s SET download_count = GREATEST(0, s.download_count - d.amount)
            FROM demo_seed_delta d WHERE d.kind = 'skill' AND d.id = s.id;
        UPDATE skill_version_stats v SET download_count = GREATEST(0, v.download_count - d.amount)
            FROM demo_seed_delta d WHERE d.kind = 'version' AND d.id = v.skill_version_id;
        UPDATE skill_suite st SET install_request_count = GREATEST(0, st.install_request_count - d.amount)
            FROM demo_seed_delta d WHERE d.kind = 'suite' AND d.id = st.id;
        {refresh_counters_sql()}
        DELETE FROM user_account WHERE id LIKE {like};
        DROP TABLE demo_seed_delta;
        COMMIT;
    """)
    print("Stats: demo users, their stars/ratings/subscriptions and added counts removed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["suites", "stats", "all", "clean"])
    parser.add_argument("--api-url", default=f"http://127.0.0.1:{os.environ.get('BACKEND_PORT', '8888')}",
                        help="backend URL (default: http://127.0.0.1:$BACKEND_PORT or 8888)")
    parser.add_argument("--compose-file", default="docker-compose.yml")
    parser.add_argument("--db-user", default="skillhub")
    parser.add_argument("--db-name", default="skillhub")
    parser.add_argument("--seed", type=int, default=20261218, help="random seed, for repeatable numbers")
    parser.add_argument("--dry-run", action="store_true", help="suites/stats/all: show the plan, write nothing")
    parser.add_argument("--archive-suites", action="store_true", help="with clean: also archive the demo Suites")
    args = parser.parse_args()
    if not os.path.exists(args.compose_file):
        fail(f"{args.compose_file} not found: run from the repository root or pass --compose-file")
    if args.command in ("suites", "all"):
        seed_suites(args)
    if args.command in ("stats", "all"):
        seed_stats(args)
    if args.command == "clean":
        clean_stats(args)
        if args.archive_suites:
            archive_suites(args)


if __name__ == "__main__":
    main()
