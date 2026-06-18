-- DropForeignKey
ALTER TABLE "HackathonApplications" DROP CONSTRAINT "HackathonApplications_hackathon_id_fkey";

-- DropForeignKey
ALTER TABLE "HackathonApplications" DROP CONSTRAINT "HackathonApplications_hacker_id_fkey";

-- DropForeignKey
ALTER TABLE "HackathonApplications" DROP CONSTRAINT "HackathonApplications_team_id_fkey";

-- DropForeignKey
ALTER TABLE "Hackathons" DROP CONSTRAINT "Hackathons_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "HackerProfiles" DROP CONSTRAINT "HackerProfiles_user_id_fkey";

-- DropForeignKey
ALTER TABLE "OrganizationMembers" DROP CONSTRAINT "OrganizationMembers_member_id_fkey";

-- DropForeignKey
ALTER TABLE "OrganizationMembers" DROP CONSTRAINT "OrganizationMembers_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "ProjectContributors" DROP CONSTRAINT "ProjectContributors_hacker_id_fkey";

-- DropForeignKey
ALTER TABLE "ProjectContributors" DROP CONSTRAINT "ProjectContributors_project_id_fkey";

-- DropForeignKey
ALTER TABLE "ProjectEvaluations" DROP CONSTRAINT "ProjectEvaluations_project_id_fkey";

-- DropForeignKey
ALTER TABLE "RecruiterPreferences" DROP CONSTRAINT "RecruiterPreferences_user_id_fkey";

-- DropForeignKey
ALTER TABLE "TeamMembers" DROP CONSTRAINT "TeamMembers_hacker_id_fkey";

-- DropForeignKey
ALTER TABLE "TeamMembers" DROP CONSTRAINT "TeamMembers_team_id_fkey";

-- DropForeignKey
ALTER TABLE "Teams" DROP CONSTRAINT "Teams_hackathon_id_fkey";

-- DropForeignKey
ALTER TABLE "UserCredentials" DROP CONSTRAINT "UserCredentials_user_id_fkey";

-- AddForeignKey
ALTER TABLE "HackerProfiles" ADD CONSTRAINT "HackerProfiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_hackathon_id_fkey" FOREIGN KEY ("hackathon_id") REFERENCES "Hackathons"("hackathon_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("team_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCredentials" ADD CONSTRAINT "UserCredentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "Users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organizations"("organization_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hackathons" ADD CONSTRAINT "Hackathons_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organizations"("organization_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectContributors" ADD CONSTRAINT "ProjectContributors_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Projects"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectContributors" ADD CONSTRAINT "ProjectContributors_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_hackathon_id_fkey" FOREIGN KEY ("hackathon_id") REFERENCES "Hackathons"("hackathon_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("team_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEvaluations" ADD CONSTRAINT "ProjectEvaluations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Projects"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterPreferences" ADD CONSTRAINT "RecruiterPreferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
