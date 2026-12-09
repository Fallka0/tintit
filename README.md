# Tintit

Open-source themes for FACEIT. Free, no ads, no tracking.

> Tintit is not affiliated with, endorsed by, or sponsored by FACEIT.

## What's in here

| Path | What |
|---|---|
| `apps/extension` | The browser extension (Chrome + Firefox) built with [WXT](https://wxt.dev) |
| `packages/themes` | Theme schema, validation, presets, shared by the extension and the API |
| `workers/api` | Cloudflare Worker: theme gallery (D1) and a cached FACEIT Data API proxy |
| `apps/web` | Landing page and privacy policy (Cloudflare Workers static assets) |

## How theming works

A theme is **data only**: ten color tokens, a corner radius and an optional font name
(see `packages/themes/src/schema.ts`). The extension turns it into CSS custom
properties (`--tintit-bg`, `--tintit-accent`, …), and `apps/extension/lib/faceit-adapter.ts`
maps those variables onto FACEIT's markup. Gallery themes can never contain raw CSS,
so installing one is safe.

When FACEIT changes its layout, the adapter is the only file that needs fixing.

## Development

Requires Node 24 and pnpm.

```sh
pnpm install
pnpm dev            # extension in Chrome with hot reload
pnpm dev:firefox    # same in Firefox
pnpm test           # theme schema tests
pnpm typecheck
```

API locally:

```sh
cp workers/api/.dev.vars.example workers/api/.dev.vars   # add your FACEIT key
pnpm --filter @tintit/api db:migrate:local
pnpm --filter @tintit/api dev
```

### API

| Method | Path | |
|---|---|---|
| GET | `/v1/health` | |
| GET | `/v1/themes?page=0` | Approved community themes, most installed first |
| GET | `/v1/themes/:id` | One approved theme |
| POST | `/v1/themes` | Submit a theme (stored as `pending`) |
| POST | `/v1/themes/:id/install` | Count an install |
| POST | `/v1/themes/:id/status` | Approve/reject (`Authorization: Bearer $ADMIN_TOKEN`) |
| GET | `/v1/faceit/players/:nickname` | Cached FACEIT player lookup |

## Deploying

Pushes to `main` deploy the Worker and site via `.github/workflows/deploy.yml` once
the repo has the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets and the
`CLOUDFLARE_DEPLOY=true` variable.

## Contributing

Themes, adapter fixes and features are welcome. Open an issue first for anything big.

## License

MIT
