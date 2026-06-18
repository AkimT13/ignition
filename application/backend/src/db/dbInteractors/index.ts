// USERS
export {
  createUserAndCredential,
  getUserById,
  getUserByClerkId,
  syncUserFromClerk,
  getAllUsers,
  findUserByEmailOrUsername,
  updateUser,
  updateUserProfileFields,
  deleteUser,
  createHackerProfile,
  getHackerProfileByUserId,
  updateHackerProfile,
  deleteHackerProfile,
  updateHackerProfileVisibility,
  updateHackerProfileRoles,
  updateHackerProfileSkills,
  updateHackerProfileRegions,
  getAllPublicHackers,
  getRecruiterVisibleHackers,
} from "./users.js";

export type {
  HackerProfileInput,
  UpdateUserProfileInput,
} from "./users.js";

// RECRUITERS
export {
  createRecruiterPreference,
  updateRecruiterPreference,
  getRecruiterPreferenceByUserId,
  deleteRecruiterPreference,
} from "./recruiters.js";

export {
  listRecommendedCandidates,
  searchRecruiterCandidates,
} from "./recruiterCandidates.js";

export type {
  RecruiterCandidate,
  RecruiterCandidateProject,
  RecruiterCandidateSearchFilters,
} from "./recruiterCandidates.js";

// ORGANIZATIONS
export {
  createOrganization,
  getAllOrganizations,
  getOrganizationByID,
  getOrganizationMembership,
  getOrganizationsByOwner,
  getOrganizationsByMember,
  getOrganizationRoleForUser,
  addOrgMember,
  joinOrganization,
  updateOrganization,
  updateOrgMember,
} from "./organizations.js";

// HACKATHON LIFECYCLE
export {
  listHackathons,
  getHackathonById,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  createHackathonApplication,
  getHackathonApplicationsByID,
  updateHackathonApplication,
  deleteHackathonApplicationsByID,
} from "./hackathons.js";

export {
  ParticipationError,
  getHackathonParticipationState,
  registerForHackathon,
  withdrawFromHackathon,
  createHackathonTeamForUser,
  joinHackathonTeamForUser,
  leaveHackathonTeamForUser,
  removeHackathonTeamMemberForUser,
  listMyHackathonParticipations,
  listHackathonParticipants,
} from "./hackathonParticipation.js";

export type {
  CreateHackathonTeamInput,
  ParticipantProfileInput,
  RegisterForHackathonInput,
} from "./hackathonParticipation.js";

// TEAMS
export {
  createTeam,
  updateTeam,
  deleteTeam,
  getTeamById,
  addTeamMember,
  leaveTeam,
  removeFromTeam,
} from "./teams.js";

// PROJECTS
export {
  createProject,
  getProjectById,
  listProjectSubmissionsByHackathonId,
  getProjectSubmissionById,
  updateProject,
  deleteProjectById,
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
  listPortfolioProjectsByHackerId,
  updateProjectContributor,
  updatePortfolioProjectForHacker,
  deleteProjectContributor,
  getPublicProjects,
  getRecruiterVisibleAndPublicProjects,
  updateProjectVisibility,
} from "./projects.js";

export type {
  UpdatePortfolioProjectInput,
} from "./projects.js";
