<p align="center">
  <img src="./public/images/smartnekam-logo.png" alt="SmartNekam" width="280" />
</p>

<h1 align="center">SmartNekam</h1>

<p align="center">
  <strong>Learn. Connect. Grow.</strong><br />
  A student-focused education platform bringing academic resources, collaborative learning, and education opportunities into one experience.
</p>

<p align="center">
  <a href="https://smartnekam.vercel.app"><strong>Open SmartNekam</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Nicolous07/SmartNekam">Source repository</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.4-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel&logoColor=white" />
</p>

---

## Overview

**SmartNekam** is a digital learning and student community platform designed for learners across Tanzania and the wider East African region. It supports the learning journey from secondary education through advanced-level studies and higher education.

The platform brings together the resources and services students commonly need across separate websites and applications: study materials, learning activities, peer collaboration, academic communities, and education-to-career opportunities.

SmartNekam is built around three product principles:

- **Access to knowledge** — make useful learning resources easier to discover and study.
- **Connected learning** — help students learn with peers, groups, mentors, and institutions.
- **Progress and opportunity** — support academic progress and help learners discover their next opportunity.

## Core capabilities

### Academic Library
- Discover notes, textbooks, and past examination papers.
- Browse academic resources by education level and subject.
- Read supported documents inside the platform.
- Upload and manage learning resources through the platform's review workflow.

### Learn
- Access published learning courses and lessons.
- Take quizzes and participate in Daily Challenges.
- Track learning activity, XP, streaks, and leaderboard progress.
- Organize study activities with the Study Planner.
- Practice programming through the browser-based Code Playground.

### Student Communities
- Ask academic questions and contribute answers.
- Create or join study groups.
- Communicate through direct and group chats.
- Discover school, college, and university communities.
- Connect with available mentors and academic support.

### Scholarships and Opportunities
- Explore scholarships, competitions, internships, and job opportunities.
- Review eligibility information, deadlines, and application sources.
- Save opportunities for later.
- Track submitted applications in one place.

### Student Profile and Platform Operations
- Maintain a learner profile and education information.
- View available learning achievements and certificates.
- Receive in-app notifications, with browser push support where configured.
- Use administration tools for content review, learning management, and community moderation.

### Progressive Web App
SmartNekam includes an installable Progressive Web App (PWA) experience for supported browsers and devices. The interface is responsive and includes data-saving considerations for learners using limited or slower internet connections.

## Technology

| Layer | Technologies |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Styling and UI | Tailwind CSS, Lucide icons |
| Authentication and backend | Supabase Auth, Supabase Database, Supabase Storage |
| Document and content rendering | PDF.js, React Markdown, KaTeX |
| Deployment | Vercel |
| Application delivery | Web application and PWA |

## Repository structure

```text
SmartNekam/
├── public/                 # Brand assets, images, PWA manifest and service worker
├── scripts/                # Developer and data-management scripts
├── src/
│   ├── app/                # App Router pages, layouts, route handlers and actions
│   ├── components/         # Reusable UI and feature components
│   └── lib/                # Supabase clients, domain logic and shared utilities
├── android/                # Android packaging resources
├── desktop/                # Desktop packaging resources
├── package.json            # Dependencies and project scripts
├── package-lock.json       # Locked dependency tree
└── next.config.ts          # Next.js configuration
```

## Local development

### Requirements

- Node.js **20.9 or later**
- npm
- Access to a configured SmartNekam Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/Nicolous07/SmartNekam.git
cd SmartNekam
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the repository root:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLIC_KEY

# Optional: comma-separated email allowlist for the super-admin account(s)
SMARTNEKAM_ADMIN_EMAILS=

# Optional: public VAPID key used for browser push subscriptions
NEXT_PUBLIC_VAPID_PUBLIC_KEY=

# Server-side only: required by the institution directory sync script
SUPABASE_SERVICE_ROLE_KEY=
```

The two Supabase public variables are required for the application to connect to its backend. Optional variables are only needed for the corresponding administrative or notification workflows.

**Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` in browser code, client-side configuration, or any variable prefixed with `NEXT_PUBLIC_`.**

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run institutions:sync` | Synchronize the Tanzania institution directory |

The institution synchronization script requires trusted server-side Supabase credentials. Run it only from an authorized development environment.

## Deployment

The production application is hosted on Vercel:

**[https://smartnekam.vercel.app](https://smartnekam.vercel.app)**

The GitHub repository is connected to the Vercel project. Configure the required environment variables in the Vercel project before deploying. Changes pushed to the production branch are built by Vercel; verify that the deployment reaches **Ready** before treating a release as live.

## Security and configuration

- Keep privileged credentials on the server and out of source control.
- Use Supabase Row Level Security (RLS) and storage policies to enforce data access at the database layer.
- Restrict administrative access through the configured admin allowlist and database roles.
- Configure authentication provider settings and allowed redirect URLs for each deployment domain.
- Review environment variables and backend permissions before connecting a new deployment to production data.

---

<p align="center">
  <strong>SmartNekam</strong><br />
  Learn. Connect. Grow.
</p>
