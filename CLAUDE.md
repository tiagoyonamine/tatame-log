# CLAUDE.md

## Contexto global
@~/.claude/CLAUDE.md
@~/.claude/references/voice.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
cd tatame-app && npm run dev

# Type check
cd tatame-app && npx tsc --noEmit

# Build
cd tatame-app && npm run build
```

## Architecture

Single-page React + TypeScript + Vite app with localStorage persistence. No router — one scrollable page with a modal overlay for the training form.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS v3, lucide-react

**State:** `useApp` hook (`src/hooks/useApp.ts`) loads from / saves to `localStorage` under key `tatame-log-v1`. On first load, seeds 36 historical training sessions via `src/utils/seed.ts`.

**Calculation layer:** All metrics live in pure functions in `src/utils/calculations.ts`. The week boundary is Monday–Sunday (ISO). Key functions:

- `getWeekStreak(trainings, minPerWeek)` — consecutive weeks with ≥N trainings; skips the in-progress current week if it hasn't reached minimum yet (so the streak doesn't reset on Monday)
- `getCurrentDegree(totalClasses, belt, rules)` — `floor(total / classesPerDegree[belt])`, capped at `degreesPerBelt[belt]` (both vary per belt)
- `getPurpleBeltProgress(totalClasses, weeklyAvg)` — returns `estimatedEligibleDate = max(classes-completion-date, 2028-03-08)`
- `getWeekStatus(count, goal, min)` → `'ideal' | 'acceptable' | 'risk'`

**Data model** (`src/types/index.ts`):

```typescript
interface Training { id, date (YYYY-MM-DD), type, notes?, weight? }
interface UserProfile { belt, beltStartDate, weeklyGoal, minimumWeekly }
interface AppState { profile, trainings }
```

**Alliance graduation rules encoded** (`GraduationRules` in `src/types/index.ts`, customizable per belt in Settings):
- Classes per degree vary by belt: white 30, blue 65, purple 75, brown 85 — all 4 degrees/belt
- Min stay before advancing: blue→purple 2 years, purple→brown 1.5 years, brown→black 1 year (from `beltStartDate`)

## Component map

| Component | Purpose |
|-----------|---------|
| `App.tsx` | Derives all metrics, renders layout, manages form open/close |
| `StatCard` | Single metric card (label, value, unit, accent color) |
| `WeekStatus` | Day-dot grid (Mon–Sun), status badge, progress bar |
| `Timeline` | Upcoming milestones with estimated dates + progress bar for in-progress degree |
| `TrainingForm` | Bottom-sheet modal for add/edit |
| `TrainingList` | Full history sorted reverse-chronological |

## Seed data

`src/utils/seed.ts` generates 36 fixed training sessions from 2026-03-09 to 2026-06-04 — including two "risk weeks" (Week 4 and Week 7 with 1 training each) to produce a realistic 6-week streak. Do not modify seed structure without rechecking the streak and week-status assertions.
