# AGENTS.md - BeyHub Coding Agent Guidelines

## Project Overview

BeyHub is a React 19 + TypeScript SPA built with Vite for comparing Beyblade stats.

- **Runtime**: Bun
- **Framework**: React 19 + Vite 7
- **Styling**: Tailwind CSS 4 + shadcn/ui (new-york style)
- **Validation**: Zod
- **Linting/Formatting**: Biome
- **Testing**: Bun / Vitest for unit and asset checks, Playwright for browser tests, Bombadil for discovery

## Build/Lint/Test Commands

```bash
bun run dev              # Start Vite dev server
bun run build            # TypeScript check + Vite production build
bun run build:check      # TypeScript project references (app, tools, browser tests)
bun run lint             # Run Biome on the TypeScript sources and configs
bun run format           # Format code with Biome
bun run check            # Biome check with auto-fix (pre-commit hook)

# Testing
bun test                 # Unit, catalogue and model tests (no browser)
bun run browser:install  # Install Playwright Chromium once
bun run test:browser     # Full browser suite, or append catalogue.pw.ts to skip WebGL
bun run test:properties  # Bombadil discovery (default 1m, or append a duration like 30s)
bun run model:build      # Offline GLB rebuild; append catalogue IDs to limit it
bun test --watch         # Watch mode
bun test --coverage      # Coverage report
bun test src/utils/__tests__/calculations.test.ts  # Single file
bun test -t "calculateTotalStats"                  # Pattern match

# Release (CI only)
bun run release          # Run release-it (automated via GitHub Actions)
```

## Project Structure

```
src/
├── components/
│   ├── common/          # Shared search, card header, badges, details and stats
│   ├── comparison/      # Compare cards and win probability
│   ├── preview/         # Shared 3D viewer and assembly of the selected parts
│   ├── compose/         # Compose page feature components (SelectableBeybladeCard, etc.)
│   ├── error/           # React Router error fallback
│   ├── layout/          # Shared layout, navigation, footer and theme toggle
│   └── ui/              # shadcn/ui components (do not modify)
├── constants/           # Shared constants (beyblade.constants.ts, strategy.constants.ts)
├── hooks/               # Custom React hooks (useTheme)
├── lib/                 # Utility functions (cn helper)
├── pages/               # Route components and shared catalogue loader
├── schemas/             # Zod validation schemas
├── types/               # TypeScript type definitions
├── utils/               # Business logic functions
│   └── __tests__/       # Unit tests colocated with utils (including fixtures.ts)
├── App.tsx              # Root component with routing
└── main.tsx             # Entry point
```

The static catalogue lives in `public/data/beyblades.json`. Omit `model` for stats-only entries. Both pages use the shared viewer; missing models must not block calculations. See [README.md](README.md) for extension points and [docs/models.md](docs/models.md) for 3D inputs and verification. The calculator keeps the first selected source on ties; do not change ranking rules as a side effect of refactoring.

## Git Workflow

### Branch Structure

| Branch | Purpose |
|--------|---------|
| `main` | Stable, production-ready code. Deployed automatically by Vercel. |
| `develop` | Integration branch for ongoing development. **Default branch.** |
| `<type>/<description>` | Feature/fix branches created from `develop` |

### Branch Naming Convention

Use conventional commit types as branch prefixes:

```
feat/add-dark-mode
fix/search-not-working
docs/update-readme
refactor/extract-utils
chore/update-dependencies
```

### Branch Rules for Agents

- **NEVER commit directly to `main` or `develop`**
- Always create a feature branch from `develop` following the naming convention: `<type>/<description>`
- Push the branch and create a PR targeting `develop`
- Even for small changes like config files, follow the full PR flow

### GitHub CLI (`gh`) Authentication

Before creating PRs, issues, or any GitHub operations:

1. **Verify active account**: Run `gh auth status`
2. **Ensure `andreafspeziale` is active** for this repository
3. If wrong account is active, switch: `gh auth switch --user andreafspeziale`

### Starting a New Task

Before starting any new feature, fix, or task:

1. **Check for uncommitted changes**: Run `git status` to ensure working directory is clean
   - If there are uncommitted changes, ask the user for clarification before proceeding
2. **Switch to develop**: `git checkout develop`
3. **Pull latest changes with rebase and prune**: `git pull --rebase && git fetch --prune`
4. **Create feature branch**: `git checkout -b <type>/<description>`
5. Proceed with the task

### Development Flow

1. Create a new branch from `develop`: `git checkout -b feat/my-feature`
2. Develop and commit following conventional commits
3. Push to remote: `git push -u origin <branch-name>`
4. Create PR using GitHub CLI: `gh pr create --title "type: description" --body "..."`
5. CI runs automatically (lint, types, tests)
6. Merge when CI passes

### Commit Convention

Format: `type(scope): description`

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`, `build`, `revert`

**Rules**: Type/scope lowercase, subject not empty, no trailing period, max 100 chars

```
feat(comparison): add win probability calculation
fix(search): correct fuzzy matching logic
```

### Pre-commit Hooks

- `pre-commit`: Runs `bun run check` (Biome check with auto-fix)
- `commit-msg`: Runs commitlint to validate commit message

Always run `bun run check` before committing.

### Release Flow

1. Create a PR from `develop` to `main`
2. CI runs automatically
3. Use a merge commit after `test` passes. Squashing a release would lose the feature commits that determine the next version.
4. After `Test` passes on the push to `main`, `Release` tags the tested commit and publishes [GitHub release notes](https://github.com/andreafspeziale/beyhub/releases). Versions come from Git tags and conventional commits, not `package.json`. Never push a release commit or rebase the protected branches.
5. Vercel deploys `main` independently.

## Code Style Guidelines

### Formatting (Biome enforced)

- Single quotes, semicolons required
- 2-space indentation, 100 char line width
- Trailing commas, arrow parentheses always
- LF line endings

### Import Order & Path Aliases

Use `@/` to reference the `src/` directory. Import order:

1. External packages first
2. Aliased imports (`@/`) second
3. Relative imports last
4. Use `type` keyword for type-only imports

```typescript
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';
import type { Beyblade } from '@/types/beyblade';
import { calculateTotalStats } from '../calculations';
```

### Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Components | PascalCase | `BeybladeCard` |
| Component files | PascalCase.tsx | `BeybladeCard.tsx` |
| Utility files | camelCase.ts | `calculations.ts` |
| Hooks | use prefix | `useTheme` |
| Schemas | Schema suffix | `BeybladeSchema` |
| Types/Interfaces | PascalCase | `Beyblade`, `TotalStats` |
| Props interfaces | Props suffix | `BeybladeCardProps` |

### TypeScript Guidelines

- Strict mode enabled, no implicit any
- `noExplicitAny: "error"` - never use `any`
- All unused variables/parameters are errors
- Use Zod schemas for runtime validation alongside TypeScript types
- Define interfaces above the component

```typescript
interface BeybladeCardProps {
  beyblade: Beyblade;
  opponent?: Beyblade;
  onRemove: () => void;
}

export function BeybladeCard({ beyblade, opponent, onRemove }: BeybladeCardProps) {
  // ...
}
```

### Component Patterns

- Functional components with hooks
- Multiple related components can share a file
- Named exports preferred (except App.tsx)
- Use shadcn/ui components from `@/components/ui/`

### Error Handling

1. React Router error boundaries for route and rendering failures
2. Zod `parse` for validation at a throwing boundary or `safeParse` for local handling
3. `instanceof Error` check for error messages
4. Console logging in development

```typescript
const result = Schema.safeParse(data);
if (!result.success) {
  console.error('Validation errors:', result.error.issues);
  throw new Error('Invalid data format');
}
// In catch blocks:
const message = err instanceof Error ? err.message : 'Unknown error';
```

### Testing

- Unit tests in `__tests__` directories alongside source; browser flows in `tests/browser/*.pw.ts`
- Keep the `Test` workflow and its `test` job stable. Smoke tests run on every PR; WebGL runs on relevant changes. The main release listens to `Test`.
- Bombadil is an advisory step in `Test`, not a merge or release gate. Keep UI properties in `tests/properties/catalogue.ts`, not production code. Convert confirmed failures into deterministic regressions; a green rerun is not a fix.
- Use `describe`/`it` blocks from Vitest
- Use shared mock factories from `fixtures.ts`
- Naming: `<source-file>.test.ts`

```typescript
import { describe, expect, it } from 'vitest';
import { createMockBeyblade } from './fixtures';

describe('calculateTotalStats', () => {
  it('correctly calculates total attack', () => {
    expect(calculateTotalStats(createMockBeyblade()).attack).toBe(80);
  });
});
```

## Exports and Dependencies Hygiene

### Unused Exports

Biome cannot detect unused exports across files (it's a single-file linter). To keep the codebase clean:

- **Only export what is consumed** - avoid speculative exports "just in case"
- **Internal helpers should not be exported** - if a function/schema/type is only used within the same file or module, keep it private (no `export` keyword)
- **Exception: `src/components/ui/`** - shadcn/ui components export many symbols by design for library flexibility; these are acceptable

```typescript
// Good: internal schema, only export the composed one
const PartSchema = z.object({ ... });
export const WholeSchema = z.object({ part: PartSchema });

// Bad: exporting internal schemas that are never imported elsewhere
export const PartSchema = z.object({ ... });
export const WholeSchema = z.object({ part: PartSchema });
```

### Unused Dependencies

- **Only add dependencies that are actually used** in code
- **Peer dependencies** (like `@testing-library/dom` for `@testing-library/react`) should be added only if the parent package is used
- **devDependencies** used only by scripts (e.g., coverage tools) must still be listed explicitly


## Styling Patterns

### Conditional Classes

Always use the `cn()` utility from `@/lib/utils` for conditional class composition:

```typescript
className={cn(
  'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
  isActive
    ? 'bg-primary text-primary-foreground'
    : 'text-muted-foreground hover:text-foreground'
)}
```

### Constants

Shared part metadata and strategy labels live in `src/constants/`. `TypeBadge` owns type icons and colors.

### Common Components

Reuse `BeybladeSearch`, `BeybladeHeader`, `CardDetails` and the stats displays in `src/components/common/`. Neither page should import components from the other feature.
