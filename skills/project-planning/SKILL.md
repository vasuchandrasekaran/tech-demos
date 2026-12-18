---
name: project-planning
description: >-
  Use when starting a new project, scoping an idea, choosing a stack, or
  producing an MVP implementation plan — an opinionated Bun/shadcn planning
  skill.
---

# Project planning

Turn a fresh project idea into a focused, single-user MVP-first plan that favors prebuilt solutions and opinionated frameworks over custom complexity.

Write the plan to `apps/<kebab-slug>/PLAN.md` and keep it current.

## Workflow

1. Clarify the goal in one sentence and define the single-user MVP boundary: what ships in the first cut, and what is explicitly out.
2. Decompose the goal into a small set of manageable tasks. Group by user-visible outcome, not by layer.
3. Research frameworks and libraries in parallel, one question per candidate. Prefer prebuilt solutions unless a clear constraint rules them out. Each result is a recommendation plus the main tradeoff.
4. Start from an official scaffold via `bunx create-*` (`bunx create-next-app`, `bunx create-vite`, `bunx create-t3-app`, `bunx create-tanstack`, `bunx create-expo`). Do not hand-roll the project skeleton.
5. Before any `bun install`, create or preserve `bunfig.toml`:

   ```toml
   [install]
   minimumReleaseAge = 259200
   ```

   Prefer scaffold flags that skip the initial install, then run `bun install`. If a scaffold removes this file, restore it first.

6. Pick one opinionated framework (for example Next.js or TanStack Start) when it improves organization and removes wiring decisions. Skip framework-grade tooling for a one-screen utility. Ask which framework to use when the choice is unclear.
7. Initialize `shadcn/ui` with `bunx shadcn@latest init` and choose the minimalist preset. Prefer blocks. Add components on demand with `bunx shadcn@latest add <component>`.
8. Lay out components and services by feature or domain before writing feature code.
9. Keep the testing surface and git hooks minimal. Test critical logic and infrastructure only. Hooks cover formatting and fast static checks.
10. Write a short, falsifiable plan: Goal, Single-user MVP and explicit outs, Outcome-oriented task list, Stack with a one-line rationale each, Deferred items and why.

## Planning rules

- Build for one user first.
- Use Bun as the runtime, package manager, and script runner.
- Start every new project from an official scaffold via `bunx create-*`.
- Every Bun project includes a root `bunfig.toml` with `minimumReleaseAge = 259200` under `[install]` before `bun install` or `bun add`.
- For UI, default to `shadcn/ui` with the minimalist preset. Add components as needed.
- Prefer prebuilt over bespoke.
- Choose boring, well-documented defaults.
- Cut features before cutting clarity.
- Pick one opinionated framework per project.
- Organize by feature or domain, not by file type, once there is more than one screen.
- Write tests for critical logic and infrastructure only.
- Use git hooks for formatting and fast static checks only.
- Defer anything not on the path to a working MVP.
- Re-evaluate the plan once the first end-to-end slice runs.

## Subagent use

- Launch independent research subagents in parallel: one per framework or library question.
- Give each a self-contained brief: problem, constraints, what a good answer looks like, and a length cap.
- Ask for a recommendation plus the main tradeoff, not a survey.
- Make the final stack decision yourself.

## Plan shape

A good plan is short, opinionated, and falsifiable:

- Goal, in one sentence
- Single-user MVP and explicit outs
- Outcome-oriented task list (vertical slices)
- Stack, with a one-line rationale each
- Deferred items and why
