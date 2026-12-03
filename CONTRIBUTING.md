# Contributing to SKANDA

Thanks for helping improve SKANDA. This guide covers how to set up, what a good change looks like, and how it gets reviewed.

## Ground rules

- Be kind and constructive. Everyone here follows the [Code of Conduct](CODE_OF_CONDUCT.md).
- Report security problems privately, never in a public issue. See [SECURITY.md](SECURITY.md).
- SKANDA is for defensive, educational and authorised use. Changes that add scanning or collection against systems the user does not own or control will not be merged unless they sit behind authentication and an explicit opt-in.

## Set up

```bash
git clone https://github.com/shreyashsinghegi2-oss/skanda.git
cd skanda
npm ci
cp .env.example .env.local   # every key is optional
npm run dev
```

Requires Node.js 22.

## Making a change

1. Open an issue first for anything larger than a small fix, so the approach can be agreed before you build it.
2. Branch from `main`: `feature/<short-name>` or `fix/<short-name>`.
3. Keep one goal per pull request.
4. Before you push, run:
   ```bash
   npx tsc --noEmit
   npm test
   npx eslint <the files you changed>
   npm run build
   ```
   Full-repo `npm run lint` needs a lot of memory; linting the files you changed is enough.
5. Fill in the pull request template, including how you tested it.

## Standards

- **TypeScript strict.** No new `any` without a comment saying why.
- **Tests.** Every new API route gets vitest tests. Tests that call real services go behind `RUN_LIVE_TESTS` so the normal suite stays offline and fast.
- **Data honesty.** Label curated, delayed, estimated or approximate data as such in the API response and the UI. If a source is unreliable, say so; never fake data to fill a gap.
- **Failure handling.** When an upstream fails, return a non-2xx status with an `error` key. The UI must keep working.
- **Upstream etiquette.** Cache responses, share in-flight requests, back off on 429 and honour `Retry-After`. Prefer free, keyless sources.
- **Secrets.** Never commit keys. Add every new variable to `.env.example` and `DOCKER.md` with what it unlocks and where to get it. Keys a reader brings (such as AI keys) stay in their browser and are sent per request, never stored on the server.
- **Performance.** Map data is drawn with WebGL layers, not DOM markers, and is loaded for the current view.
- **Paid services or large dependencies** need agreement in an issue first.

## Commit messages

Use a short imperative summary line ("Add India earthquake layer"), then a body explaining what changed and why.

## Review

A maintainer reviews every pull request. CI (type check, tests and a dependency audit) must pass before merge.
