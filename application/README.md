# Project Info


This directory contains the complete source code for the project.

This README serves as the **main entry point** for the application and is intended to be the primary 
documentation users, reviewers, and potential employers will see once the project is separated from the course 
repository at the end of the semester.

The **Technical Writer** or **GitHub Master** is responsible for keeping this document accurate and up to date throughout the project lifecycle.

---

## About the Project

The application is a hackathon-centric talent discovery platform that addresses the fragmentation between hackathon participation and technical recruiting. Today, hackathon projects, teams, and participant contributions are scattered across event sites, submission portals, and resumes, making it difficult for recruiters to evaluate real technical ability and for participants to showcase meaningful work. The platform aggregates hackathon events, team formation, project submissions, and participant profiles into a unified system where contributions, skills, and outcomes are structured and searchable.

The primary users are hackers (participants), recruiters, and hackathon organizers. Hackers can join events, form teams, and build a persistent portfolio of hackathon work; organizers can manage events and submissions; recruiters can explore projects, evaluate candidates through concrete artifacts, and identify talent emerging from hackathon ecosystems. The core value lies in transforming hackathon activity into a structured, queryable signal of technical ability—linking people, projects, roles, and outcomes—so that hackathons function as a continuous, verifiable recruiting channel rather than isolated events.

---

## Features

The platform supports the full lifecycle of hackathon participation and talent discovery, from event creation through project evaluation and recruiting. The main features of the platform allow users to:
- Create and manage hackathon events, including registration, timelines, and participation roles

- Discover and join hackathons based on interests, skills, and eligibility

- Form and manage teams within events, including member roles and collaboration context

- Submit and showcase hackathon projects with structured metadata, artifacts, and outcomes

- Maintain persistent participant profiles linking hackathon history, projects, skills, and contributions

- Explore hackathon projects and teams through search and filtering across events and domains

- (Recruiters only) Browse events, projects, and participant portfolios as structured talent signals

- (Recruiters only) Shortlist and track candidates emerging from hackathon participation

- Provide organizers with visibility into participation, team formation, and submissions within events

- Preserve long-term hackathon activity so contributions and achievements accumulate across events

---

## Installation and Setup

### Prerequisites
- Node.js `20+` and npm `10+`
- Docker Desktop (optional, only if running backend via Docker)

### Local setup
1. From the repository root, install backend dependencies:
   ```bash
   cd application/backend
   npm install
   ```
2. Install frontend dependencies:
   ```bash
   cd ../frontend
   npm install
   ```
3. (OPTIONAL) Backend port override:
   - Create `application/backend/.env` and set:
     ```env
     PORT=8000
     ```
   - If no `PORT` is set, backend defaults to `3001`.

### Optional Docker setup (backend only)
From the `application/` directory:
```bash
docker compose up --build
```
This starts the backend API container on port `8000` as configured in `application/docker-compose.yml`.

---

## Usage

### Run in development (recommended)
1. Start backend:
   ```bash
   cd application/backend
   npm run dev
   ```
2. In a second terminal, start frontend:
   ```bash
   cd application/frontend
   npm run dev
   ```
3. Open the app at `http://localhost:3000`.

### Verify backend health
With backend running, check:
- Local dev default: `http://localhost:8000/health`
- Docker compose backend: `http://localhost:8000/health`

Expected response is JSON with `ok: true`.

---

## Configuration

No external services or environment variables need to be set, as of 2/25/26. One may optionally set a `PORT` variable in `backend/.env`. 
Information about credentials to access deployment instances can be found in `application/credentials`.


---

## Project Structure

Key directories and files in `application/`:

- `frontend/` - Next.js web client.
- `frontend/src/app/` - App Router pages, layout, and global styles.
- `frontend/public/` - Static assets (images, icons, and media).
- `backend/` - Express + TypeScript API service.
- `backend/src/server.ts` - API entry point, middleware setup, and `/health` route.
- `credentials/` - Internal deployment and infrastructure notes for the team.
- `README.md` - Main documentation entry for this application package.

---

## Contributing

Contribution is currently internal to the project team. Public external contributions are not open at this time.

### Branching and PR workflow
1. Create a feature branch from the current main branch (`<feature>/<scope>` or `name/<scope>`).
2. Keep PRs focused and reasonably small (single concern per PR).
3. Before opening a PR, run the relevant checks locally:
   - Frontend: `npm run lint` (from `application/frontend`)
   - Backend: `npm run build` (from `application/backend`)
4. Open a PR with:
   - Clear summary of what changed and why
   - Linked issue/task (if available)
   - Test/verification notes (what you ran, and outcomes)
5. Require at least one teammate review & approval before merge.
6. Resolve review feedback, then merge the PR via the GitHub UI.

### Code expectations
- Follow existing TypeScript and project conventions in each service.
- Avoid unrelated refactors in the same PR.
- Do not commit secrets, key files, or environment-specific credentials.

---

## License

No License has been chosen as of 2/25/26.

---

## Credits

Project Contributors:
Aneesh Kumar - Team Lead
Akim Tarasov - Backend Lead
Keith Cacayorin - Frontend Lead
Chris Gamez - Technical Writer and Github Master
Chamith Gamage - Database Administrator

Project Managers:
Jose Ortiz - CSC 648 Instructor & CTO & Project Manager

---

**Note:**  
This README is expected to evolve from a course artifact into a professional project README. Teams should write it with 
the assumption that it will be read outside the academic context.
