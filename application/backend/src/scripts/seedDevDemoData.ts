import {
  ApplicationStatus,
  ApplicationType,
  ContributionType,
  HackathonStatus,
  HackathonType,
  HackerRole,
  OrganizationMemberRole,
  ParticipationType,
  Region,
  Skill,
  TeamStatus,
  TeamMemberStatus,
  TechStack,
  UserStatus,
  Visibility,
  type HackerProfile,
  type Hackathon,
  type Organization,
  type Team,
  type User,
} from "../generated/prisma/client.js";
import prisma from "../db/prisma.js";

const PREFIX = "dev_demo";

type CandidateSeed = {
  bio: string;
  firstName: string;
  gradYear: number;
  lastName: string;
  level: string;
  location: string;
  regions: Region[];
  roles: HackerRole[];
  school: string;
  skills: Skill[];
  visibility: Visibility;
};

type CandidateRecord = {
  profile: HackerProfile;
  seed: CandidateSeed;
  user: User;
};

type ProjectSeed = {
  averageScore: number;
  candidateIndexes: number[];
  description: string;
  hackathonKey: string;
  isWinner?: boolean;
  roles: HackerRole[];
  techStack: TechStack[];
  title: string;
  type: ContributionType;
  visibility?: Visibility;
};

const candidateSeeds: CandidateSeed[] = [
  {
    bio: "Frontend engineer focused on polished React, TypeScript, and accessible product experiences.",
    firstName: "Maya",
    gradYear: 2027,
    lastName: "Chen",
    level: "Undergraduate",
    location: "San Francisco, CA",
    regions: [Region.SAN_FRANCISCO],
    roles: [HackerRole.FRONTEND, HackerRole.FULLSTACK],
    school: "San Francisco State University",
    skills: [Skill.REACT, Skill.TYPESCRIPT, Skill.JAVASCRIPT, Skill.NODEJS],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Full-stack builder who enjoys data-heavy products, APIs, and recruiter-facing workflows.",
    firstName: "Priya",
    gradYear: 2028,
    lastName: "Patel",
    level: "Graduate",
    location: "Oakland, CA",
    regions: [Region.OAKLAND, Region.BERKELEY],
    roles: [HackerRole.FULLSTACK, HackerRole.BACKEND],
    school: "UC Berkeley",
    skills: [Skill.REACT, Skill.TYPESCRIPT, Skill.SQL, Skill.POSTGRES],
    visibility: Visibility.RECRUITER_ONLY,
  },
  {
    bio: "Mobile-first hacker building React Native apps for health, events, and student communities.",
    firstName: "Sofia",
    gradYear: 2026,
    lastName: "Ramirez",
    level: "Undergraduate",
    location: "San Mateo, CA",
    regions: [Region.SAN_MATEO],
    roles: [HackerRole.MOBILE, HackerRole.FRONTEND],
    school: "San Jose State University",
    skills: [Skill.REACT, Skill.JAVASCRIPT, Skill.SQL],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Backend and DevOps candidate with AWS, Docker, Python, and Java experience.",
    firstName: "Noah",
    gradYear: 2027,
    lastName: "Williams",
    level: "Undergraduate",
    location: "San Jose, CA",
    regions: [Region.SAN_JOSE],
    roles: [HackerRole.BACKEND, HackerRole.DEVOPS],
    school: "Santa Clara University",
    skills: [Skill.PYTHON, Skill.JAVA, Skill.AWS, Skill.DOCKER],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "ML engineer interested in evaluation tooling, data apps, and model-powered learning systems.",
    firstName: "Aisha",
    gradYear: 2026,
    lastName: "Khan",
    level: "Graduate",
    location: "Palo Alto, CA",
    regions: [Region.PALO_ALTO, Region.MOUNTAIN_VIEW],
    roles: [HackerRole.ML_ENGINEER, HackerRole.DATA_SCIENTIST],
    school: "Stanford University",
    skills: [Skill.PYTHON, Skill.AWS, Skill.SQL, Skill.POSTGRES],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Full-stack engineer with strong product sense and experience shipping MERN prototypes.",
    firstName: "Ethan",
    gradYear: 2028,
    lastName: "Brooks",
    level: "Undergraduate",
    location: "Sunnyvale, CA",
    regions: [Region.SUNNYVALE, Region.SANTA_CLARA],
    roles: [HackerRole.FULLSTACK, HackerRole.FRONTEND],
    school: "San Jose State University",
    skills: [Skill.REACT, Skill.NODEJS, Skill.JAVASCRIPT, Skill.POSTGRES],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Data scientist who turns messy public datasets into clear dashboards and decision tools.",
    firstName: "Grace",
    gradYear: 2027,
    lastName: "Lee",
    level: "Undergraduate",
    location: "Berkeley, CA",
    regions: [Region.BERKELEY, Region.OAKLAND],
    roles: [HackerRole.DATA_SCIENTIST, HackerRole.BACKEND],
    school: "UC Berkeley",
    skills: [Skill.PYTHON, Skill.SQL, Skill.POSTGRES, Skill.AWS],
    visibility: Visibility.RECRUITER_ONLY,
  },
  {
    bio: "DevOps-focused hacker building deployment pipelines, observability tools, and cloud infra demos.",
    firstName: "Lucas",
    gradYear: 2026,
    lastName: "Nguyen",
    level: "Undergraduate",
    location: "Fremont, CA",
    regions: [Region.FREMONT],
    roles: [HackerRole.DEVOPS, HackerRole.BACKEND],
    school: "Cal State East Bay",
    skills: [Skill.AWS, Skill.DOCKER, Skill.PYTHON, Skill.SQL],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Frontend designer-developer focused on dashboards, design systems, and readable interfaces.",
    firstName: "Emma",
    gradYear: 2029,
    lastName: "Johnson",
    level: "Undergraduate",
    location: "Redwood City, CA",
    regions: [Region.REDWOOD_CITY, Region.PALO_ALTO],
    roles: [HackerRole.FRONTEND],
    school: "Cañada College",
    skills: [Skill.REACT, Skill.TYPESCRIPT, Skill.JAVASCRIPT],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Backend engineer interested in civic data, Postgres schemas, and API reliability.",
    firstName: "Daniel",
    gradYear: 2027,
    lastName: "Martinez",
    level: "Undergraduate",
    location: "San Francisco, CA",
    regions: [Region.SAN_FRANCISCO],
    roles: [HackerRole.BACKEND],
    school: "San Francisco State University",
    skills: [Skill.JAVA, Skill.SQL, Skill.POSTGRES, Skill.DOCKER],
    visibility: Visibility.RECRUITER_ONLY,
  },
  {
    bio: "Mobile and full-stack candidate building event apps and team collaboration tools.",
    firstName: "Olivia",
    gradYear: 2028,
    lastName: "Brown",
    level: "Undergraduate",
    location: "Mountain View, CA",
    regions: [Region.MOUNTAIN_VIEW, Region.SUNNYVALE],
    roles: [HackerRole.MOBILE, HackerRole.FULLSTACK],
    school: "Foothill College",
    skills: [Skill.REACT, Skill.NODEJS, Skill.TYPESCRIPT, Skill.SQL],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "ML and backend hacker who likes building recommendation systems and lightweight analytics.",
    firstName: "Marcus",
    gradYear: 2026,
    lastName: "Wilson",
    level: "Graduate",
    location: "Santa Clara, CA",
    regions: [Region.SANTA_CLARA, Region.SAN_JOSE],
    roles: [HackerRole.ML_ENGINEER, HackerRole.BACKEND],
    school: "Santa Clara University",
    skills: [Skill.PYTHON, Skill.JAVA, Skill.AWS, Skill.POSTGRES],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Full-stack developer with a focus on accessible tools for students and mentors.",
    firstName: "Nina",
    gradYear: 2027,
    lastName: "Shah",
    level: "Undergraduate",
    location: "San Mateo, CA",
    regions: [Region.SAN_MATEO, Region.REDWOOD_CITY],
    roles: [HackerRole.FULLSTACK],
    school: "College of San Mateo",
    skills: [Skill.REACT, Skill.NODEJS, Skill.SQL, Skill.TYPESCRIPT],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Cloud-minded engineer building secure APIs, containerized services, and monitoring workflows.",
    firstName: "Caleb",
    gradYear: 2029,
    lastName: "Davis",
    level: "Undergraduate",
    location: "San Jose, CA",
    regions: [Region.SAN_JOSE],
    roles: [HackerRole.DEVOPS, HackerRole.FULLSTACK],
    school: "San Jose State University",
    skills: [Skill.AWS, Skill.DOCKER, Skill.NODEJS, Skill.TYPESCRIPT],
    visibility: Visibility.PUBLIC,
  },
  {
    bio: "Data and frontend hybrid who builds visualizations for sustainability and education projects.",
    firstName: "Zoe",
    gradYear: 2028,
    lastName: "Taylor",
    level: "Undergraduate",
    location: "Oakland, CA",
    regions: [Region.OAKLAND, Region.BERKELEY],
    roles: [HackerRole.DATA_SCIENTIST, HackerRole.FRONTEND],
    school: "Mills College at Northeastern",
    skills: [Skill.PYTHON, Skill.REACT, Skill.SQL, Skill.JAVASCRIPT],
    visibility: Visibility.PUBLIC,
  },
];

const hackathonSeeds = [
  {
    key: "ai-launch",
    name: "AI Launch Weekend",
    description:
      "Build practical AI assistants, workflow automations, and evaluation tools for real users.",
    end: "2026-05-17T23:00:00.000Z",
    location: "San Francisco, CA",
    org: 0,
    participation: ParticipationType.BOTH,
    prizes: "$5,000 in cloud credits and sponsor interviews for top teams.",
    rules: "Projects must be started during the event and include a public demo.",
    start: "2026-05-15T17:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "AI",
    tracks: ["AI", "Web", "Product"],
    type: HackathonType.HYBRID,
  },
  {
    key: "civic-data",
    name: "Civic Data Challenge",
    description:
      "Create dashboards, maps, and public-service workflows from open government datasets.",
    end: "2026-05-24T22:00:00.000Z",
    location: "Oakland, CA",
    org: 1,
    participation: ParticipationType.TEAM,
    prizes: "Mentorship from civic technology leaders and $3,000 in prizes.",
    rules: "Use at least one open civic dataset and explain the community impact.",
    start: "2026-05-22T18:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Civic Tech",
    tracks: ["Data", "Maps", "Public Good"],
    type: HackathonType.IN_PERSON,
  },
  {
    key: "climate",
    name: "Climate Tech Sprint",
    description:
      "Prototype tools for climate literacy, carbon tracking, and local sustainability programs.",
    end: "2026-06-07T22:00:00.000Z",
    location: "Online",
    org: 1,
    participation: ParticipationType.BOTH,
    prizes: "$2,500 in sustainability grants for winning projects.",
    rules: "Submissions should identify a measurable environmental outcome.",
    start: "2026-06-05T18:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Climate",
    tracks: ["Data", "Education", "Sustainability"],
    type: HackathonType.ONLINE,
  },
  {
    key: "health",
    name: "Health Builders Jam",
    description:
      "Build patient, provider, or wellness tools with strong UX and responsible data handling.",
    end: "2026-06-14T21:00:00.000Z",
    location: "San Jose, CA",
    org: 2,
    participation: ParticipationType.TEAM,
    prizes: "$4,000 in prizes plus mentor sessions with health product teams.",
    rules: "Do not use real patient data. Include a privacy and safety note.",
    start: "2026-06-12T17:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Health",
    tracks: ["Mobile", "Backend", "Privacy"],
    type: HackathonType.IN_PERSON,
  },
  {
    key: "frontend",
    name: "Frontend Design Systems Hack",
    description:
      "Create polished dashboards, editors, or design-system components for repeated daily workflows.",
    end: "2026-06-28T22:00:00.000Z",
    location: "Online",
    org: 0,
    participation: ParticipationType.SOLO,
    prizes: "Portfolio reviews and frontend engineering interview prep.",
    rules: "Projects are judged on usability, accessibility, and implementation quality.",
    start: "2026-06-26T18:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Frontend",
    tracks: ["React", "Design Systems", "Accessibility"],
    type: HackathonType.ONLINE,
  },
  {
    key: "mobile-good",
    name: "Mobile for Good",
    description:
      "Ship mobile-first experiences for campus life, local nonprofits, or community services.",
    end: "2026-07-12T22:00:00.000Z",
    location: "Mountain View, CA",
    org: 2,
    participation: ParticipationType.BOTH,
    prizes: "$3,500 in mobile device credits and founder office hours.",
    rules: "Submissions must include a working mobile or responsive demo.",
    start: "2026-07-10T18:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Mobile",
    tracks: ["React Native", "Community", "UX"],
    type: HackathonType.HYBRID,
  },
  {
    key: "fintech",
    name: "Fintech Sandbox",
    description:
      "Explore financial literacy, budgeting, and secure transaction workflows using mock data.",
    end: "2026-07-26T22:00:00.000Z",
    location: "Palo Alto, CA",
    org: 0,
    participation: ParticipationType.TEAM,
    prizes: "$6,000 in prizes and sponsor networking.",
    rules: "Use mock financial data only and document security assumptions.",
    start: "2026-07-24T17:00:00.000Z",
    status: HackathonStatus.OPEN,
    theme: "Fintech",
    tracks: ["Security", "Backend", "Data"],
    type: HackathonType.IN_PERSON,
  },
  {
    key: "realtime",
    name: "Realtime Collaboration Week",
    description:
      "Build chat-adjacent collaboration tools, shared canvases, and team productivity workflows.",
    end: "2026-05-14T23:00:00.000Z",
    location: "Online",
    org: 0,
    participation: ParticipationType.BOTH,
    prizes: "$2,000 in prizes for best live collaboration demo.",
    rules: "Projects must demonstrate a realtime or multi-user interaction.",
    start: "2026-05-12T16:00:00.000Z",
    status: HackathonStatus.LIVE,
    theme: "Collaboration",
    tracks: ["Realtime", "Web", "Teams"],
    type: HackathonType.ONLINE,
  },
  {
    key: "devops",
    name: "DevOps Reliability Games",
    description:
      "A completed reliability challenge focused on deployment, monitoring, and incident response tools.",
    end: "2026-04-26T22:00:00.000Z",
    location: "Santa Clara, CA",
    org: 2,
    participation: ParticipationType.TEAM,
    prizes: "$2,500 awarded to infrastructure and observability projects.",
    rules: "Submissions were judged on reliability, clarity, and operations readiness.",
    start: "2026-04-24T17:00:00.000Z",
    status: HackathonStatus.CLOSED,
    theme: "DevOps",
    tracks: ["Cloud", "Docker", "Observability"],
    type: HackathonType.HYBRID,
  },
  {
    key: "campus",
    name: "Campus Sustainability Buildathon",
    description:
      "A completed campus challenge for sustainability dashboards, event planning, and student action tools.",
    end: "2026-05-10T22:00:00.000Z",
    location: "San Francisco, CA",
    org: 1,
    participation: ParticipationType.BOTH,
    prizes: "$1,500 in campus sustainability awards.",
    rules: "Projects needed a campus deployment plan and clear stakeholder story.",
    start: "2026-05-08T18:00:00.000Z",
    status: HackathonStatus.CLOSED,
    theme: "Sustainability",
    tracks: ["Data", "Frontend", "Campus"],
    type: HackathonType.IN_PERSON,
  },
] as const;

const projectSeeds: ProjectSeed[] = [
  {
    averageScore: 9.4,
    candidateIndexes: [0, 1],
    description:
      "AI mentor dashboard built with Next.js, React, TypeScript, and Node.js. It matches hackers with project feedback and sprint plans.",
    hackathonKey: "ai-launch",
    isWinner: true,
    roles: [HackerRole.FRONTEND, HackerRole.FULLSTACK],
    techStack: [TechStack.NEXTJS, TechStack.MERN],
    title: "Mentor Match AI",
    type: ContributionType.TEAM,
  },
  {
    averageScore: 8.6,
    candidateIndexes: [4, 11],
    description:
      "Model evaluation notebook and lightweight API for testing prompt quality across student support scenarios.",
    hackathonKey: "ai-launch",
    roles: [HackerRole.ML_ENGINEER, HackerRole.BACKEND],
    techStack: [TechStack.DJANGO, TechStack.AWS_STACK],
    title: "PromptLab Evaluator",
    type: ContributionType.TEAM,
  },
  {
    averageScore: 8.8,
    candidateIndexes: [6, 9],
    description:
      "Civic issue explorer using public permit and service-request data with Postgres-backed filters and neighborhood summaries.",
    hackathonKey: "civic-data",
    isWinner: true,
    roles: [HackerRole.DATA_SCIENTIST, HackerRole.BACKEND],
    techStack: [TechStack.DJANGO],
    title: "Civic Lens",
    type: ContributionType.TEAM,
  },
  {
    averageScore: 7.9,
    candidateIndexes: [14],
    description:
      "Interactive sustainability visualization for campus energy usage, student actions, and event impact reports.",
    hackathonKey: "campus",
    roles: [HackerRole.FRONTEND, HackerRole.DATA_SCIENTIST],
    techStack: [TechStack.NEXTJS],
    title: "Green Campus Map",
    type: ContributionType.SOLO,
  },
  {
    averageScore: 8.2,
    candidateIndexes: [2, 10],
    description:
      "React Native care coordination app with reminders, appointment notes, and SQL-backed reporting for volunteer clinics.",
    hackathonKey: "health",
    roles: [HackerRole.MOBILE, HackerRole.FULLSTACK],
    techStack: [TechStack.REACT_NATIVE],
    title: "CareSync Mobile",
    type: ContributionType.TEAM,
  },
  {
    averageScore: 8.5,
    candidateIndexes: [3, 7, 13],
    description:
      "Containerized deployment monitor with AWS status checks, Docker service views, and incident notes for student teams.",
    hackathonKey: "devops",
    isWinner: true,
    roles: [HackerRole.DEVOPS, HackerRole.BACKEND],
    techStack: [TechStack.AWS_STACK, TechStack.DJANGO],
    title: "DeployWatch",
    type: ContributionType.TEAM,
  },
  {
    averageScore: 7.6,
    candidateIndexes: [8],
    description:
      "Accessible component gallery and analytics dashboard for hackathon organizers using React and TypeScript.",
    hackathonKey: "frontend",
    roles: [HackerRole.FRONTEND],
    techStack: [TechStack.NEXTJS],
    title: "Interface Kit",
    type: ContributionType.SOLO,
  },
  {
    averageScore: 8.1,
    candidateIndexes: [5, 12],
    description:
      "Team formation board that recommends collaborators from skills, project goals, and available hackathon tracks.",
    hackathonKey: "realtime",
    roles: [HackerRole.FULLSTACK, HackerRole.FRONTEND],
    techStack: [TechStack.MERN],
    title: "TeamFlow Live",
    type: ContributionType.TEAM,
  },
];

async function clearDevDemoData() {
  const organizations = await prisma.organization.findMany({
    where: { contact_email: { startsWith: `${PREFIX}_` } },
    select: { organization_id: true },
  });
  const users = await prisma.user.findMany({
    where: { username: { startsWith: `${PREFIX}_` } },
    select: { user_id: true },
  });
  const orgIds = organizations.map((org) => org.organization_id);
  const userIds = users.map((user) => user.user_id);
  const hackerIds = (
    await prisma.hackerProfile.findMany({
      where: { user_id: { in: userIds } },
      select: { hacker_id: true },
    })
  ).map((profile) => profile.hacker_id);
  const hackathonIds = (
    await prisma.hackathon.findMany({
      where: { organization_id: { in: orgIds } },
      select: { hackathon_id: true },
    })
  ).map((hackathon) => hackathon.hackathon_id);
  const teamIds = (
    await prisma.team.findMany({
      where: {
        OR: [
          { hackathon_id: { in: hackathonIds } },
          { members: { some: { hacker_id: { in: hackerIds } } } },
        ],
      },
      select: { team_id: true },
    })
  ).map((team) => team.team_id);
  const projectIds = (
    await prisma.project.findMany({
      where: {
        OR: [
          { hackathon_id: { in: hackathonIds } },
          { hacker_id: { in: hackerIds } },
          { team_id: { in: teamIds } },
          { contributors: { some: { hacker_id: { in: hackerIds } } } },
        ],
      },
      select: { project_id: true },
    })
  ).map((project) => project.project_id);

  await prisma.projectEvaluation.deleteMany({
    where: {
      OR: [{ project_id: { in: projectIds } }, { judge_id: { in: userIds } }],
    },
  });
  await prisma.projectContributor.deleteMany({
    where: {
      OR: [{ project_id: { in: projectIds } }, { hacker_id: { in: hackerIds } }],
    },
  });
  await prisma.project.deleteMany({ where: { project_id: { in: projectIds } } });
  await prisma.hackathonApplication.deleteMany({
    where: {
      OR: [
        { hackathon_id: { in: hackathonIds } },
        { hacker_id: { in: hackerIds } },
        { team_id: { in: teamIds } },
      ],
    },
  });
  await prisma.teamMember.deleteMany({
    where: {
      OR: [{ team_id: { in: teamIds } }, { hacker_id: { in: hackerIds } }],
    },
  });
  await prisma.team.deleteMany({ where: { team_id: { in: teamIds } } });
  await prisma.hackathon.deleteMany({
    where: { hackathon_id: { in: hackathonIds } },
  });
  await prisma.organizationMember.deleteMany({
    where: {
      OR: [{ organization_id: { in: orgIds } }, { member_id: { in: userIds } }],
    },
  });
  await prisma.organization.deleteMany({
    where: { organization_id: { in: orgIds } },
  });
  await prisma.recruiterPreference.deleteMany({
    where: { user_id: { in: userIds } },
  });
  await prisma.hackerProfile.deleteMany({ where: { user_id: { in: userIds } } });
  await prisma.userCredential.deleteMany({ where: { user_id: { in: userIds } } });
  await prisma.user.deleteMany({ where: { user_id: { in: userIds } } });
}

async function createUser(input: {
  bio?: string;
  email: string;
  firstName: string;
  github?: string;
  lastName: string;
  linkedin?: string;
  location?: string;
  portfolio?: string;
  resume?: string;
  telephone: string;
  username: string;
}) {
  return await prisma.user.create({
    data: {
      bio: input.bio ?? null,
      email: input.email,
      first_name: input.firstName,
      github: input.github ?? null,
      last_name: input.lastName,
      linkedin: input.linkedin ?? null,
      location: input.location ?? null,
      portfolio: input.portfolio ?? null,
      resume: input.resume ?? null,
      status: UserStatus.ACTIVE,
      telephone: input.telephone,
      username: input.username,
      credential: { create: { clerk_id: input.username } },
    },
  });
}

async function createCandidate(seed: CandidateSeed, index: number) {
  const slug = `${seed.firstName}_${seed.lastName}`.toLowerCase();
  const user = await createUser({
    bio: seed.bio,
    email: `${PREFIX}_${slug}@example.com`,
    firstName: seed.firstName,
    github: `https://github.com/${PREFIX}-${slug}`,
    lastName: seed.lastName,
    linkedin: `https://linkedin.com/in/${PREFIX}-${slug}`,
    location: seed.location,
    portfolio: `https://${PREFIX}-${slug}.example.com`,
    resume: `https://${PREFIX}-${slug}.example.com/resume.pdf`,
    telephone: `+14155552${String(index).padStart(3, "0")}`,
    username: `${PREFIX}_${slug}`,
  });
  const profile = await prisma.hackerProfile.create({
    data: {
      grad_year: seed.gradYear,
      level_of_study: seed.level,
      regions: seed.regions,
      roles: seed.roles,
      school: seed.school,
      skills: seed.skills,
      user_id: user.user_id,
      visibility: seed.visibility,
    },
  });

  return { profile, seed, user } satisfies CandidateRecord;
}

async function createOrganizations() {
  const owner = await createUser({
    bio: "Runs student innovation programs across the Bay Area.",
    email: `${PREFIX}_owner@example.com`,
    firstName: "Jordan",
    lastName: "Reed",
    location: "San Francisco, CA",
    telephone: "+14155553000",
    username: `${PREFIX}_owner`,
  });
  const admin = await createUser({
    bio: "Coordinates judges, sponsors, and demo day logistics.",
    email: `${PREFIX}_admin@example.com`,
    firstName: "Taylor",
    lastName: "Morgan",
    location: "San Jose, CA",
    telephone: "+14155553001",
    username: `${PREFIX}_admin`,
  });
  const judge = await createUser({
    bio: "Product leader who reviews hackathon submissions.",
    email: `${PREFIX}_judge@example.com`,
    firstName: "Riley",
    lastName: "Stone",
    location: "Palo Alto, CA",
    telephone: "+14155553002",
    username: `${PREFIX}_judge`,
  });

  const orgs = await Promise.all([
    prisma.organization.create({
      data: {
        contact_email: `${PREFIX}_bay_area_builders@example.com`,
        contact_phone: "+14155553100",
        description:
          "A student-focused organization hosting practical product and engineering hackathons.",
        location: "San Francisco, CA",
        name: "Bay Area Builders Collective",
        owner_id: owner.user_id,
        website: "https://bay-area-builders.example.com",
      },
    }),
    prisma.organization.create({
      data: {
        contact_email: `${PREFIX}_civic_labs@example.com`,
        contact_phone: "+14155553101",
        description:
          "A civic technology group helping students build public-good software.",
        location: "Oakland, CA",
        name: "Civic Tech Labs",
        owner_id: owner.user_id,
        website: "https://civic-tech-labs.example.com",
      },
    }),
    prisma.organization.create({
      data: {
        contact_email: `${PREFIX}_health_guild@example.com`,
        contact_phone: "+14155553102",
        description:
          "A health innovation community focused on ethical prototypes and user-centered care tools.",
        location: "San Jose, CA",
        name: "Health Innovation Guild",
        owner_id: owner.user_id,
        website: "https://health-innovation-guild.example.com",
      },
    }),
  ]);

  for (const org of orgs) {
    await prisma.organizationMember.createMany({
      data: [
        {
          member_id: admin.user_id,
          organization_id: org.organization_id,
          role: OrganizationMemberRole.ADMIN,
        },
        {
          member_id: judge.user_id,
          organization_id: org.organization_id,
          role: OrganizationMemberRole.JUDGE,
        },
      ],
      skipDuplicates: true,
    });
  }

  return { admin, judge, orgs, owner };
}

async function createHackathons(orgs: Organization[]) {
  const hackathons = new Map<string, Hackathon>();

  for (const seed of hackathonSeeds) {
    const hackathon = await prisma.hackathon.create({
      data: {
        capacity: seed.status === HackathonStatus.CLOSED ? 120 : 180,
        description: seed.description,
        end_date: new Date(seed.end),
        is_published: true,
        location: seed.location,
        name: seed.name,
        organization_id: orgs[seed.org]!.organization_id,
        participation_type: seed.participation,
        prizes: seed.prizes,
        rules: seed.rules,
        start_date: new Date(seed.start),
        status: seed.status,
        theme: seed.theme,
        tracks: seed.tracks,
        type: seed.type,
      },
    });
    hackathons.set(seed.key, hackathon);
  }

  return hackathons;
}

async function createTeam(input: {
  candidates: CandidateRecord[];
  capacity?: number;
  hackathon: Hackathon;
  name: string;
}) {
  const lead = input.candidates[0]!;
  const team = await prisma.team.create({
    data: {
      capacity: input.capacity ?? 4,
      created_by: lead.profile.hacker_id,
      hackathon_id: input.hackathon.hackathon_id,
      name: input.name,
      status:
        input.candidates.length >= (input.capacity ?? 4)
          ? TeamStatus.FULL
          : TeamStatus.ACCEPTING,
      team_code: `${PREFIX}_${input.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      team_lead: lead.profile.hacker_id,
    },
  });

  await prisma.teamMember.createMany({
    data: input.candidates.map((candidate, index) => ({
      hacker_id: candidate.profile.hacker_id,
      joined_at: new Date(Date.UTC(2026, 4, 1 + index, 16)),
      status: TeamMemberStatus.ACTIVE,
      team_id: team.team_id,
    })),
  });

  return team;
}

async function createApplication(input: {
  hackathon: Hackathon;
  status?: ApplicationStatus;
  team?: Team;
  user?: CandidateRecord;
}) {
  const isTeam = Boolean(input.team);
  return await prisma.hackathonApplication.create({
    data: {
      answers: {
        goals: "Build a polished prototype and learn from other teams.",
        motivation: "This theme aligns with my portfolio and career goals.",
      },
      application_type: isTeam ? ApplicationType.TEAM : ApplicationType.SOLO,
      applied_at: new Date(input.hackathon.start_date.getTime() - 86400000),
      hackathon_id: input.hackathon.hackathon_id,
      hacker_id: isTeam ? null : input.user!.profile.hacker_id,
      status: input.status ?? ApplicationStatus.ACCEPTED,
      team_id: isTeam ? input.team!.team_id : null,
    },
  });
}

async function createProject(input: {
  candidates: CandidateRecord[];
  hackathon: Hackathon;
  judge: User;
  seed: ProjectSeed;
  team?: Team;
}) {
  const isTeam = input.seed.type === ContributionType.TEAM;
  const application = await createApplication({
    hackathon: input.hackathon,
    team: input.team,
    user: isTeam ? undefined : input.candidates[0],
  });
  const project = await prisma.project.create({
    data: {
      application_id: application.hackathon_application_id,
      contribution_breakdown: isTeam
        ? {
            notes: input.candidates
              .map(
                (candidate, index) =>
                  `${candidate.seed.firstName} ${candidate.seed.lastName}: ${input.seed.roles[index % input.seed.roles.length]}`,
              )
              .join("; "),
          }
        : { notes: "Solo project owned by the submitting candidate." },
      contribution_type: input.seed.type,
      demo_url: `https://${PREFIX}-${input.seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.example.com`,
      description: input.seed.description,
      github_url: `https://github.com/${PREFIX}/${input.seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      hackathon_id: input.hackathon.hackathon_id,
      hacker_id: isTeam ? null : input.candidates[0]!.profile.hacker_id,
      presentation_url: `https://slides.example.com/${PREFIX}/${input.seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      submitted_at: new Date(input.hackathon.end_date.getTime() - 3600000),
      team_id: input.team?.team_id ?? null,
      tech_stack: input.seed.techStack,
      title: input.seed.title,
      visibility: input.seed.visibility ?? Visibility.PUBLIC,
    },
  });

  await prisma.projectContributor.createMany({
    data: input.candidates.map((candidate, index) => ({
      hacker_id: candidate.profile.hacker_id,
      project_id: project.project_id,
      roles: [input.seed.roles[index % input.seed.roles.length]!],
    })),
  });
  await prisma.projectEvaluation.create({
    data: {
      average_score: input.seed.averageScore,
      feedback: input.seed.isWinner
        ? "Excellent execution, strong user value, and a clear demo."
        : "Solid project with good technical choices and useful next steps.",
      is_winner: input.seed.isWinner ?? false,
      judge_id: input.judge.user_id,
      project_id: project.project_id,
      score: Math.round(input.seed.averageScore),
    },
  });
}

function teamKeyForProject(seed: ProjectSeed): string {
  const teamKeysByTitle: Record<string, string> = {
    "CareSync Mobile": "health-mobile",
    "Civic Lens": "civic-data",
    DeployWatch: "devops",
    "Mentor Match AI": "ai-launch-mentors",
    "PromptLab Evaluator": "ai-launch-prompt",
    "TeamFlow Live": "realtime",
  };
  const teamKey = teamKeysByTitle[seed.title];

  if (!teamKey) {
    throw new Error(`No demo team configured for project: ${seed.title}`);
  }

  return teamKey;
}

async function main() {
  await clearDevDemoData();

  const { admin, judge, orgs, owner } = await createOrganizations();
  const candidates = await Promise.all(candidateSeeds.map(createCandidate));
  const hackathons = await createHackathons(orgs);

  const teams = new Map<string, Team>();
  teams.set(
    "ai-launch-mentors",
    await createTeam({
      candidates: [candidates[0]!, candidates[1]!],
      hackathon: hackathons.get("ai-launch")!,
      name: "Mentor Makers",
    }),
  );
  teams.set(
    "ai-launch-prompt",
    await createTeam({
      candidates: [candidates[4]!, candidates[11]!],
      hackathon: hackathons.get("ai-launch")!,
      name: "Prompt Lab",
    }),
  );
  teams.set(
    "civic-data",
    await createTeam({
      candidates: [candidates[6]!, candidates[9]!],
      hackathon: hackathons.get("civic-data")!,
      name: "Open Data Guild",
    }),
  );
  teams.set(
    "health-mobile",
    await createTeam({
      candidates: [candidates[2]!, candidates[10]!],
      hackathon: hackathons.get("health")!,
      name: "Care Builders",
    }),
  );
  teams.set(
    "devops",
    await createTeam({
      candidates: [candidates[3]!, candidates[7]!, candidates[13]!],
      hackathon: hackathons.get("devops")!,
      name: "Reliable Rockets",
      capacity: 5,
    }),
  );
  teams.set(
    "realtime",
    await createTeam({
      candidates: [candidates[5]!, candidates[12]!],
      hackathon: hackathons.get("realtime")!,
      name: "Live Collab Crew",
    }),
  );

  for (const [index, candidate] of candidates.entries()) {
    const openHackathon = hackathons.get(
      index % 3 === 0 ? "civic-data" : index % 3 === 1 ? "climate" : "frontend",
    )!;
    await createApplication({
      hackathon: openHackathon,
      status: ApplicationStatus.ACCEPTED,
      user: candidate,
    });
  }

  for (const seed of projectSeeds) {
    const selectedCandidates = seed.candidateIndexes.map(
      (index) => candidates[index]!,
    );
    const team =
      seed.type === ContributionType.TEAM
        ? teams.get(teamKeyForProject(seed))
        : undefined;

    await createProject({
      candidates: selectedCandidates,
      hackathon: hackathons.get(seed.hackathonKey)!,
      judge,
      seed,
      team,
    });
  }

  console.log("Seeded development demo data:");
  console.log(`- users: ${candidateSeeds.length + 3}`);
  console.log(`- candidate profiles: ${candidateSeeds.length}`);
  console.log("- organizations: 3");
  console.log(`- hackathons: ${hackathonSeeds.length}`);
  console.log(`- teams: ${teams.size}`);
  console.log(`- projects: ${projectSeeds.length}`);
  console.log(`- owner: ${owner.email}`);
  console.log(`- admin: ${admin.email}`);
  console.log(`- judge: ${judge.email}`);
}

main()
  .catch((error) => {
    console.error("Failed to seed development demo data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
