# Agent guide

Daily public-tech demos live in this monorepo. Each demo is one self-contained app.

## Where a demo lives

- Put each demo in its own folder: `apps/<kebab-slug>/`.
- From that folder, `bun install && bun run dev` starts the app.
- Follow `skills/project-planning/SKILL.md` and keep the plan at `apps/<kebab-slug>/PLAN.md`.

## What a cloud agent may change

An agent building a demo only adds or modifies files inside `apps/<kebab-slug>/`.

- Leave every other app untouched.
- Open the pull request in this repository. Do not create a new GitHub repository.

## How to start an app

1. Start from an official scaffold with `bunx create-*`. Do not hand-roll the project skeleton.
2. Before `bun install`, write `bunfig.toml` in the app folder:

```toml
[install]
minimumReleaseAge = 259200
```

If the scaffold overwrites this file, restore it before installing.

3. Use `shadcn/ui` for UI. Initialize the minimalist preset and add components on demand.

## Validation

Required on every demo pull request: attach both of these artifacts of the running app.

- At least one screenshot.
- At least one video.

## Cloudflare preview deploys

Previews use one Cloudflare Pages project, with a path per `apps/<slug>/`. When that deploy is configured, the repository needs the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
