/*
  Warnings:

  - The `skills` column on the `HackerProfiles` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'RECRUITER_ONLY', 'PUBLIC');

-- CreateEnum
CREATE TYPE "Skill" AS ENUM ('JAVASCRIPT', 'TYPESCRIPT', 'PYTHON', 'JAVA', 'REACT', 'NODEJS', 'AWS', 'DOCKER', 'SQL', 'POSTGRES');

-- CreateEnum
CREATE TYPE "HackerRole" AS ENUM ('FRONTEND', 'BACKEND', 'FULLSTACK', 'MOBILE', 'DATA_SCIENTIST', 'ML_ENGINEER', 'DEVOPS');

-- CreateEnum
CREATE TYPE "Region" AS ENUM ('SAN_FRANCISCO', 'SAN_JOSE', 'OAKLAND', 'BERKELEY', 'FREMONT', 'PALO_ALTO', 'MOUNTAIN_VIEW', 'SUNNYVALE', 'SANTA_CLARA', 'REDWOOD_CITY', 'SAN_MATEO');

-- CreateEnum
CREATE TYPE "TechStack" AS ENUM ('MERN', 'MEAN', 'DJANGO', 'SPRING_BOOT', 'FLASK', 'NEXTJS', 'REACT_NATIVE', 'AWS_STACK');

-- AlterTable
ALTER TABLE "Hackathons" ALTER COLUMN "tracks" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "HackerProfiles" ADD COLUMN     "regions" "Region"[] DEFAULT ARRAY[]::"Region"[],
ADD COLUMN     "roles" "HackerRole"[] DEFAULT ARRAY[]::"HackerRole"[],
ADD COLUMN     "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
DROP COLUMN "skills",
ADD COLUMN     "skills" "Skill"[] DEFAULT ARRAY[]::"Skill"[];

-- AlterTable
ALTER TABLE "ProjectEvaluations" ADD COLUMN     "average_score" DECIMAL(4,2);

-- AlterTable
ALTER TABLE "Projects" ADD COLUMN     "tech_stack" "TechStack"[] DEFAULT ARRAY[]::"TechStack"[],
ADD COLUMN     "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC';

-- CreateTable
CREATE TABLE "ProjectContributors" (
    "project_id" UUID NOT NULL,
    "hacker_id" UUID NOT NULL,
    "roles" "HackerRole"[] DEFAULT ARRAY[]::"HackerRole"[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "ProjectContributors_pkey" PRIMARY KEY ("project_id","hacker_id")
);

-- CreateTable
CREATE TABLE "RecruiterPreferences" (
    "preference_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "target_skills" "Skill"[] DEFAULT ARRAY[]::"Skill"[],
    "target_tech_stack" "TechStack"[] DEFAULT ARRAY[]::"TechStack"[],
    "target_roles" "HackerRole"[] DEFAULT ARRAY[]::"HackerRole"[],
    "target_locations" "Region"[] DEFAULT ARRAY[]::"Region"[],
    "remote_ok" BOOLEAN NOT NULL DEFAULT false,
    "grad_year_min" INTEGER,
    "grad_year_max" INTEGER,
    "prioritize_winners" BOOLEAN NOT NULL DEFAULT false,
    "min_average_score" DECIMAL(4,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "RecruiterPreferences_pkey" PRIMARY KEY ("preference_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruiterPreferences_user_id_key" ON "RecruiterPreferences"("user_id");

-- AddForeignKey
ALTER TABLE "ProjectContributors" ADD CONSTRAINT "ProjectContributors_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectContributors" ADD CONSTRAINT "ProjectContributors_hacker_id_fkey" FOREIGN KEY ("hacker_id") REFERENCES "HackerProfiles"("hacker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterPreferences" ADD CONSTRAINT "RecruiterPreferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
