# Grade Review Path Planner

A visualization system that structurally dissects review articles, displays department tasks and timelines via Gantt chart, enabling the IT department to proactively identify which articles require clinical cooperation—rather than pushing everything to the medical affairs department.

## Core Features

- **Article Parsing**: Structurally parse hospital accreditation review standards from the National Health Commission
- **Task Decomposition**: Automatically decompose sub-tasks based on article categories (Management / Clinical / Information System)
- **Gantt Chart Visualization**: Intuitive display of department tasks, progress, and timelines
- **Role Configuration**: Support configuring department heads and contact information
- **Progress Tracking**: Real-time tracking of task completion status, calculate overall completion rate
- **Overdue Alerts**: Detect overdue tasks and generate reminder lists

## Tech Stack

- TypeScript + Node.js + Express
- Frontend: HTML + CSS + JavaScript (using Gantt.js)
- Data Storage: JSON files

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build
npm run build

# Run CLI
npx gantt-cli status
```

## Project Structure

```
grade-review-path-planner/
├── data/              # Data files
├── templates/         # Frontend templates
├── src/
│   ├── models/       # Data models
│   ├── services/    # Business logic
│   ├── routes/      # API routes
│   └── utils/       # Utility functions
└── ...
```

## Usage

1. After starting the service, visit http://localhost:3000 to view the Gantt chart
2. Use the CLI tool to check progress: `npx gantt-cli status`
3. Export reports: `npx gantt-cli export --format md`

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
