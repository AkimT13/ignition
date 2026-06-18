-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "TeamStatus" AS ENUM ('ACCEPTING', 'FULL');

-- CreateEnum
CREATE TYPE "TeamMemberStatus" AS ENUM ('ACTIVE', 'LEFT', 'REMOVED');

-- CreateEnum
CREATE TYPE "OrganizationMemberRole" AS ENUM ('ADMIN', 'JUDGE', 'MEMBER');

-- CreateEnum
CREATE TYPE "HackathonType" AS ENUM ('ONLINE', 'IN_PERSON', 'HYBRID');

-- CreateEnum
CREATE TYPE "HackathonStatus" AS ENUM ('OPEN', 'LIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "ParticipationType" AS ENUM ('SOLO', 'TEAM', 'BOTH');

-- CreateEnum
CREATE TYPE "ContributionType" AS ENUM ('SOLO', 'TEAM');

-- CreateEnum
CREATE TYPE "ApplicationType" AS ENUM ('SOLO', 'TEAM');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('APPLIED', 'ACCEPTED', 'WAITLISTED', 'REJECTED', 'CLOSED');

-- CreateTable
CREATE TABLE "Users" (
    "user_id" UUID NOT NULL,
    "username" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "avatar" VARCHAR(255),
    "first_name" VARCHAR(255) NOT NULL,
    "middle_name" VARCHAR(255),
    "last_name" VARCHAR(255) NOT NULL,
    "bio" TEXT,
    "resume" TEXT,
    "linkedin" VARCHAR(255),
    "github" VARCHAR(255),
    "portfolio" VARCHAR(255),
    "location" VARCHAR(255),
    "telephone" VARCHAR(255) NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_recruiter" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "Users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "HackerProfiles" (
    "hacker_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "school" VARCHAR(255) NOT NULL,
    "grad_year" INTEGER NOT NULL,
    "level_of_study" VARCHAR(100),
    "skills" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "HackerProfiles_pkey" PRIMARY KEY ("hacker_id")
);

-- CreateTable
CREATE TABLE "Teams" (
    "team_id" UUID NOT NULL,
    "hackathon_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "team_code" VARCHAR(100) NOT NULL,
    "team_lead" UUID NOT NULL,
    "created_by" UUID NOT NULL,
    "capacity" INTEGER NOT NULL,
    "status" "TeamStatus" NOT NULL DEFAULT 'ACCEPTING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "Teams_pkey" PRIMARY KEY ("team_id")
);

-- CreateTable
CREATE TABLE "TeamMembers" (
    "team_id" UUID NOT NULL,
    "hacker_id" UUID NOT NULL,
    "status" "TeamMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "joined_at" TIMESTAMP(3) NOT NULL,
    "left_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "TeamMembers_pkey" PRIMARY KEY ("team_id","hacker_id")
);

-- CreateTable
CREATE TABLE "UserCredentials" (
    "credential_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "clerk_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "last_login" TIMESTAMP(3),

    CONSTRAINT "UserCredentials_pkey" PRIMARY KEY ("credential_id")
);

-- CreateTable
CREATE TABLE "Organizations" (
    "organization_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "owner_id" UUID NOT NULL,
    "website" VARCHAR(255),
    "logo_url" TEXT,
    "contact_email" VARCHAR(255) NOT NULL,
    "contact_phone" VARCHAR(50) NOT NULL,
    "location" VARCHAR(255),
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "Organizations_pkey" PRIMARY KEY ("organization_id")
);

-- CreateTable
CREATE TABLE "OrganizationMembers" (
    "member_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "role" "OrganizationMemberRole" NOT NULL DEFAULT 'MEMBER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "OrganizationMembers_pkey" PRIMARY KEY ("member_id","organization_id")
);

-- CreateTable
CREATE TABLE "Hackathons" (
    "hackathon_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "theme" VARCHAR(255),
    "tracks" TEXT[],
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "location" VARCHAR(255),
    "type" "HackathonType" NOT NULL DEFAULT 'ONLINE',
    "rules" TEXT,
    "prizes" TEXT,
    "capacity" INTEGER,
    "status" "HackathonStatus" NOT NULL DEFAULT 'OPEN',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "participation_type" "ParticipationType" NOT NULL DEFAULT 'SOLO',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "Hackathons_pkey" PRIMARY KEY ("hackathon_id")
);

-- CreateTable
CREATE TABLE "Projects" (
    "project_id" UUID NOT NULL,
    "hackathon_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "team_id" UUID,
    "hacker_id" UUID,
    "contribution_type" "ContributionType" NOT NULL DEFAULT 'SOLO',
    "contribution_breakdown" JSONB,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "github_url" VARCHAR(255),
    "demo_url" VARCHAR(255),
    "presentation_url" VARCHAR(255),
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "Projects_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "HackathonApplications" (
    "hackathon_application_id" UUID NOT NULL,
    "hackathon_id" UUID NOT NULL,
    "hacker_id" UUID,
    "team_id" UUID,
    "application_type" "ApplicationType" NOT NULL DEFAULT 'SOLO',
    "status" "ApplicationStatus" NOT NULL DEFAULT 'APPLIED',
    "answers" JSONB,
    "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "HackathonApplications_pkey" PRIMARY KEY ("hackathon_application_id")
);

-- CreateTable
CREATE TABLE "ProjectEvaluations" (
    "project_evaluation_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "judge_id" UUID NOT NULL,
    "score" INTEGER,
    "feedback" TEXT,
    "is_winner" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "ProjectEvaluations_pkey" PRIMARY KEY ("project_evaluation_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_username_key" ON "Users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "HackerProfiles_user_id_key" ON "HackerProfiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Teams_team_code_key" ON "Teams"("team_code");

-- CreateIndex
CREATE UNIQUE INDEX "UserCredentials_user_id_key" ON "UserCredentials"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "UserCredentials_clerk_id_key" ON "UserCredentials"("clerk_id");

-- CreateIndex
CREATE UNIQUE INDEX "Projects_application_id_key" ON "Projects"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectEvaluations_project_id_judge_id_key" ON "ProjectEvaluations"("project_id", "judge_id");

-- AddForeignKey
ALTER TABLE "HackerProfiles" ADD CONSTRAINT "HackerProfiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_hackathon_id_fkey" FOREIGN KEY ("hackathon_id") REFERENCES "Hackathons"("hackathon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_team_lead_fkey" FOREIGN KEY ("team_lead") REFERENCES "HackerProfiles"("hacker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "HackerProfiles"("hacker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("team_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCredentials" ADD CONSTRAINT "UserCredentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Organizations" ADD CONSTRAINT "Organizations_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organizations"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hackathons" ADD CONSTRAINT "Hackathons_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organizations"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_hackathon_id_fkey" FOREIGN KEY ("hackathon_id") REFERENCES "Hackathons"("hackathon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "HackathonApplications"("hackathon_application_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_hackathon_id_fkey" FOREIGN KEY ("hackathon_id") REFERENCES "Hackathons"("hackathon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackathonApplications" ADD CONSTRAINT "HackathonApplications_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEvaluations" ADD CONSTRAINT "ProjectEvaluations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEvaluations" ADD CONSTRAINT "ProjectEvaluations_judge_id_fkey" FOREIGN KEY ("judge_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
