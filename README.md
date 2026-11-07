# Tick Tracker ⏱️✨

> **A minimalist, privacy-first, aesthetic habit tracker built with React 19, TypeScript, and Vite.**
> Features multi-frequency stamps, temporary time-bounded habits, dynamic streak calculations, procedural Web Audio effects, and local JSON backup/restore.

[![React 19](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Offline First](https://img.shields.io/badge/Storage-100%25%20Local-orange.svg)](#privacy--storage)

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
  - [Habit Management & Multi-Frequency](#1-habit-management--multi-frequency)
  - [Temporary / Time-Bounded Habits](#2-temporary--time-bounded-habits)
  - [Calendar Views & Visualizations](#3-calendar-views--visualizations)
  - [Streaks & Statistics Engine](#4-streaks--statistics-engine)
  - [Tactile Sound Synthesis (Web Audio API)](#5-tactile-sound-synthesis-web-audio-api)
  - [Data Backup & Smart Restore](#6-data-backup--smart-restore)
  - [Glassmorphic UI & Dark/Light Themes](#7-glassmorphic-ui--darklight-themes)
- [Tech Stack](#-tech-stack)
- [Project Architecture](#-project-architecture)
- [Data Model & Schema](#-data-model--schema)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Development Server](#development-server)
  - [Production Build](#production-build)
- [JSON Backup Format Example](#-json-backup-format-example)
- [Author & License](#-author--license)

---

## 🌟 Overview

**Tick Tracker** is designed for individuals who value simplicity, visual clarity, and ownership of their personal data. Unlike cloud-locked habit trackers that require subscription plans and external accounts, Tick Tracker operates **100% offline in your browser's local storage**.

It combines modern UI design principles (glassmorphism, subtle gradients, fluid micro-interactions) with rich habit metrics, multiple calendar layouts (Weekly, Monthly, and Annual Heatmap), and customizable stamps.

---

## ✨ Key Features

### 1. Habit Management & Multi-Frequency
- **Flexible Daily Frequency**: Track habits that occur once, twice, or three times per day (e.g., drinking water, taking vitamins, brushing teeth, workout sessions).
- **11 Vibrant Colors**: Choose from `blue`, `cyan`, `teal`, `emerald`, `lime`, `purple`, `indigo`, `pink`, `rose`, `orange`, and `amber`.
- **30 Handcrafted Icons**: Check, star, heart, flame, smile, sun, moon, book, coffee, dumbbell, music, pencil, run, bicycle, brain, target, shield, sparkles, and more.
- **Detailed Descriptions**: Include helpful reminders, dosages, or instructions for each habit.

### 2. Temporary / Time-Bounded Habits
- **Configurable Period**: Mark any habit as a limited-time goal with a predefined `startDate` and `endDate`.
- **Use Cases**: Medication prescriptions, 14-day detoxes, 30-day fitness challenges, study sprints.
- **Automatic Lifecycle**: 
  - Disabled and visually muted outside of the active date window.
  - Automatically moves to a collapsible **"Completed / History"** section in the sidebar once the period ends.
  - Prevents accidental logging on days when the habit was not active.

### 3. Calendar Views & Visualizations
- **Dashboard (Overview)**:
  - **Today's Progress Cards**: Click to toggle habits instantly or jump into habit details.
  - **Quick Stats Bar**: Total habits active today, stamps completed vs. expected, and overall progress percentage.
  - **Perfect Days Tracker**: Tracks consecutive days where every active habit was 100% completed.
- **Weekly View**:
  - 7-day card layout with intuitive previous/next week navigation.
  - Quick multi-stamp pad toggles.
  - Day-by-day note logging.
- **Monthly Planner**:
  - Standard European/ISO layout starting on **Monday**.
  - Habit stamps preview directly inside calendar cells.
  - **Instant Tooltips**: Hover over stamp icons to immediately inspect the habit name without browser hover latency.
  - **Perfect Day Ribbon**: Displays an elegant corner ribbon with a golden star on days where all active habits were fulfilled.
  - **Interactive Day Popover**: Click any day cell to open a detailed stamp inspector modal.
- **Yearly Contribution Heatmap**:
  - GitHub-style annual matrix for each habit.
  - Color intensity corresponds to completion levels (0% to 100%).

### 4. Streaks & Statistics Engine
- **Accurate Current Streak**: Dynamic calculation taking into account whether today is already completed or if yesterday kept the streak alive.
- **Historical Back-fill Resilience**: Automatically identifies the earliest stamped date (even if backfilled prior to the habit creation date) to accurately determine `maxStreak` and `expectedStamps`.
- **Time-Window Aware**: For temporary habits, streak boundaries and completion rates are strictly calculated within their start and end dates.
- **Completion Percentage**: Real-time ratio of recorded stamps versus expected stamps over the lifetime of the habit.

### 5. Tactile Sound Synthesis (Web Audio API)
- **Zero Asset Overhead**: Sounds are synthetically generated on the fly via the browser's native `AudioContext` — no `.mp3` or `.wav` network requests.
- **Checking a Stamp**: A deep, satisfying mechanical thud with pitch ramp down (180Hz → 45Hz) combined with a high-frequency friction click.
- **Erasing a Stamp**: A crisp, upward-downward woody pop (300Hz → 450Hz → 150Hz) signaling removal.

### 6. Data Backup & Smart Restore
- **Selective / Full Export**: Choose individual habits or select all to export your entire history to a `.json` backup file (`tick-tracker-backup-YYYY-MM-DD.json`).
- **Smart Merge on Import**:
  - Reconciles existing records by matching `id` or habit `name`.
  - Merges stamp matrices using a day-by-day logical `OR` operation (never overwrites or loses previously checked stamps).
  - Merges daily notes non-destructively.
  - Automatically appends new habits with newly generated unique IDs.
- **Pre-Import Preview**: Displays a validation summary and the number of habits/stamps detected before confirming the restore.

### 7. Glassmorphic UI & Dark/Light Themes
- **Modern Theme Toggle**: One-click switch between Dark Mode (deep obsidian & glowing accents) and Light Mode (clean frosted glass & pastel highlights).
- **Responsive Navigation**: Full sidebar on desktop with quick add habit and backup triggers; auto-collapsing drawer on mobile.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | [React 19](https://react.dev/) | Component architecture, state hooks, reactive UI |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Type safety across habits, stamps, and statistical algorithms |
| **Bundler & Tooling** | [Vite 8](https://vitejs.dev/) | Instant Hot Module Replacement (HMR) and optimized build bundling |
| **Audio** | Web Audio API | Procedural sound generation for tactile stamp feedback |
| **Styling** | Vanilla CSS + CSS Variables | Glassmorphic design system, zero heavy external CSS dependencies |
| **Storage** | Browser `localStorage` | Client-side, privacy-preserving offline persistence |

---

## 📁 Project Architecture

```text
tick-tracker/
├── public/                     # Static assets & favicon
│   └── favicon.svg
├── src/
│   ├── assets/                 # App icons and media assets
│   ├── components/             # React visual components
│   │   ├── BackupModal.tsx     # Backup export & import modal with JSON merge
│   │   ├── ConfirmDialog.tsx   # Generic confirmation modal for deletions
│   │   ├── Dashboard.tsx       # Main dashboard (Today's progress, tabs, popovers)
│   │   ├── HabitDetail.tsx     # Single habit drill-down view & stats
│   │   ├── HabitModal.tsx      # Create/Edit habit modal (colors, icons, dates)
│   │   ├── MonthlyView.tsx     # Month calendar view with Monday alignment
│   │   ├── Sidebar.tsx         # Responsive sidebar with active & ended habit lists
│   │   ├── WeeklyView.tsx      # 7-day card view with notes and multi-stamps
│   │   └── YearlyView.tsx      # GitHub-style annual contribution heatmap
│   ├── utils/
│   │   ├── audio.ts            # Web Audio API sound synthesizer
│   │   ├── storage.ts          # LocalStorage CRUD, seed generator, smart merge
│   │   └── streaks.ts          # Streak calculations, completion rates, stats
│   ├── App.tsx                 # Root application controller & modal coordinator
│   ├── index.css               # Global theme variables & glassmorphism styles
│   └── main.tsx                # React DOM entry point
├── index.html                  # HTML5 shell
├── package.json                # Project dependencies and npm scripts
├── tsconfig.json               # TypeScript base configuration
└── vite.config.ts              # Vite configuration
```

---

## 📊 Data Model & Schema

Every habit is represented by the `Habit` interface in [`src/utils/storage.ts`](src/utils/storage.ts):

```typescript
export interface Habit {
  id: string;                                // Unique alphanumeric identifier
  name: string;                              // Habit title
  description: string;                       // Optional description or instructions
  frequency: number;                         // Daily target: 1, 2, or 3 times
  color:                                     // Color theme
    | 'purple' | 'emerald' | 'amber' | 'rose'
    | 'blue' | 'cyan' | 'orange' | 'lime'
    | 'pink' | 'indigo' | 'teal';
  stampIcon:                                 // Selected icon key (from 30 available)
    | 'check' | 'star' | 'heart' | 'flame'
    | 'smile' | 'sun' | 'moon' | 'book' /* ... */;
  stamps: {
    [dateStr: string]: boolean[];            // Key: 'YYYY-MM-DD', Value: array of size 'frequency'
  };
  createdAt: string;                         // ISO timestamp
  limitedPeriod?: boolean;                   // Flag for temporary habits
  startDate?: string;                        // Optional period start: 'YYYY-MM-DD'
  endDate?: string;                          // Optional period end: 'YYYY-MM-DD'
  notes?: {
    [dateStr: string]: string;               // Key: 'YYYY-MM-DD', Value: daily log note
  };
}
```

### Statistics Interface (`HabitStats`)

```typescript
export interface HabitStats {
  currentStreak: number;                     // Current consecutive active days
  maxStreak: number;                         // All-time highest streak
  completionRate: number;                    // Overall completion percentage (0 - 100)
  totalStamps: number;                       // Total ticks recorded
  expectedStamps: number;                    // Expected ticks based on active duration
}
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (v18.0.0 or higher recommended) and `npm`.

```bash
node -v
npm -v
```

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/Trifase/tick-tracker.git
cd tick-tracker
npm install
```

### Development Server

Start the local Vite development server with Hot Module Replacement:

```bash
npm run dev
```

Open your browser at `http://localhost:5173`.

### Production Build

Compile TypeScript and build the optimized production assets:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

Run ESLint checks:

```bash
npm run lint
```

---

## 💾 JSON Backup Format Example

When exporting from the **Backup & Restore** panel, a `.json` file formatted as follows is generated:

```json
[
  {
    "id": "h1",
    "name": "Morning Shower & Skincare",
    "description": "Refresh and take care of skin every morning.",
    "frequency": 1,
    "color": "blue",
    "stampIcon": "smile",
    "createdAt": "2026-05-01T08:00:00.000Z",
    "stamps": {
      "2026-06-15": [true],
      "2026-06-16": [true],
      "2026-06-17": [true]
    },
    "notes": {
      "2026-06-17": "Felt great after morning cold rinse!"
    }
  },
  {
    "id": "h2",
    "name": "Prescription Medication",
    "description": "Take twice daily with water.",
    "frequency": 2,
    "color": "purple",
    "stampIcon": "check",
    "limitedPeriod": true,
    "startDate": "2026-06-10",
    "endDate": "2026-06-24",
    "createdAt": "2026-06-10T09:00:00.000Z",
    "stamps": {
      "2026-06-10": [true, true],
      "2026-06-11": [true, true]
    }
  }
]
```

When importing this backup back into Tick Tracker:
- If a habit already exists with the same `id` or `name`, daily stamps are merged via logical `OR`.
- Existing notes and new notes are seamlessly merged together.
- New habits are appended to your active list without wiping out existing ones.

---

## 👨‍💻 Author & License

Created by **Luca Bellanti** ([@Trifase](https://github.com/Trifase)).  
Released under the [MIT License](LICENSE).
