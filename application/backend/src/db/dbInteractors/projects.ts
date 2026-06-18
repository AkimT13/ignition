import {
  HackerRole,
  TechStack,
  Visibility,
} from "../../generated/prisma/client.js";

import prisma from "../../db/prisma.js";

// projects, project evaluation interactors

export interface CreateProjectInput {
  application_id: string;
  contribution_breakdown?: Record<string, unknown> | null;
  contribution_type: "SOLO" | "TEAM";
  demo_url?: string | null;
  description: string;
  github_url?: string | null;
  hackathon_id: string;
  hacker_id?: string | null;
  presentation_url?: string | null;
  team_id?: string | null;
  tech_stack?: TechStack[];
  title: string;
}

export interface UpdateProjectInput {
  application_id?: string;
  contribution_breakdown?: Record<string, unknown> | null;
  contribution_type?: "SOLO" | "TEAM";
  demo_url?: string | null;
  description?: string;
  github_url?: string | null;
  hackathon_id?: string;
  hacker_id?: string | null;
  presentation_url?: string | null;
  team_id?: string | null;
  tech_stack?: TechStack[];
  title?: string;
}

export interface UpdatePortfolioProjectInput {
  roles?: HackerRole[];
  tech_stack?: TechStack[];
  visibility?: Visibility;
}

function buildPortfolioProjectInclude(requesterHackerId: string) {
  return {
    hackathon: {
      include: {
        organization: true,
      },
    },
    contributors: {
      where: {
        hacker_id: requesterHackerId,
      },
    },
    evaluations: true,
  };
}

function buildProjectSubmissionInclude() {
  return {
    hackathon: {
      include: {
        organization: true,
      },
    },
    application: true,
    team: true,
    hacker: {
      include: {
        user: true,
      },
    },
    evaluations: {
      include: {
        judge: true,
      },
      orderBy: {
        created_at: "asc" as const,
      },
    },
  };
}

// create project
export async function createProject(projectJson: CreateProjectInput) {
  if (
    projectJson.contribution_type === "SOLO" &&
    (!projectJson.hacker_id || projectJson.team_id)
  ) {
    throw new Error("SOLO project must have hacker_id and no team_id");
  }

  if (
    projectJson.contribution_type === "TEAM" &&
    (!projectJson.team_id || projectJson.hacker_id)
  ) {
    throw new Error("TEAM project must have team_id and no hacker_id");
  }

  const project = await prisma.project.create({
    data: {
      hackathon_id: projectJson.hackathon_id,
      application_id: projectJson.application_id,
      team_id: projectJson.team_id ?? null,
      hacker_id: projectJson.hacker_id ?? null,
      contribution_type: projectJson.contribution_type,
      contribution_breakdown: projectJson.contribution_breakdown ?? undefined,
      title: projectJson.title,
      description: projectJson.description,
      github_url: projectJson.github_url ?? null,
      demo_url: projectJson.demo_url ?? null,
      presentation_url: projectJson.presentation_url ?? null,
      tech_stack: projectJson.tech_stack ?? [],
      visibility: Visibility.PUBLIC,
    },
  });

  return project;
}

// get project by id
export async function getProjectById(projectID: string) {
  const project = await prisma.project.findUnique({
    where: { project_id: projectID },
  });
  return project;
}

// list project submissions for a hackathon
export async function listProjectSubmissionsByHackathonId(hackathonID: string) {
  return await prisma.project.findMany({
    where: { hackathon_id: hackathonID },
    include: buildProjectSubmissionInclude(),
    orderBy: {
      submitted_at: "desc",
    },
  });
}

// get project submission detail by id
export async function getProjectSubmissionById(projectID: string) {
  return await prisma.project.findUnique({
    where: { project_id: projectID },
    include: buildProjectSubmissionInclude(),
  });
}

// update project (visibility cant be changed from this fucntion)
export async function updateProject(
  projectID: string,
  projectJson: UpdateProjectInput,
) {
  if (
    projectJson.contribution_type === "SOLO" &&
    (!projectJson.hacker_id || projectJson.team_id)
  ) {
    throw new Error("SOLO project must have hacker_id and no team_id");
  }

  if (
    projectJson.contribution_type === "TEAM" &&
    (!projectJson.team_id || projectJson.hacker_id)
  ) {
    throw new Error("TEAM project must have team_id and no hacker_id");
  }

  const project = await prisma.project.update({
    where: { project_id: projectID },
    data: {
      hackathon_id: projectJson.hackathon_id ?? undefined,
      application_id: projectJson.application_id ?? undefined,
      team_id: projectJson.team_id ?? undefined,
      hacker_id: projectJson.hacker_id ?? undefined,
      contribution_type: projectJson.contribution_type ?? undefined,
      contribution_breakdown: projectJson.contribution_breakdown ?? undefined,
      title: projectJson.title ?? undefined,
      description: projectJson.description ?? undefined,
      github_url: projectJson.github_url ?? undefined,
      demo_url: projectJson.demo_url ?? undefined,
      presentation_url: projectJson.presentation_url ?? undefined,
      tech_stack: projectJson.tech_stack ?? undefined,
      updated_at: new Date(),
    },
  });

  return project;
}

// delete project
export async function deleteProjectById(projectID: string) {
  const project = await prisma.project.delete({
    where: { project_id: projectID },
  });
  return project;
}

// create project evaluation
export async function createProjectEvaluation(
  evaluationJson: {
    average_score?: number | null;
    feedback?: string | null;
    is_winner?: boolean;
    judge_id: string;
    project_id: string;
    score?: number | null;
  },
) {
  const evaluation = await prisma.projectEvaluation.create({
    data: {
      project_id: evaluationJson.project_id,
      judge_id: evaluationJson.judge_id,
      score: evaluationJson.score ?? null,
      feedback: evaluationJson.feedback ?? null,
      is_winner: evaluationJson.is_winner ?? false,
      average_score: evaluationJson.average_score ?? null,
    },
  });
  return evaluation;
}

// get project evaluations by project id
export async function getProjectEvaluationById(projectID: string) {
  const evaluation = await prisma.projectEvaluation.findMany({
    where: { project_id: projectID },
  });

  return evaluation;
}

// get one judge's evaluation for a project
export async function getProjectEvaluationForJudge(
  projectID: string,
  judgeID: string,
) {
  return await prisma.projectEvaluation.findUnique({
    where: {
      project_id_judge_id: {
        project_id: projectID,
        judge_id: judgeID,
      },
    },
  });
}

// update project evaluation by project id
export async function updateProjectEvaluation(
  projectID: string,
  judgeID: string,
  evaluationJson: {
    average_score?: number | null;
    feedback?: string | null;
    is_winner?: boolean;
    score?: number | null;
  },
) {
  const evaluation = await prisma.projectEvaluation.update({
    where: {
      project_id_judge_id: {
        // ← Prisma generates this name from the @@unique
        project_id: projectID,
        judge_id: judgeID,
      },
    },
    data: {
      score: evaluationJson.score ?? undefined,
      feedback: evaluationJson.feedback ?? undefined,
      is_winner: evaluationJson.is_winner ?? undefined,
      average_score: evaluationJson.average_score ?? undefined,
    },
  });
  return evaluation;
}

// create or update one judge's evaluation for a project
export async function upsertProjectEvaluationForJudge(
  projectID: string,
  judgeID: string,
  evaluationJson: {
    average_score?: number | null;
    feedback?: string | null;
    is_winner?: boolean;
    score?: number | null;
  },
) {
  return await prisma.projectEvaluation.upsert({
    where: {
      project_id_judge_id: {
        project_id: projectID,
        judge_id: judgeID,
      },
    },
    create: {
      project_id: projectID,
      judge_id: judgeID,
      score: evaluationJson.score ?? null,
      feedback: evaluationJson.feedback ?? null,
      is_winner: evaluationJson.is_winner ?? false,
      average_score: evaluationJson.average_score ?? null,
    },
    update: {
      score: evaluationJson.score ?? null,
      feedback: evaluationJson.feedback ?? null,
      ...(typeof evaluationJson.is_winner === "boolean"
        ? { is_winner: evaluationJson.is_winner }
        : {}),
    },
  });
}

// list projects that can be selected as winners with the current schema
export async function listEligibleWinnerProjectsByHackathonId(
  hackathonID: string,
) {
  return await prisma.project.findMany({
    where: {
      hackathon_id: hackathonID,
      evaluations: {
        some: {},
      },
    },
    include: buildProjectSubmissionInclude(),
    orderBy: {
      submitted_at: "desc",
    },
  });
}

// list the currently selected winners for a hackathon
export async function listWinningProjectsByHackathonId(hackathonID: string) {
  return await prisma.project.findMany({
    where: {
      hackathon_id: hackathonID,
      evaluations: {
        some: {
          is_winner: true,
        },
      },
    },
    include: buildProjectSubmissionInclude(),
    orderBy: {
      submitted_at: "desc",
    },
  });
}

// replace winner selections for a hackathon using the current evaluation-based winner model
export async function replaceHackathonWinners(
  hackathonID: string,
  projectIDs: string[],
) {
  const uniqueProjectIDs = [...new Set(projectIDs)];

  const selectedProjects = uniqueProjectIDs.length
    ? await prisma.project.findMany({
        where: {
          hackathon_id: hackathonID,
          project_id: {
            in: uniqueProjectIDs,
          },
        },
        include: {
          evaluations: true,
        },
      })
    : [];

  if (selectedProjects.length !== uniqueProjectIDs.length) {
    throw new Error(
      "One or more selected projects do not belong to this hackathon",
    );
  }

  const projectsWithoutEvaluations = selectedProjects.filter(
    (project: { evaluations: unknown[] }) => project.evaluations.length === 0,
  );

  if (projectsWithoutEvaluations.length > 0) {
    throw new Error(
      "Selected winners must already have at least one evaluation under the current winner model",
    );
  }

  await prisma.$transaction([
    prisma.projectEvaluation.updateMany({
      where: {
        project: {
          hackathon_id: hackathonID,
        },
      },
      data: {
        is_winner: false,
      },
    }),
    ...(uniqueProjectIDs.length > 0
      ? [
          prisma.projectEvaluation.updateMany({
            where: {
              project_id: {
                in: uniqueProjectIDs,
              },
            },
            data: {
              is_winner: true,
            },
          }),
        ]
      : []),
  ]);

  return await listWinningProjectsByHackathonId(hackathonID);
}

// add project contribution

// update simultaneously with creating/updating projects

export async function addProjectContributor(
  projectID: string,
  hackerID: string,
  roles: HackerRole[],
) {
  const contributor = await prisma.projectContributor.create({
    data: {
      project_id: projectID,
      hacker_id: hackerID,
      roles: roles ?? [],
    },
  });

  return contributor;
}

//get contribution by project id

export async function getProjectContributorsByProjectID(projectID: string) {
  const contributors = await prisma.projectContributor.findMany({
    where: {
      project_id: projectID,
    },
  });

  return contributors;
}

// get contribution by hackerID
export async function getProjectsByContributor(hackerID: string) {
  const contributions = await prisma.projectContributor.findMany({
    where: {
      hacker_id: hackerID,
    },
  });

  return contributions;
}

export async function listPortfolioProjectsByHackerId(hackerId: string) {
  return await prisma.project.findMany({
    where: {
      OR: [
        { hacker_id: hackerId },
        {
          contributors: {
            some: {
              hacker_id: hackerId,
            },
          },
        },
      ],
    },
    include: buildPortfolioProjectInclude(hackerId),
    orderBy: {
      submitted_at: "desc",
    },
  });
}

// update project contribution

export async function updateProjectContributor(
  projectID: string,
  hackerID: string,
  roles: HackerRole[],
) {
  const contributor = await prisma.projectContributor.update({
    where: {
      project_id_hacker_id: {
        project_id: projectID,
        hacker_id: hackerID,
      },
    },
    data: {
      roles: roles ?? undefined,
      updated_at: new Date(),
    },
  });

  return contributor;
}

export async function updatePortfolioProjectForHacker(
  hackerId: string,
  projectId: string,
  input: UpdatePortfolioProjectInput,
) {
  const existingProject = await prisma.project.findFirst({
    where: {
      project_id: projectId,
      OR: [
        { hacker_id: hackerId },
        {
          contributors: {
            some: {
              hacker_id: hackerId,
            },
          },
        },
      ],
    },
  });

  if (!existingProject) {
    return null;
  }

  if (
    input.visibility === undefined &&
    input.tech_stack === undefined &&
    input.roles === undefined
  ) {
    return await prisma.project.findUnique({
      where: { project_id: projectId },
      include: buildPortfolioProjectInclude(hackerId),
    });
  }

  await prisma.$transaction(async (tx) => {
    if (input.visibility !== undefined || input.tech_stack !== undefined) {
      await tx.project.update({
        where: { project_id: projectId },
        data: {
          tech_stack: input.tech_stack ?? undefined,
          updated_at: new Date(),
          visibility: input.visibility ?? undefined,
        },
      });
    }

    if (input.roles !== undefined) {
      await tx.projectContributor.upsert({
        where: {
          project_id_hacker_id: {
            hacker_id: hackerId,
            project_id: projectId,
          },
        },
        create: {
          hacker_id: hackerId,
          project_id: projectId,
          roles: input.roles,
        },
        update: {
          roles: input.roles,
          updated_at: new Date(),
        },
      });
    }
  });

  return await prisma.project.findUnique({
    where: { project_id: projectId },
    include: buildPortfolioProjectInclude(hackerId),
  });
}

// delete project contributions

export async function deleteProjectContributor(
  projectID: string,
  hackerID: string,
) {
  const contributor = await prisma.projectContributor.delete({
    where: {
      project_id_hacker_id: {
        project_id: projectID,
        hacker_id: hackerID,
      },
    },
  });

  return contributor;
}

// get public visible projects

export async function getPublicProjects() {
  const projects = await prisma.project.findMany({
    where: {
      visibility: Visibility.PUBLIC,
    },
  });

  return projects;
}

// get public+ recruiter visible projects
export async function getRecruiterVisibleAndPublicProjects() {
  const projects = await prisma.project.findMany({
    where: {
      visibility: {
        in: [Visibility.PUBLIC, Visibility.RECRUITER_ONLY],
      },
    },
  });

  return projects;
}
// update project visibility ( only permited by Hacker(SOLO projects), Team lead(Team projects))
export async function updateProjectVisibility(
  projectID: string,
  visibility: Visibility,
  requesterHackerID: string,
) {
  // get project with team info
  const project = await prisma.project.findUnique({
    where: { project_id: projectID },
    include: {
      team: true,
    },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  // SOLO project
  if (project.contribution_type === "SOLO") {
    if (project.hacker_id !== requesterHackerID) {
      throw new Error("Only the project owner can change visibility");
    }
  }

  // TEAM project
  if (project.contribution_type === "TEAM") {
    if (!project.team) {
      throw new Error("Team project is missing team");
    }

    if (project.team.team_lead !== requesterHackerID) {
      throw new Error("Only the team leader can change visibility");
    }
  }

  // update visibility
  const updatedProject = await prisma.project.update({
    where: {
      project_id: projectID,
    },
    data: {
      visibility: visibility,
      updated_at: new Date(),
    },
  });

  return updatedProject;
}
