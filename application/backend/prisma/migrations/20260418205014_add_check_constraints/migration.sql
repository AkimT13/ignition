-- This is an empty migration.

ALTER TABLE "Projects"
ADD CONSTRAINT "projects_contribution_type_check"
CHECK (
  ("contribution_type" = 'SOLO' AND "hacker_id" IS NOT NULL AND "team_id" IS NULL)
  OR
  ("contribution_type" = 'TEAM' AND "team_id" IS NOT NULL AND "hacker_id" IS NULL)
);

ALTER TABLE "HackathonApplications"
ADD CONSTRAINT "hackathon_applications_type_check"
CHECK (
  ("application_type" = 'SOLO' AND "hacker_id" IS NOT NULL AND "team_id" IS NULL)
  OR
  ("application_type" = 'TEAM' AND "team_id" IS NOT NULL AND "hacker_id" IS NULL)
);