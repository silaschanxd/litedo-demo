# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Litedo is a cross-platform (iOS / Android) todo/task management and calendar app built with React Native (Expo). The name combines "Lite" + "Todo" — the product targets users who want a minimalist, efficient task manager with integrated calendar views.

The full product requirements are in `Litedo_PRD.md` (Chinese). Refer to it for feature specs, data models, animation details, and milestone planning.

## Tech Stack

- **Framework:** React Native with Expo (managed workflow)
- **Language:** TypeScript
- **Navigation:** Expo Router (file-based routing)
- **State management:** Zustand
- **Local storage:** SQLite via expo-sqlite + Drizzle ORM
- **Notifications:** expo-notifications + expo-alarm
- **UI:** React Native Gesture Handler + Reanimated for animations
- **Calendar:** Custom implementation (month/week/day views)

## Architecture

Feature-first structure under `src/`:

```
src/
  features/
    tasks/       # Task CRUD, subtasks, priorities
    categories/  # Category management
    calendar/    # Month/week/day views
    search/      # Search functionality
    settings/    # App settings
  shared/
    components/  # Reusable UI components
    database/    # Drizzle schema + migrations
    hooks/       # Shared hooks
    stores/      # Zustand stores
    utils/       # Helpers
  app/           # Expo Router pages
```

Three-section vertical layout with no TabBar:
- **Header (~56dp):** Category management, edit mode, "more" menu
- **Content Area (fills remaining):** Category tabs + task list / calendar view (scrollable)
- **Bottom Bar (~64dp):** Persistent search bar + FAB for task creation

Navigation model:
- Calendar accessed via left-swipe overlay (full-screen slide from right, main page shrinks to 70% sidebar)
- Settings, About, Recently Deleted accessed via modal from "more" menu
- No traditional bottom TabBar

Core data models:
- **Task:** UUID, title, note, categoryId, dueDate, priority (high/medium/low/none), isCompleted, repeatRule (iCal RRULE), alarms, tags, subTasks, soft-delete (deletedAt)
- **Category:** UUID, name, color (hex), icon, sortOrder

## Build & Run

```bash
npx expo install            # install dependencies
npx expo start              # start dev server
npx expo run:android        # run on Android
npx expo run:ios            # run on iOS
npx expo test               # run tests
npx expo lint               # lint code
npx drizzle-kit generate    # generate migrations
npx drizzle-kit push        # push schema to DB
```

## Language

The PRD and most product documentation are in Chinese (Simplified). Code, comments, and commit messages should be in English.
