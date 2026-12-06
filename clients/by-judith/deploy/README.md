# Hetzner dev deployment

This is an isolated online test shop, not the legacy shop or production cutover.
Target: CAX11 / ARM64, Docker Compose, Postgres, Redis, Medusa, Next.js and the existing Nginx Proxy Manager.
Images build in GitHub Actions; the server only pulls and runs them. All backend
plugins and admin extensions are included. Use test provider accounts only.

## One-time server setup

Server: `95.217.222.10`, SSH user `root`. The owner confirmed the old Medusa was a dev instance and authorized removal. Nginx Proxy Manager is retained. SSH key used locally:
`~/.ssh/id_ed25519-htzr`; proxy network: `npm_network`. The owner selected `vewao.link` on 2026-09-16:
API `judith-api-dev.vewao.link`, storefront `judith-dev.vewao.link`.
Do not reuse api.by-judith.com.
Do not run installation commands against a server hosting unknown applications.
Use an existing Docker Engine + Compose v2 installation or the official Docker
instructions for the server's OS. DNS A records for two dev subdomains must point
to this server. Only SSH and TCP 80/443 need inbound access; databases have no
published ports. Use Nginx Proxy Manager for HTTPS certificates. Do not install another proxy
or bind additional services to host ports 80/443.

Create `/opt/by-judith-dev`, owned by the deployment user. That user needs Docker
access (equivalent to root on this host). Install:

- This directory's `compose.yaml`.
- `vewao-platform/deploy/deploy.sh` as executable `deploy.sh`.
- `.env.template` as `.env`, `platform.env.template` as `platform.env`, and
  `images.env.template` as `images.env`; chmod all three to 600.

Set actual domains, the existing NPM Docker network name, and a random **hex**
Postgres password in `.env`. The API and storefront join the proxy network with
unique aliases; Postgres and Redis stay on the new stack's private network. Generate
separate JWT and cookie secrets in `platform.env`. Dummy provider values allow
boot only, not successful payments, labels or email. Compose supplies internal
DB/Redis URLs and public CORS origins. Keep these env files on the server only.
Compose also sets the public URL used for uploaded product images.

Authenticate the deployment user to GHCR using `docker login ghcr.io` with a
read-only packages token that can read both private repositories' images. This
credential stays on the server; GitHub Actions uses GITHUB_TOKEN for publishing.

## GitHub configuration

Create a `dev` environment in **both** repositories. For automatic deployment,
do not require manual reviewers; restrict deployment branches to `main`.

Environment variables:

| Variable | Value |
| --- | --- |
| DEPLOY_HOST | SSH hostname or IPv4 address |
| DEPLOY_USER | Deployment user, port 22 |
| MEDUSA_PUBLIC_URL | Clients repo only: `https://judith-api-dev.vewao.link` |
| STOREFRONT_URL | Clients repo only: `https://judith-dev.vewao.link` |
| MEDUSA_PUBLISHABLE_KEY | Clients repo only: key created in this dev backend |
| GA_MEASUREMENT_ID | Clients repo only, optional: GA4 measurement ID (`G-…`). Set it only for the environment that should measure; empty means no analytics and no cookie banner |

Environment secrets in both repos:

- `DEPLOY_SSH_KEY`: dedicated key authorized for the deployment user.
- `DEPLOY_KNOWN_HOSTS`: verified SSH host key line; obtain/verify its fingerprint
  through the Hetzner console. Do not blindly trust ssh-keyscan during deployment.

Repository variable `DEPLOY_ENABLED=true` enables deployment after `main` passes.
Leave unset during initial bootstrap. The storefront's CI runs on pushes to
`main` only, not on pull requests: the full suite runs locally before a
release (owner, 2026-11-25), so `main` has no required PR checks.
Both repositories are now configured and deploying; see the 2026-09-24 record below.

## First boot (resolves the publishable-key dependency)

1. Push platform changes to main. CI publishes the ARM64 platform image to GHCR.
   Copy its immutable `ghcr.io/kumbalek/vewao-platform@sha256:...` reference into
   `PLATFORM_IMAGE` in `images.env`. Temporarily use that same valid reference for
   `STOREFRONT_IMAGE`; do **not** start storefront yet.
2. In `/opt/by-judith-dev`, run:

   ```sh
   docker compose --env-file .env --env-file images.env up -d --wait postgres redis
   docker compose --env-file .env --env-file images.env run --rm platform node ../../node_modules/@medusajs/cli/cli.js db:migrate
   docker compose --env-file .env --env-file images.env up -d --wait platform
   docker compose --env-file .env --env-file images.env exec platform node ../../node_modules/@medusajs/cli/cli.js user -e YOUR_EMAIL -p YOUR_LOCAL_DEV_PASSWORD
   ```

3. Add two **new** proxy hosts in NPM, without editing the old shop's hosts:
   API domain → `http://by-judith-dev-api:9000` (WebSocket support enabled),
   storefront domain → `http://by-judith-dev-storefront:8000`. Enable HTTPS.
   Open `https://dev-api.your-domain/app`. In admin configure the Czech/CZK region,
   sales channel, and publishable API key linked to that channel. This instance
   runs NODE_ENV=production: the localhost-only seed intentionally refuses to run.
4. Put that publishable key and public URLs into the clients repo's `dev`
   environment variables. Push the clients changes; CI tests and publishes its
   image. Put that immutable digest into `STOREFRONT_IMAGE` and start storefront:

   ```sh
   docker compose --env-file .env --env-file images.env up -d --wait storefront
   ```

5. Verify admin login and storefront in a browser, then set repository variable
   `DEPLOY_ENABLED=true` in both repos. Subsequent successful main builds deploy
   automatically. Changes to server Compose/NPM/env files remain an explicit
   manual operation; application images deploy automatically.

## Site mode: the e-shop alone (vewao-clients#47)

`SITE_MODE=shop` in `storefront.env` makes the storefront the temporary
production site:
- the home page is the e-shop's front page;
- the header keeps the shop, account, cart and the CZ/SK delivery switch;
- the clinic's pages (landing, procedures, Ceník, Magazín, Novinky, O nás, CMS
  pages) return 404 and are not linked.

Leave it empty for the full site. It is read at request time, so switching
needs only `docker compose … up -d storefront`, no new image.

## Content CMS (Payload inside the storefront, D22)

The storefront serves the Payload admin at `https://<shop>/admin` and keeps
content in its own `cms` database on the stack's Postgres. One-time setup
before deploying a storefront image that contains it (vewao-clients#31):

1. Create the database:
   `docker compose --env-file .env --env-file images.env exec postgres createdb -U medusa cms`
2. Copy `storefront.env.template` to `storefront.env` (chmod 600). Set a random
   `PAYLOAD_SECRET` (e.g. `openssl rand -hex 32`) and the initial admin's
   e-mail and a strong password.
3. Deploy the storefront as usual, then open `/admin` once. Payload starts on
   the first request that uses it: it applies the committed CMS migrations and
   creates the initial admin while the CMS has no users.
4. Sign in at `/admin`, then remove `CMS_INITIAL_ADMIN_*` from
   `storefront.env`. Without them, a CMS with no users lets whoever opens
   `/admin` first create the admin.

CMS images and videos go to S3 when `CMS_S3_*` is set, otherwise to the
`cms-media` volume (videos in its `videos/` folder), which needs the same separate backup as `uploads`. Changing `PAYLOAD_SECRET`
signs everyone out and breaks shared preview links.

Cloudflare must not cache the CMS videos (vewao-clients#139). Safari, and so
every iPhone, plays a video only through byte-range requests. Payload answers
them with `206`, but Next 16 sends its files without a `Content-Length`. So
Cloudflare, which caches `.mp4` by default, cannot cut ranges out of its copy and
answers each one with the whole file (`200`), and Safari refuses to play it.
With the cache bypassed, Cloudflare forwards the `Range` header and passes
Payload's `206` back. On each zone (`vewao.link` for dev, `by-judith.com` for
production), go to Caching → Cache Rules → Create rule:

- expression `(starts_with(http.request.uri.path, "/api/videos/file/"))`
- Cache eligibility: Bypass cache

To check: `curl -sI -r 0-1 https://<shop>/api/videos/file/<file>.mp4` returns
`206`, with `cf-cache-status` BYPASS or DYNAMIC.

Backups:
- `deploy.sh` dumps Postgres before *backend* migrations.
- The CMS migrates itself on its first request after a deploy, so its `cms` database is
  covered by the server's regular backups but gets no pre-deploy dump.
- Take one manually before a storefront deploy that changes the CMS schema
  (`src/cms/migrations`), until `deploy.sh` does it.

Memory: the storefront limit rose from 768 MB to 1 GB for Payload. With
Postgres 768 MB, Redis 256 MB and Medusa 1792 MB the limits total about 3.8 GB
on the 4 GB CAX11. Check `docker stats` after the first CMS deploy.

## Deployment and recovery

Both workflows invoke the same server script with a component and image digest.
A server file lock serializes changes across repositories. The script pulls the
image, saves a PostgreSQL custom-format dump before backend migrations, runs
migrations explicitly, then waits for the component's health check. Successful
image pairs are recorded in `releases/`; previous pairs are preserved. Failure
fails the GitHub job and does not mark the new pair successful. A failed health
check may leave the candidate container running: inspect logs before retrying.

For application rollback, inspect the prior file in `releases/`, then call
`./deploy.sh platform OLD_DIGEST` or `./deploy.sh storefront OLD_DIGEST` after
checking schema compatibility. The script never automatically restores a database.
A migration rollback is not an image rollback. Backups remain under `backups/`;
copy them off-server and test pg_restore into an isolated database before importing
valuable data. Uploaded files are in the `uploads` volume and need separate backup
(dev only). Production stores media in the legacy shop's S3 bucket, reused so
migrated image URLs keep working: set the `S3_*` values in `platform.env`
(vewao-platform#18). The storefront already allows that bucket's public host
(`vewao.stream`) for image optimisation.
Do not delete volumes or backup history as part of deployment.

The CAX11 has limited RAM/disk. Memory limits leave room for the OS, and builds run
elsewhere. Monitor `docker stats` and free disk; configure Docker log rotation and
remove unused images deliberately while retaining rollback revisions.

The storefront itself sends `X-Robots-Tag: noindex, nofollow` on every response
unless its runtime environment sets `ALLOW_INDEXING=true`; set that only for
production. Its `robots.txt` deliberately allows crawling so crawlers can see the
header. On 2026-09-24 no `X-Robots-Tag` reached the origin response from either
NPM dev host, despite the Advanced-configuration step formerly listed here, so do
not rely on NPM for it; the API host currently sends none. This prevents indexing
by compliant crawlers; it is not access control. Use synthetic test data. HTTPS, authenticated
admin, provider sandbox setup, checkout success/failure and callback URLs must be
verified on the actual domains before real provider testing.

## Dev monitoring

The isolated Grafana Alloy collector and its runbook are in
[`monitoring/`](monitoring/README.md). It is a separate Compose project, publishes
no host ports and must not be folded into the application deployment. It was
installed on 2026-09-23 and now provides host metrics, internal probes, scoped
application logs and required-container state to Grafana Cloud. External checks
and alert notifications are intentionally deferred for dev; the production work
is tracked in [vewao-clients#13](https://github.com/kumbalek/vewao-clients/issues/13).

## Recorded preparation — 2026-09-15

Files installed at `/opt/by-judith-dev` on 95.217.222.10; no new services started.
Existing NPM route: `api.by-judith.com` → `medusa_backend:9000`. The owner subsequently confirmed this was an old dev instance and authorized
removal. The new dev API must use a separate domain, not this hostname. Existing stack directory: `/root/bbc-ng-docker`.

Recovery bundle: `/root/vewao-backups/legacy-20260915T133227Z` contains a custom
Postgres dump, old Compose/NPM configuration archive and container inspection.
A temporary database restore passed with 129 public tables. The active old image
`ghcr.io/kumbalek/bbc-ng-prod:v1.17.0` and all database volumes remain. Unused
v1.16.0, v1.13.0 and v1.12.0 images were removed, leaving 22 GB free.

Both ARM64 release images built locally. Platform migration/production startup
and health/admin endpoints passed. Standalone storefront startup passed, as did
its typecheck, lint, five unit tests and six Playwright tests. Deployment script
failure-path tests passed. No commits were pushed, no GitHub secrets were set,
and no remote pipeline or new HTTPS dev host has been activated yet.

## Bootstrap progress — 2026-09-16

The isolated platform, Postgres and Redis are running healthy. Migrations and
Czech/CZK region, sales channel and publishable-key seed succeeded. The seed was
run as a one-shot process with NODE_ENV=development; the service runs production.
Old Medusa backend/worker and their database/cache containers were removed with
owner authorization; their volumes and the recovery bundle remain. NPM remains
in place. New proxy IDs 2 and 3 route the API and storefront aliases respectively.
The API health check through NPM with its new Host header returns HTTP 200.
Both DNS-only A records now resolve to the server. HTTPS issuance failed because
Let’s Encrypt and an external curl both timed out connecting to port 80. NPM
listens on 80/443, UFW permits both and Docker forwarding permits NPM traffic;
the owner has been asked to check the attached Hetzner Cloud firewall. HTTP proxy
configuration was restored after the failed challenge. GitHub setup remains pending.

The storefront is running with the actual dev URLs and publishable key baked in;
its homepage returns HTTP 200 through NPM after the initial cache-cookie redirect.
Remote bootstrap image IDs:
- Platform: `sha256:128f5422b0b1247c65cf82c6fbe882af7990020b19e843d84387dd53f0c6fef8`
- Storefront: `sha256:a7f7a3a5c829e90bec1f84cf08589f95e02d86ebd596c73b8e073f248df735ab`
The bootstrap uses locally built ARM64 images, not published GitHub revisions.

### HTTPS issued — 2026-09-16

After port 80 was allowed publicly, NPM issued certificate ID 3 for both dev
domains (expires 2026-12-15, registered for NPM renewal). HTTPS redirects are
enabled. API health, admin HTML and storefront homepage each returned HTTP 200
with normal certificate verification through NPM on the server. Port 443 remains
restricted to Cloudflare ranges; the owner must enable proxying for both DNS
records and Full (strict) SSL before external HTTPS verification. Remove the
temporary public port-80 allowance only after verifying the proxied routes and
HTTP challenge reachability for renewal. GitHub activation remains pending.

### Cloudflare verification — 2026-09-16

Both proxied HTTPS domains passed external checks: API health, admin HTML and
storefront homepage returned HTTP 200 with Cloudflare response headers. Both
HTTP ACME challenge paths served a temporary probe successfully through Cloudflare;
the probe was removed. The temporary public port-80 firewall allowance can now
be removed, retaining Cloudflare source ranges on ports 80/443. Keep SSL mode
Full (strict); this dashboard setting was not independently inspected. Admin
account setup and GitHub CI/CD activation remain pending.

### Automatic deployment verified — 2026-09-24

The owner activated GitHub Actions deployment for both repositories. GitHub
settings and run history were not inspected in this check; the server records
confirm the result. `releases/` shows successful script deployments on
2026-09-18 of storefront `sha256:5b1809b84dc1…` (09:06Z) and platform
`sha256:d10582a3e620…` (13:18Z), replacing the local bootstrap images. An
earlier attempt at 08:33Z saved the previous pair but recorded no success.
All four services were healthy and running exactly the `images.env` digests.
The installed `deploy.sh`, `compose.yaml` and monitoring configuration were
byte-identical to their repository versions. Release records contain digests
only; map a digest to its commit through the GitHub run that published it.
Admin account setup was not re-verified.
