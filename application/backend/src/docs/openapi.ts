import { Router, type Request, type Response } from "express";

const router = Router();

const openapiSpec = {
  openapi: "3.0.0",
  info: { title: "Hackathon Platform API", version: "0.1.0" },
  paths: {
    "/health": { get: { summary: "Health check" } },
    "/me": { get: { summary: "Get current user" } },
    "/hackathons": {
      get: { summary: "List hackathons" },
      post: { summary: "Create a hackathon" },
    },
    "/hackathons/{id}": {
      get: { summary: "Get hackathon by ID" },
      patch: { summary: "Update a hackathon" },
    },
    "/organizations": {
      post: { summary: "Create an organization" },
      get: { summary: "List organizations" },
    },
    "/organizations/{orgId}": {
      get: { summary: "Get organization by ID" },
      patch: { summary: "Update an organization" },
    },
    "/organizations/{orgId}/join": { post: { summary: "Join an organization" } },
    "/organizations/{orgId}/members": { post: { summary: "Add a member" } },
    "/organizations/{orgId}/members/{userId}": { patch: { summary: "Update a member's role" } },
  },
};

router.get("/docs.json", (_req: Request, res: Response) => {
  res.json(openapiSpec);
});

router.get("/docs", (_req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({ url: "/docs.json", dom_id: "#swagger-ui" });
  </script>
</body>
</html>`);
});

export default router;
