// src/tests/projects.test.ts

import { describe, it, expect, afterAll } from "vitest";

import prisma from "../db/prisma.js";

import {
  createUserAndCredential,
  createHackerProfile,
} from "../db/dbInteractors/users.js";

import {
  createProject,
  getProjectById,
  listProjectSubmissionsByHackathonId,
  getProjectSubmissionById,
  updateProject,
  createProjectEvaluation,
  getProjectEvaluationById,
  getProjectEvaluationForJudge,
  updateProjectEvaluation,
  upsertProjectEvaluationForJudge,
  listEligibleWinnerProjectsByHackathonId,
  listWinningProjectsByHackathonId,
  replaceHackathonWinners,
  addProjectContributor,
  getProjectContributorsByProjectID,
  getProjectsByContributor,
  updateProjectContributor,
  deleteProjectContributor,
  getPublicProjects,
  getRecruiterVisibleAndPublicProjects,
  updateProjectVisibility,
} from "../db/dbInteractors/projects.js";

import {
  UserStatus,
  Visibility,
  Skill,
  HackerRole,
  Region,
  HackathonType,
  ParticipationType,
  ApplicationType,
  ContributionType,
} from "../generated/prisma/client.js";

afterAll(async () => {
  await prisma.projectContributor.deleteMany();
  await prisma.projectEvaluation.deleteMany();
  await prisma.project.deleteMany();
  await prisma.hackathonApplication.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.hackathon.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.recruiterPreference.deleteMany();
  await prisma.hackerProfile.deleteMany();
  await prisma.userCredential.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});
describe("Project Interactors", () => {
  const unique = Date.now();

  let userID: string;
  let hackerID: string;
  let judgeID: string;
  let organizationID: string;
  let hackathonID: string;
  let applicationID: string;
  let projectID: string;

  it("sets up required user, hacker, judge, org, hackathon, and application", async () => {
    const user = await createUserAndCredential(
      {
        username: `project_user_${unique}`,
        email: `project_user_${unique}@example.com`,
        first_name: "Project",
        last_name: "User",
        telephone: "1111111111",
        status: UserStatus.ACTIVE,
        is_recruiter: false,
      },
      {
        clerk_id: `clerk_project_user_${unique}`,
      },
    );

    userID = user.user_id;

    const hacker = await createHackerProfile(userID, {
      school: "SFSU",
      grad_year: 2026,
      level_of_study: "Senior",
      visibility: Visibility.PUBLIC,
      skills: [Skill.REACT, Skill.NODEJS],
      roles: [HackerRole.FULLSTACK],
      regions: [Region.SAN_FRANCISCO],
    });

    hackerID = hacker.hacker_id;

    const judge = await createUserAndCredential(
      {
        username: `judge_${unique}`,
        email: `judge_${unique}@example.com`,
        first_name: "Judge",
        last_name: "User",
        telephone: "2222222222",
        status: UserStatus.ACTIVE,
        is_recruiter: false,
      },
      {
        clerk_id: `clerk_judge_${unique}`,
      },
    );

    judgeID = judge.user_id;

    const organization = await prisma.organization.create({
      data: {
        name: `Org ${unique}`,
        owner_id: userID,
        contact_email: `org_${unique}@example.com`,
        contact_phone: "3333333333",
        description: "Test organization",
      },
    });

    organizationID = organization.organization_id;

    const hackathon = await prisma.hackathon.create({
      data: {
        organization_id: organizationID,
        name: `Hackathon ${unique}`,
        description: "Test hackathon",
        tracks: ["Web"],
        start_date: new Date(),
        end_date: new Date(Date.now() + 86400000),
        type: HackathonType.ONLINE,
        participation_type: ParticipationType.SOLO,
        is_published: true,
      },
    });

    hackathonID = hackathon.hackathon_id;

    const application = await prisma.hackathonApplication.create({
      data: {
        hackathon_id: hackathonID,
        hacker_id: hackerID,
        team_id: null,
        application_type: ApplicationType.SOLO,
      },
    });

    applicationID = application.hackathon_application_id;

    expect(userID).toBeTruthy();
    expect(hackerID).toBeTruthy();
    expect(judgeID).toBeTruthy();
    expect(hackathonID).toBeTruthy();
    expect(applicationID).toBeTruthy();
  });

  it("creates a solo project", async () => {
    const project = await createProject({
      hackathon_id: hackathonID,
      application_id: applicationID,
      hacker_id: hackerID,
      team_id: null,
      contribution_type: ContributionType.SOLO,
      contribution_breakdown: { frontend: "100%" },
      title: `Project ${unique}`,
      description: "Test project description",
      github_url: "https://github.com/test/project",
      demo_url: "https://demo.example.com",
      presentation_url: null,
      tech_stack: [],
      visibility: Visibility.PUBLIC,
    });

    projectID = project.project_id;

    expect(project).toBeTruthy();
    expect(project.hacker_id).toBe(hackerID);
    expect(project.team_id).toBeNull();
    expect(project.visibility).toBe(Visibility.PUBLIC);
  });

  it("gets project by id", async () => {
    const project = await getProjectById(projectID);

    expect(project).toBeTruthy();
    expect(project?.project_id).toBe(projectID);
  });

  it("lists project submissions by hackathon id", async () => {
    const projects = await listProjectSubmissionsByHackathonId(hackathonID);

    expect(Array.isArray(projects)).toBe(true);
    expect(projects.some((project) => project.project_id === projectID)).toBe(
      true,
    );
  });

  it("gets project submission detail by id", async () => {
    const project = await getProjectSubmissionById(projectID);

    expect(project).toBeTruthy();
    expect(project?.project_id).toBe(projectID);
  });

  it("updates project", async () => {
    const project = await updateProject(projectID, {
      title: `Updated Project ${unique}`,
      description: "Updated description",
      github_url: "https://github.com/test/updated",
    });

    expect(project.title).toBe(`Updated Project ${unique}`);
    expect(project.description).toBe("Updated description");
  });

  it("creates project evaluation", async () => {
    const evaluation = await createProjectEvaluation({
      project_id: projectID,
      judge_id: judgeID,
      score: 90,
      feedback: "Great work",
      is_winner: false,
      average_score: 90,
    });

    expect(evaluation).toBeTruthy();
    expect(evaluation.project_id).toBe(projectID);
    expect(evaluation.judge_id).toBe(judgeID);
  });

  it("gets project evaluations by project id", async () => {
    const evaluations = await getProjectEvaluationById(projectID);

    expect(Array.isArray(evaluations)).toBe(true);
    expect(evaluations.length).toBeGreaterThan(0);
  });

  it("gets one judge evaluation for project", async () => {
    const evaluation = await getProjectEvaluationForJudge(projectID, judgeID);

    expect(evaluation).toBeTruthy();
    expect(evaluation?.project_id).toBe(projectID);
    expect(evaluation?.judge_id).toBe(judgeID);
  });

  it("updates project evaluation", async () => {
    const evaluation = await updateProjectEvaluation(projectID, judgeID, {
      score: 95,
      feedback: "Excellent work",
      is_winner: true,
      average_score: 95,
    });

    expect(evaluation.score).toBe(95);
    expect(evaluation.is_winner).toBe(true);
  });

  it("upserts project evaluation for judge", async () => {
    const evaluation = await upsertProjectEvaluationForJudge(
      projectID,
      judgeID,
      {
        score: 88,
        feedback: "Updated by upsert",
        is_winner: false,
        average_score: 88,
      },
    );

    expect(evaluation.project_id).toBe(projectID);
    expect(evaluation.judge_id).toBe(judgeID);
    expect(evaluation.score).toBe(88);
  });

  it("lists eligible winner projects", async () => {
    const projects = await listEligibleWinnerProjectsByHackathonId(hackathonID);

    expect(Array.isArray(projects)).toBe(true);
    expect(projects.some((project) => project.project_id === projectID)).toBe(
      true,
    );
  });

  it("replaces hackathon winners", async () => {
    const winners = await replaceHackathonWinners(hackathonID, [projectID]);

    expect(Array.isArray(winners)).toBe(true);
    expect(winners.some((project) => project.project_id === projectID)).toBe(
      true,
    );
  });

  it("lists winning projects", async () => {
    const winners = await listWinningProjectsByHackathonId(hackathonID);

    expect(Array.isArray(winners)).toBe(true);
    expect(winners.some((project) => project.project_id === projectID)).toBe(
      true,
    );
  });

  it("adds project contributor", async () => {
    const contributor = await addProjectContributor(projectID, hackerID, [
      HackerRole.FULLSTACK,
    ]);

    expect(contributor.project_id).toBe(projectID);
    expect(contributor.hacker_id).toBe(hackerID);
    expect(contributor.roles).toContain(HackerRole.FULLSTACK);
  });

  it("gets project contributors by project id", async () => {
    const contributors = await getProjectContributorsByProjectID(projectID);

    expect(Array.isArray(contributors)).toBe(true);
    expect(
      contributors.some((contributor) => contributor.hacker_id === hackerID),
    ).toBe(true);
  });

  it("gets projects by contributor", async () => {
    const contributions = await getProjectsByContributor(hackerID);

    expect(Array.isArray(contributions)).toBe(true);
    expect(
      contributions.some(
        (contribution) => contribution.project_id === projectID,
      ),
    ).toBe(true);
  });

  it("updates project contributor", async () => {
    const contributor = await updateProjectContributor(projectID, hackerID, [
      HackerRole.BACKEND,
    ]);

    expect(contributor.roles).toContain(HackerRole.BACKEND);
  });

  it("gets public projects", async () => {
    const projects = await getPublicProjects();

    expect(Array.isArray(projects)).toBe(true);
    expect(
      projects.every((project) => project.visibility === Visibility.PUBLIC),
    ).toBe(true);
  });

  it("updates project visibility as solo hacker owner", async () => {
    const project = await updateProjectVisibility(
      projectID,
      Visibility.RECRUITER_ONLY,
      hackerID,
    );

    expect(project.visibility).toBe(Visibility.RECRUITER_ONLY);
  });

  it("gets recruiter visible and public projects", async () => {
    const projects = await getRecruiterVisibleAndPublicProjects();

    expect(Array.isArray(projects)).toBe(true);
    expect(
      projects.every(
        (project) =>
          project.visibility === Visibility.PUBLIC ||
          project.visibility === Visibility.RECRUITER_ONLY,
      ),
    ).toBe(true);
  });

  it("rejects project visibility update from non-owner hacker", async () => {
    await expect(
      updateProjectVisibility(
        projectID,
        Visibility.PRIVATE,
        "00000000-0000-0000-0000-000000000000",
      ),
    ).rejects.toThrow("Only the project owner can change visibility");
  });

  it("deletes project contributor", async () => {
    const contributor = await deleteProjectContributor(projectID, hackerID);

    expect(contributor.project_id).toBe(projectID);
    expect(contributor.hacker_id).toBe(hackerID);
  });
});
