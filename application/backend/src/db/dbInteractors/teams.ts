import prisma from "../../db/prisma.js";

// team interactors

// create team
export async function createTeam(teamJson: any) {
  const team = await prisma.team.create({
    data: {
      hackathon_id: teamJson.hackathon_id,
      name: teamJson.name,
      team_code: teamJson.team_code,
      team_lead: teamJson.team_lead,
      created_by: teamJson.created_by,
      capacity: teamJson.capacity,
      status: teamJson.status ?? "ACCEPTING",
    },
  });
  return team;
}

// update team
export async function updateTeam(teamJson: any, teamID: string) {
  const team = await prisma.team.update({
    where: { team_id: teamID },
    data: {
      hackathon_id: teamJson.hackathon_id,
      name: teamJson.name,
      team_code: teamJson.team_code,
      team_lead: teamJson.team_lead,
      created_by: teamJson.created_by,
      capacity: teamJson.capacity,
      status: teamJson.status ?? "ACCEPTING",
    },
  });
  return team;
}

// delete team
export async function deleteTeam(teamID: string) {
  const team = await prisma.team.delete({
    where: {
      team_id: teamID,
    },
  });
  return team;
}

// get team by id
export async function getTeamById(teamID: string) {
  const team = await prisma.team.findUnique({
    where: {
      team_id: teamID,
    },
  });
  return team;
}

// add team member
export async function addTeamMember(teamID: string, hackerID: string) {
  const teamMember = await prisma.teamMember.create({
    data: {
      team_id: teamID,
      hacker_id: hackerID,
      status: "ACTIVE",
      joined_at: new Date(),
    },
  });

  return teamMember;
}

// leave team
export async function leaveTeam(teamID: string, hackerID: string) {
  const teamMember = await prisma.teamMember.update({
    where: {
      team_id_hacker_id: {
        team_id: teamID,
        hacker_id: hackerID,
      },
    },
    data: {
      status: "LEFT",
      left_at: new Date(),
    },
  });

  return teamMember;
}

// remove from team
export async function removeFromTeam(teamID: string, hackerID: string) {
  const teamMember = await prisma.teamMember.update({
    where: {
      team_id_hacker_id: {
        team_id: teamID,
        hacker_id: hackerID,
      },
    },
    data: {
      status: "REMOVED",
      left_at: new Date(),
    },
  });

  return teamMember;
}
