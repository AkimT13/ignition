import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import {
  OrganizationMemberRole,
  UserStatus,
} from "../generated/prisma/client.js";

let currentAppUserId = "user-123";

interface MockAppUserRequest extends Request {
  appUser?: {
    user_id: string;
  };
}

interface MockOrganization {
  contact_email: string;
  contact_phone: string;
  created_at: Date;
  description: string;
  location: string | null;
  logo_url: null;
  name: string;
  organization_id: string;
  owner_id: string;
  updated_at: Date | null;
  website: string | null;
}

interface MockMembership {
  created_at: Date;
  member_id: string;
  organization_id: string;
  role: OrganizationMemberRole;
  updated_at: Date | null;
  member: MockUser;
}

interface MockUser {
  avatar: string | null;
  bio: string | null;
  created_at: Date;
  email: string;
  first_name: string;
  github: string | null;
  is_recruiter: boolean;
  last_name: string;
  linkedin: string | null;
  location: string | null;
  middle_name: string | null;
  portfolio: string | null;
  resume: string | null;
  status: UserStatus;
  telephone: string;
  updated_at: Date | null;
  user_id: string;
  username: string;
}

vi.mock("../auth/appUser.js", () => ({
  requireAppUser: () => [
    (
      req: MockAppUserRequest,
      _res: Response,
      next: NextFunction,
    ) => {
      req.appUser = { user_id: currentAppUserId };
      next();
    },
  ],
}));

vi.mock("../db/dbInteractors/index.js", () => ({
  createOrganization: vi.fn(),
  getAllOrganizations: vi.fn(),
  getOrganizationByID: vi.fn(),
  addOrgMember: vi.fn(),
  getOrganizationMembership: vi.fn(),
  joinOrganization: vi.fn(),
  updateOrganization: vi.fn(),
  updateOrgMember: vi.fn(),
}));

import router from "../routes/organizations.js";
import {
  addOrgMember,
  createOrganization,
  getAllOrganizations,
  getOrganizationByID,
  getOrganizationMembership,
  joinOrganization,
  updateOrganization,
  updateOrgMember,
} from "../db/dbInteractors/index.js";

const app = express();
app.use(express.json());
app.use(router);

function toSerializable<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeMembership(
  memberId: string,
  role: OrganizationMemberRole,
  member: MockUser,
): MockMembership {
  return {
    ...mockMember,
    member_id: memberId,
    role,
    member,
  };
}

const mockUser: MockUser = {
  user_id: "user-123",
  username: "test-user",
  email: "test@example.com",
  avatar: null,
  first_name: "Test",
  middle_name: null,
  last_name: "User",
  bio: null,
  resume: null,
  linkedin: null,
  github: null,
  portfolio: null,
  location: "San Francisco",
  telephone: "555-0101",
  status: UserStatus.ACTIVE,
  is_recruiter: false,
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: null,
};

const mockOrg: MockOrganization = {
  organization_id: "org-123",
  name: "Test Org",
  owner_id: "user-123",
  website: "https://testorg.com",
  logo_url: null,
  contact_email: "test@testorg.com",
  contact_phone: "555-0101",
  location: "San Francisco",
  description: "A test organization",
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: null,
};

const mockOrganizationDetail = {
  ...mockOrg,
  owner: mockUser,
  members: [],
  hackathons: [],
};

const mockMember: MockMembership = {
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  member_id: "user-456",
  organization_id: "org-123",
  role: OrganizationMemberRole.ADMIN,
  updated_at: null,
  member: {
    ...mockUser,
    user_id: "user-456",
    username: "member-user",
    email: "member@example.com",
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  currentAppUserId = "user-123";
});

describe("POST /organizations", () => {
  it("must create an organization for authenticated users", async () => {
    vi.mocked(createOrganization).mockResolvedValue(mockOrg);

    const res = await request(app).post("/organizations").send({
      name: "Test Org",
      website: "https://testorg.com",
      contact_email: "test@testorg.com",
      contact_phone: "555-0101",
      location: "San Francisco",
      description: "A test organization",
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(toSerializable(mockOrg));
    expect(createOrganization).toHaveBeenCalledWith(
      "user-123",
      expect.objectContaining({
        name: "Test Org",
        website: "https://testorg.com",
        contact_email: "test@testorg.com",
        contact_phone: "555-0101",
        location: "San Francisco",
        description: "A test organization",
      }),
    );
  });

  it("must return an internal error when organization creation fails", async () => {
    vi.mocked(createOrganization).mockRejectedValue(new Error("DB error"));

    const res = await request(app).post("/organizations").send({
      name: "Test Org",
      contact_email: "test@testorg.com",
      contact_phone: "555-0101",
      description: "A test organization",
    });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to create organization" });
  });
});

describe("GET /organizations", () => {
  it("must return all organizations for public browsing", async () => {
    vi.mocked(getAllOrganizations).mockResolvedValue([mockOrg]);

    const res = await request(app).get("/organizations");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(toSerializable([mockOrg]));
  });

  it("must return an internal error when listing organizations fails", async () => {
    vi.mocked(getAllOrganizations).mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/organizations");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to fetch organizations" });
  });
});

describe("GET /organizations/:orgId", () => {
  it("must return the organization when the requested id exists", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue(mockOrganizationDetail);

    const res = await request(app).get("/organizations/org-123");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(toSerializable(mockOrganizationDetail));
    expect(getOrganizationByID).toHaveBeenCalledWith("org-123");
  });

  it("must return not found when the organization does not exist", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue(null);

    const res = await request(app).get("/organizations/nonexistent");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Organization not found" });
  });

  it("must return an internal error when reading an organization fails", async () => {
    vi.mocked(getOrganizationByID).mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/organizations/org-123");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to fetch organization" });
  });
});

describe("PATCH /organizations/:orgId", () => {
  it("must let owners update organization details", async () => {
    const updatedOrganization = {
      ...mockOrg,
      description: "Updated organization description",
      name: "Updated Org",
    };

    vi.mocked(getOrganizationByID).mockResolvedValue(mockOrganizationDetail);
    vi.mocked(updateOrganization).mockResolvedValue(updatedOrganization);

    const res = await request(app)
      .patch("/organizations/org-123")
      .send({
        name: "Updated Org",
        description: "Updated organization description",
        contact_email: "updated@testorg.com",
        contact_phone: "555-0101",
        website: "https://updated.testorg.com",
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(toSerializable(updatedOrganization));
    expect(updateOrganization).toHaveBeenCalledWith("org-123", {
      contact_email: "updated@testorg.com",
      contact_phone: "555-0101",
      description: "Updated organization description",
      location: undefined,
      logo_url: undefined,
      name: "Updated Org",
      website: "https://updated.testorg.com",
    });
  });

  it("must let admins update organization details", async () => {
    currentAppUserId = "admin-123";
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue({
      ...makeMembership("admin-123", OrganizationMemberRole.ADMIN, {
        ...mockUser,
        user_id: "admin-123",
        username: "admin-user",
        email: "admin@example.com",
      }),
    });
    vi.mocked(updateOrganization).mockResolvedValue(mockOrg);

    const res = await request(app)
      .patch("/organizations/org-123")
      .send({
        name: mockOrg.name,
        description: mockOrg.description,
        contact_email: mockOrg.contact_email,
        contact_phone: mockOrg.contact_phone,
      });

    expect(res.status).toBe(200);
    expect(updateOrganization).toHaveBeenCalled();
  });

  it("must block non-leadership users from updating organization details", async () => {
    currentAppUserId = "member-123";
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue({
      ...makeMembership("member-123", OrganizationMemberRole.MEMBER, {
        ...mockUser,
        user_id: "member-123",
        username: "member-user",
        email: "member@example.com",
      }),
    });

    const res = await request(app)
      .patch("/organizations/org-123")
      .send({
        name: mockOrg.name,
        description: mockOrg.description,
        contact_email: mockOrg.contact_email,
        contact_phone: mockOrg.contact_phone,
      });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Forbidden" });
    expect(updateOrganization).not.toHaveBeenCalled();
  });
});

describe("POST /organizations/:orgId/members", () => {
  it("must let owners add admins so org leadership can delegate access", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "user-123",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue(null);
    vi.mocked(addOrgMember).mockResolvedValue(mockMember);

    const res = await request(app)
      .post("/organizations/org-123/members")
      .send({ memberId: "user-456", role: "ADMIN" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(toSerializable(mockMember));
    expect(getOrganizationByID).toHaveBeenCalledWith("org-123");
    expect(addOrgMember).toHaveBeenCalledWith("org-123", "user-456", "ADMIN");
  });

  it("must block non-leadership users from adding members", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue({
      ...makeMembership("user-123", OrganizationMemberRole.MEMBER, mockUser),
    });

    const res = await request(app)
      .post("/organizations/org-123/members")
      .send({ memberId: "user-456", role: "MEMBER" });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Forbidden" });
    expect(addOrgMember).not.toHaveBeenCalled();
  });

  it("must stop admins from granting admin so only owners control admin access", async () => {
    currentAppUserId = "admin-123";
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue({
      ...makeMembership("admin-123", OrganizationMemberRole.ADMIN, {
        ...mockUser,
        user_id: "admin-123",
        username: "admin-user",
        email: "admin@example.com",
      }),
    });

    const res = await request(app)
      .post("/organizations/org-123/members")
      .send({ memberId: "user-456", role: "ADMIN" });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Forbidden" });
    expect(addOrgMember).not.toHaveBeenCalled();
  });
});

describe("POST /organizations/:orgId/join", () => {
  it("must let authenticated users join an organization as members", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership).mockResolvedValue(null);
    vi.mocked(joinOrganization).mockResolvedValue({
      ...mockMember,
      role: OrganizationMemberRole.MEMBER,
    });

    const res = await request(app).post("/organizations/org-123/join");

    expect(res.status).toBe(201);
    expect(res.body).toEqual(
      toSerializable({
        ...mockMember,
        role: OrganizationMemberRole.MEMBER,
      }),
    );
    expect(joinOrganization).toHaveBeenCalledWith("org-123", "user-123");
  });

  it("must reject duplicate joins so membership stays consistent", async () => {
    vi.mocked(getOrganizationByID).mockResolvedValue(mockOrganizationDetail);
    vi.mocked(getOrganizationMembership).mockResolvedValue(mockMember);

    const res = await request(app).post("/organizations/org-123/join");

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "User is already in this organization" });
    expect(joinOrganization).not.toHaveBeenCalled();
  });
});

describe("PATCH /organizations/:orgId/members/:userId", () => {
  it("must let admins assign judge/member roles they are allowed to manage", async () => {
    currentAppUserId = "admin-123";
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership)
      .mockResolvedValueOnce(
        makeMembership("admin-123", OrganizationMemberRole.ADMIN, {
          ...mockUser,
          user_id: "admin-123",
          username: "admin-user",
          email: "admin@example.com",
        }),
      )
      .mockResolvedValueOnce(
        makeMembership("user-456", OrganizationMemberRole.MEMBER, mockMember.member),
      );

    const updated = {
      ...mockMember,
      role: OrganizationMemberRole.MEMBER,
    };
    vi.mocked(updateOrgMember).mockResolvedValue(updated);

    const res = await request(app)
      .patch("/organizations/org-123/members/user-456")
      .send({ role: "MEMBER" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(toSerializable(updated));
    expect(updateOrgMember).toHaveBeenCalledWith("org-123", "user-456", "MEMBER");
  });

  it("must stop admins from modifying other admins", async () => {
    currentAppUserId = "admin-123";
    vi.mocked(getOrganizationByID).mockResolvedValue({
      ...mockOrganizationDetail,
      owner_id: "owner-999",
    });
    vi.mocked(getOrganizationMembership)
      .mockResolvedValueOnce(
        makeMembership("admin-123", OrganizationMemberRole.ADMIN, {
          ...mockUser,
          user_id: "admin-123",
          username: "admin-user",
          email: "admin@example.com",
        }),
      )
      .mockResolvedValueOnce(
        makeMembership("user-456", OrganizationMemberRole.ADMIN, mockMember.member),
      );

    const res = await request(app)
      .patch("/organizations/org-123/members/user-456")
      .send({ role: "MEMBER" });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Forbidden" });
    expect(updateOrgMember).not.toHaveBeenCalled();
  });
});
