import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import healthRouter from "./routes/health.js";
import meRouter from "./routes/me.js";
import hackathonsRouter from "./routes/hackathons.js";
import hackathonParticipationRouter from "./routes/hackathonParticipation.js";
import organizationsRouter from "./routes/organizations.js";
import docsRouter from "./docs/openapi.js";
import projectRouter from "./routes/projects.js";
import recruiterCandidatesRouter from "./routes/recruiterCandidates.js";
dotenv.config();

const app = express();

app.use(express.json());

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  process.env["FRONTEND_URL"],
].filter((o): o is string => Boolean(o));

app.use(cors({ origin: allowedOrigins }));

// Clerk middleware — parses session tokens and attaches auth to all requests.
// Individual routes use requireAuth() to enforce authentication where needed.
app.use(clerkMiddleware());

// Routes
app.use(healthRouter);
app.use(meRouter);
app.use(hackathonsRouter);
app.use(hackathonParticipationRouter);
app.use(organizationsRouter);
app.use(recruiterCandidatesRouter);
app.use("/hackathons/:hackathonId/projects", projectRouter);

app.use(docsRouter);

const portRaw = process.env["PORT"];
const port = portRaw ? Number(portRaw) : 8000;

app.listen(port, () => {
  console.log(`backend listening on port ${port}`);
  console.log(`API docs available at http://localhost:${port}/docs`);
});
