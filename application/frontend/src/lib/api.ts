/**
 * Shared frontend API client for the hackathon platform. Pages call these
 * helpers so auth, request formatting, and domain typing stay consistent.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type OrganizationRole = "OWNER" | "ADMIN" | "JUDGE" | "MEMBER";
export type VisibilityValue = "PRIVATE" | "RECRUITER_ONLY" | "PUBLIC";
export type SkillValue =
  | "JAVASCRIPT"
  | "TYPESCRIPT"
  | "PYTHON"
  | "JAVA"
  | "REACT"
  | "NODEJS"
  | "AWS"
  | "DOCKER"
  | "SQL"
  | "POSTGRES";
export type HackerRoleValue =
  | "FRONTEND"
  | "BACKEND"
  | "FULLSTACK"
  | "MOBILE"
  | "DATA_SCIENTIST"
  | "ML_ENGINEER"
  | "DEVOPS";
export type RegionValue =
  | "SAN_FRANCISCO"
  | "SAN_JOSE"
  | "OAKLAND"
  | "BERKELEY"
  | "FREMONT"
  | "PALO_ALTO"
  | "MOUNTAIN_VIEW"
  | "SUNNYVALE"
  | "SANTA_CLARA"
  | "REDWOOD_CITY"
  | "SAN_MATEO";
export type TechStackValue =
  | "MERN"
  | "MEAN"
  | "DJANGO"
  | "SPRING_BOOT"
  | "FLASK"
  | "NEXTJS"
  | "REACT_NATIVE"
  | "AWS_STACK";

export const VISIBILITY_OPTIONS: VisibilityValue[] = [
  "PRIVATE",
  "RECRUITER_ONLY",
  "PUBLIC",
];
export const SKILL_OPTIONS: SkillValue[] = [
  "JAVASCRIPT",
  "TYPESCRIPT",
  "PYTHON",
  "JAVA",
  "REACT",
  "NODEJS",
  "AWS",
  "DOCKER",
  "SQL",
  "POSTGRES",
];
export const HACKER_ROLE_OPTIONS: HackerRoleValue[] = [
  "FRONTEND",
  "BACKEND",
  "FULLSTACK",
  "MOBILE",
  "DATA_SCIENTIST",
  "ML_ENGINEER",
  "DEVOPS",
];
export const REGION_OPTIONS: RegionValue[] = [
  "SAN_FRANCISCO",
  "SAN_JOSE",
  "OAKLAND",
  "BERKELEY",
  "FREMONT",
  "PALO_ALTO",
  "MOUNTAIN_VIEW",
  "SUNNYVALE",
  "SANTA_CLARA",
  "REDWOOD_CITY",
  "SAN_MATEO",
];
export const TECH_STACK_OPTIONS: TechStackValue[] = [
  "MERN",
  "MEAN",
  "DJANGO",
  "SPRING_BOOT",
  "FLASK",
  "NEXTJS",
  "REACT_NATIVE",
  "AWS_STACK",
];

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `API error: ${res.status}`);
  }
  return res.json();
}

/** Authenticated fetch — includes the Clerk session token as a Bearer token. */
async function authFetch<T>(
  path: string,
  token: string,
  options?: RequestInit,
): Promise<T> {
  return apiFetch<T>(path, {
    ...options,
    headers: {
      ...options?.headers,
      Authorization: `Bearer ${token}`,
    },
  });
}

// --- Types matching backend Prisma models ---

export interface Organization {
  organization_id: string;
  name: string;
  owner_id: string;
  website: string | null;
  logo_url: string | null;
  contact_email: string;
  contact_phone: string;
  location: string | null;
  description: string;
  created_at: string;
  updated_at: string | null;
  owner?: User;
  members?: OrgMember[];
  hackathons?: Hackathon[];
}

export interface OrgWithRole extends Organization {
  role: OrganizationRole;
}

export interface OrgMember {
  member_id: string;
  organization_id: string;
  role: OrganizationRole;
  created_at: string;
  updated_at: string | null;
  user?: User;
  member?: User;
}

export interface User {
  user_id: string;
  username: string;
  email: string;
  avatar: string | null;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  bio: string | null;
  github: string | null;
  linkedin: string | null;
  location: string | null;
  portfolio: string | null;
  resume: string | null;
  telephone: string;
  status: string;
  is_recruiter: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface HackerProfile {
  hacker_id: string;
  user_id: string;
  school: string;
  grad_year: number;
  level_of_study: string | null;
  visibility: VisibilityValue;
  skills: SkillValue[];
  roles: HackerRoleValue[];
  regions: RegionValue[];
  created_at: string;
  updated_at: string | null;
  user?: User;
}

export type Skill = SkillValue;
export type HackerRole = HackerRoleValue;
export type Region = RegionValue;
export type TechStack = TechStackValue;

export interface RecruiterPreferenceInput {
  target_skills: Skill[];
  target_tech_stack: TechStack[];
  target_roles: HackerRole[];
  target_locations: Region[];
  remote_ok: boolean;
  grad_year_min?: number | null;
  grad_year_max?: number | null;
  prioritize_winners: boolean;
  min_average_score?: number | null;
}

export interface MyHackerProfile {
  grad_year: number;
  level_of_study: string | null;
  region: RegionValue | null;
  roles: HackerRoleValue[];
  school: string;
  skills: SkillValue[];
  user_id: string;
  visibility: VisibilityValue;
}

export interface Hackathon {
  hackathon_id: string;
  organization_id: string;
  name: string;
  description: string;
  theme: string | null;
  tracks: string[];
  start_date: string;
  end_date: string;
  location: string | null;
  type: "ONLINE" | "IN_PERSON" | "HYBRID";
  rules: string | null;
  prizes: string | null;
  capacity: number | null;
  status: "OPEN" | "LIVE" | "CLOSED";
  is_published: boolean;
  participation_type: "SOLO" | "TEAM" | "BOTH";
  created_at: string;
  updated_at: string | null;
  organization?: Organization;
}

export interface HackathonApplication {
  hackathon_application_id: string;
  hackathon_id: string;
  hacker_id: string | null;
  team_id: string | null;
  application_type: "SOLO" | "TEAM";
  status: "APPLIED" | "ACCEPTED" | "WAITLISTED" | "REJECTED" | "CLOSED";
  answers: Record<string, unknown> | null;
  applied_at: string;
  updated_at: string | null;
}

export interface Team {
  team_id: string;
  hackathon_id: string;
  name: string;
  team_code: string;
  team_lead: string;
  created_by: string;
  capacity: number;
  status: "ACCEPTING" | "FULL";
  created_at: string;
  updated_at: string | null;
}

export interface ProjectEvaluation {
  project_evaluation_id: string;
  project_id: string;
  judge_id: string;
  score: number | null;
  feedback: string | null;
  is_winner: boolean;
  created_at: string;
  updated_at: string | null;
  judge?: User;
}

export interface ProjectSubmission {
  project_id: string;
  hackathon_id: string;
  application_id: string;
  team_id: string | null;
  hacker_id: string | null;
  contribution_type: "SOLO" | "TEAM";
  contribution_breakdown: Record<string, unknown> | null;
  title: string;
  description: string;
  github_url: string | null;
  demo_url: string | null;
  presentation_url: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string | null;
  hackathon?: Hackathon;
  application?: HackathonApplication;
  team?: Team | null;
  hacker?: HackerProfile | null;
  evaluations?: ProjectEvaluation[];
}

export interface PortfolioProject {
  average_score: number | null;
  contribution_type: "SOLO" | "TEAM";
  created_at: string;
  demo_url: string | null;
  description: string;
  github_url: string | null;
  hackathon: {
    hackathon_id: string;
    name: string;
    organization_name: string | null;
  };
  is_winner: boolean;
  presentation_url: string | null;
  project_id: string;
  roles: HackerRoleValue[];
  submitted_at: string;
  tech_stack: TechStackValue[];
  title: string;
  updated_at: string | null;
  visibility: VisibilityValue;
}

export interface CandidateMatchBreakdown {
  grad_year: number;
  location: number;
  performance: number;
  skills: number;
  tech_stack: number;
}

export interface RecruiterCandidateProject {
  average_score: number | null;
  demo_url: string | null;
  description: string;
  github_url: string | null;
  hackathon: {
    hackathon_id: string;
    name: string;
    organization_name: string | null;
  };
  is_winner: boolean;
  presentation_url: string | null;
  project_id: string;
  roles: HackerRoleValue[];
  submitted_at: string;
  tech_stack: TechStackValue[];
  title: string;
}

export interface RecruiterCandidate {
  avatar: string | null;
  bio: string | null;
  github: string | null;
  grad_year: number;
  hacker_id: string;
  level_of_study: string | null;
  linkedin: string | null;
  match_breakdown?: CandidateMatchBreakdown;
  match_score?: number;
  name: string;
  portfolio: string | null;
  projects: RecruiterCandidateProject[];
  regions: RegionValue[];
  roles: HackerRoleValue[];
  school: string;
  skills: SkillValue[];
  user_id: string;
}

export interface CandidateSearchFilters {
  grad_year_max?: number;
  grad_year_min?: number;
  keyword?: string;
  limit?: number;
  locations?: RegionValue[];
  min_average_score?: number;
  roles?: HackerRoleValue[];
  skills?: SkillValue[];
  tech_stack?: TechStackValue[];
  winner_only?: boolean;
}

export interface SaveSubmissionScoreInput {
  score: number;
  feedback?: string;
}

export interface CreateProjectSubmissionInput {
  title: string;
  description: string;
  contribution_type: "SOLO" | "TEAM";
  application_id: string;
  team_id?: string | null;
  hacker_id?: string | null;
  github_url?: string | null;
  demo_url?: string | null;
  presentation_url?: string | null;
  contribution_breakdown?: Record<string, unknown> | null;
}

export interface UpdateHackathonWinnersInput {
  projectIds: string[];
}

export interface ParticipantProfileInput {
  school: string;
  grad_year: number;
  level_of_study?: string | null;
  skills?: string[];
}

export interface HackathonRegistrationAnswers {
  motivation: string;
  goals: string;
  notes?: string | null;
}

export interface HackathonRegistration {
  hackathon_application_id: string;
  hacker_id: string | null;
  application_type: "SOLO" | "TEAM";
  status: "APPLIED" | "ACCEPTED" | "WAITLISTED" | "REJECTED" | "CLOSED";
  answers: HackathonRegistrationAnswers | null;
  applied_at: string;
  updated_at: string | null;
}

export interface HackathonParticipant {
  hacker_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  joined_at: string;
}

export interface PublicParticipant {
  user_id: string;
  first_name: string;
  last_name: string;
  joined_at: string;
}

export interface PublicParticipantTeam {
  team_id: string;
  name: string;
  members: PublicParticipant[];
}

export interface HackathonParticipantsResponse {
  summary: {
    total: number;
    teams: number;
    solo: number;
  };
  teams: PublicParticipantTeam[];
  solo: PublicParticipant[];
}

export interface HackathonTeam {
  team_id: string;
  hackathon_id: string;
  name: string;
  team_code: string;
  capacity: number;
  member_count: number;
  status: "ACCEPTING" | "FULL";
  is_creator: boolean;
  is_lead: boolean;
  can_join: boolean;
  members: HackathonParticipant[];
}

export interface MyProjectSubmissionSummary {
  project_id: string;
  title: string;
  created_at: string;
}

export interface HackathonParticipationState {
  requires_profile: boolean;
  is_registered: boolean;
  can_register: boolean;
  can_withdraw: boolean;
  can_create_team: boolean;
  eligibility_message: string | null;
  registration: HackathonRegistration | null;
  current_team: HackathonTeam | null;
  available_teams: HackathonTeam[];
  existing_submission: MyProjectSubmissionSummary | null;
}

export interface MyHackathonParticipation {
  hackathon: Hackathon;
  registration: HackathonRegistration;
  current_team: HackathonTeam | null;
  can_withdraw: boolean;
  existing_submission: MyProjectSubmissionSummary | null;
}

export interface RegisterForHackathonInput {
  profile?: ParticipantProfileInput;
  answers: HackathonRegistrationAnswers;
}

export interface CreateHackathonTeamInput {
  name: string;
  capacity: number;
}

export interface BootstrapUserInput {
  email: string;
  first_name: string;
  is_recruiter?: boolean;
  last_name: string;
  recruiter_preferences?: RecruiterPreferenceInput;
  telephone: string;
  username: string;
}

export interface UpdateMyHackerProfileInput {
  bio?: string | null;
  grad_year: number;
  github?: string | null;
  level_of_study?: string | null;
  linkedin?: string | null;
  location?: string | null;
  portfolio?: string | null;
  resume?: string | null;
  region: RegionValue;
  roles: HackerRoleValue[];
  school: string;
  skills: SkillValue[];
  visibility: VisibilityValue;
}

export interface UpdatePortfolioProjectInput {
  roles: HackerRoleValue[];
  tech_stack: TechStackValue[];
  visibility: VisibilityValue;
}

export interface CreateHackathonInput {
  capacity?: number;
  description: string;
  end_date: string;
  location?: string;
  name: string;
  organizationId: string;
  participation_type?: string;
  prizes?: string;
  rules?: string;
  start_date: string;
  theme?: string;
  tracks?: string[];
  type: string;
}

export interface UpdateHackathonInput {
  [key: string]: unknown;
}

export interface OrganizationInput {
  contact_email: string;
  contact_phone: string;
  description: string;
  location?: string;
  logo_url?: string;
  name: string;
  website?: string;
}

// --- Auth (protected) ---

export function bootstrapUser(
  token: string,
  data: BootstrapUserInput,
): Promise<User> {
  return authFetch<User>("/me/bootstrap", token, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getMe(token: string): Promise<User> {
  return authFetch<User>("/me", token);
}

export function getMyHackerProfile(
  token: string,
): Promise<MyHackerProfile | null> {
  return authFetch<MyHackerProfile | null>("/me/hacker-profile", token);
}

export function saveMyHackerProfile(
  token: string,
  data: UpdateMyHackerProfileInput,
): Promise<MyHackerProfile> {
  return authFetch<MyHackerProfile>("/me/hacker-profile", token, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getMyOrganizations(token: string): Promise<OrgWithRole[]> {
  return authFetch<OrgWithRole[]>("/me/organizations", token);
}

export async function getMyParticipations(
  token: string,
): Promise<MyHackathonParticipation[]> {
  return authFetch<MyHackathonParticipation[]>("/me/participations", token);
}

export function getMyPortfolioProjects(
  token: string,
): Promise<PortfolioProject[]> {
  return authFetch<PortfolioProject[]>("/me/portfolio/projects", token);
}

export function updateMyPortfolioProject(
  token: string,
  projectId: string,
  data: UpdatePortfolioProjectInput,
): Promise<PortfolioProject> {
  return authFetch<PortfolioProject>(
    `/me/portfolio/projects/${projectId}`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}

export function getRecruiterCandidateRecommendations(
  token: string,
  limit = 10,
): Promise<RecruiterCandidate[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  return authFetch<RecruiterCandidate[]>(
    `/recruiter/candidates/recommendations?${params.toString()}`,
    token,
  );
}

function appendArrayParam<T extends string>(
  params: URLSearchParams,
  key: string,
  values?: T[],
) {
  if (values && values.length > 0) {
    params.set(key, values.join(","));
  }
}

export function searchRecruiterCandidates(
  token: string,
  filters: CandidateSearchFilters,
): Promise<RecruiterCandidate[]> {
  const params = new URLSearchParams();

  appendArrayParam(params, "roles", filters.roles);
  appendArrayParam(params, "skills", filters.skills);
  appendArrayParam(params, "tech_stack", filters.tech_stack);
  appendArrayParam(params, "locations", filters.locations);

  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.grad_year_min !== undefined) {
    params.set("grad_year_min", String(filters.grad_year_min));
  }
  if (filters.grad_year_max !== undefined) {
    params.set("grad_year_max", String(filters.grad_year_max));
  }
  if (filters.min_average_score !== undefined) {
    params.set("min_average_score", String(filters.min_average_score));
  }
  if (filters.winner_only !== undefined) {
    params.set("winner_only", String(filters.winner_only));
  }
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));

  const query = params.toString();
  return authFetch<RecruiterCandidate[]>(
    `/recruiter/candidates/search${query ? `?${query}` : ""}`,
    token,
  );
}

// --- Hackathons ---

export interface HackathonFilters {
  status?: string;
  type?: string;
  participationType?: string;
  isPublished?: string;
  startsAfter?: string;
  startsBefore?: string;
  limit?: number;
  organizationId?: string;
}

export async function getHackathons(
  filters?: HackathonFilters,
): Promise<Hackathon[]> {
  const params = new URLSearchParams();
  if (filters) {
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") {
        params.set(key, String(value));
      }
    }
  }
  const query = params.toString();
  return apiFetch<Hackathon[]>(`/hackathons${query ? `?${query}` : ""}`);
}

export async function getHackathon(id: string): Promise<Hackathon> {
  return apiFetch<Hackathon>(`/hackathons/${id}`);
}

export async function createHackathon(
  token: string,
  data: CreateHackathonInput,
): Promise<Hackathon> {
  return authFetch<Hackathon>("/hackathons", token, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateHackathon(
  token: string,
  id: string,
  data: UpdateHackathonInput,
): Promise<Hackathon> {
  return authFetch<Hackathon>(`/hackathons/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function getHackathonSubmissions(
  token: string,
  hackathonId: string,
): Promise<ProjectSubmission[]> {
  return authFetch<ProjectSubmission[]>(
    `/hackathons/${hackathonId}/submissions`,
    token,
  );
}

export async function createProjectSubmission(
  token: string,
  hackathonId: string,
  data: CreateProjectSubmissionInput,
): Promise<ProjectSubmission> {
  return authFetch<ProjectSubmission>(
    `/hackathons/${hackathonId}/projects/`,
    token,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export async function getHackathonParticipationState(
  token: string,
  hackathonId: string,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/participation`,
    token,
  );
}

export async function getHackathonSubmission(
  token: string,
  hackathonId: string,
  submissionId: string,
): Promise<ProjectSubmission> {
  return authFetch<ProjectSubmission>(
    `/hackathons/${hackathonId}/submissions/${submissionId}`,
    token,
  );
}

export async function saveHackathonSubmissionScore(
  token: string,
  hackathonId: string,
  submissionId: string,
  data: SaveSubmissionScoreInput,
): Promise<ProjectEvaluation> {
  return authFetch<ProjectEvaluation>(
    `/hackathons/${hackathonId}/submissions/${submissionId}/score`,
    token,
    {
      method: "PUT",
      body: JSON.stringify(data),
    },
  );
}

export async function registerForHackathon(
  token: string,
  hackathonId: string,
  data: RegisterForHackathonInput,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/participation`,
    token,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export async function getHackathonWinnerCandidates(
  token: string,
  hackathonId: string,
): Promise<ProjectSubmission[]> {
  return authFetch<ProjectSubmission[]>(
    `/hackathons/${hackathonId}/winner-candidates`,
    token,
  );
}

export async function getHackathonWinners(
  hackathonId: string,
): Promise<ProjectSubmission[]> {
  return apiFetch<ProjectSubmission[]>(`/hackathons/${hackathonId}/winners`);
}

export async function getHackathonParticipants(
  hackathonId: string,
): Promise<HackathonParticipantsResponse> {
  return apiFetch<HackathonParticipantsResponse>(
    `/hackathons/${hackathonId}/participants`,
  );
}

export async function updateHackathonWinners(
  token: string,
  hackathonId: string,
  data: UpdateHackathonWinnersInput,
): Promise<ProjectSubmission[]> {
  return authFetch<ProjectSubmission[]>(
    `/hackathons/${hackathonId}/winners`,
    token,
    {
      method: "PUT",
      body: JSON.stringify(data),
    },
  );
}

export async function withdrawFromHackathon(
  token: string,
  hackathonId: string,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/participation`,
    token,
    {
      method: "DELETE",
    },
  );
}

export async function createHackathonTeam(
  token: string,
  hackathonId: string,
  data: CreateHackathonTeamInput,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/teams`,
    token,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export async function joinHackathonTeam(
  token: string,
  hackathonId: string,
  teamId: string,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/teams/${teamId}/join`,
    token,
    {
      method: "POST",
    },
  );
}

export async function leaveHackathonTeam(
  token: string,
  hackathonId: string,
  teamId: string,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/teams/${teamId}/leave`,
    token,
    {
      method: "POST",
    },
  );
}

export async function removeHackathonTeamMember(
  token: string,
  hackathonId: string,
  teamId: string,
  memberHackerId: string,
): Promise<HackathonParticipationState> {
  return authFetch<HackathonParticipationState>(
    `/hackathons/${hackathonId}/teams/${teamId}/members/${memberHackerId}/remove`,
    token,
    {
      method: "POST",
    },
  );
}
// --- Organizations ---

export async function getOrganizations(): Promise<Organization[]> {
  return apiFetch<Organization[]>("/organizations");
}

export async function getOrganization(orgId: string): Promise<Organization> {
  return apiFetch<Organization>(`/organizations/${orgId}`);
}

export function createOrganization(
  token: string,
  data: OrganizationInput,
): Promise<Organization> {
  return authFetch<Organization>("/organizations", token, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateOrganization(
  token: string,
  orgId: string,
  data: OrganizationInput,
): Promise<Organization> {
  return authFetch<Organization>(`/organizations/${orgId}`, token, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function addOrgMember(
  token: string,
  orgId: string,
  identifier: string,
  role: OrganizationRole,
): Promise<OrgMember> {
  return authFetch<OrgMember>(`/organizations/${orgId}/members`, token, {
    method: "POST",
    body: JSON.stringify({ identifier, role }),
  });
}

export function joinOrganization(
  token: string,
  orgId: string,
): Promise<OrgMember> {
  return authFetch<OrgMember>(`/organizations/${orgId}/join`, token, {
    method: "POST",
  });
}

export function updateOrgMemberRole(
  token: string,
  orgId: string,
  userId: string,
  role: OrganizationRole,
): Promise<OrgMember> {
  return authFetch<OrgMember>(`/organizations/${orgId}/members/${userId}`, token, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}
