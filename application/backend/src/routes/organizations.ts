import { Router, type Request, type Response } from "express";
import { OrganizationMemberRole } from "../generated/prisma/client.js";
import {
  canAssignOrganizationRole,
  canManageOrganizationMembers,
  canManageOrganizationSettings,
  canTransitionOrganizationRole,
  isOrganizationRole,
  type OrganizationAccessRole,
} from "../auth/organizationRoles.js";
import { requireAppUser, type AppUserRequest } from "../auth/appUser.js";
import type {
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from "../db/dbInteractors/organizations.js";
import {
  getAllOrganizations,
  addOrgMember,
  createOrganization,
  findUserByEmailOrUsername,
  getOrganizationByID,
  getOrganizationMembership,
  joinOrganization,
  updateOrganization,
  updateOrgMember,
} from "../db/dbInteractors/index.js";

/**
 * Organization routes own member enrollment and role assignment so later
 * workflow tickets can rely on one consistent permission model.
 */
const router = Router();

interface AddOrganizationMemberBody {
  memberID?: unknown;
  memberId?: unknown;
  identifier?: unknown;
  role?: unknown;
}

type ResolvedMember =
  | { ok: true; userId: string }
  | { ok: false; status: number; error: string };

async function resolveTargetMember(
  body: AddOrganizationMemberBody,
): Promise<ResolvedMember> {
  const directId = body.memberId ?? body.memberID;
  if (typeof directId === "string" && directId.trim() !== "") {
    return { ok: true, userId: directId.trim() };
  }

  const identifier = body.identifier;
  if (typeof identifier !== "string" || identifier.trim() === "") {
    return {
      ok: false,
      status: 400,
      error: "Please provide an email or username",
    };
  }

  const user = await findUserByEmailOrUsername(identifier);
  if (!user) {
    return {
      ok: false,
      status: 404,
      error: "No user found with that email or username",
    };
  }

  return { ok: true, userId: user.user_id };
}

interface UpdateOrganizationMemberBody {
  role?: unknown;
}

interface UpdateOrganizationBody {
  contact_email?: unknown;
  contact_phone?: unknown;
  description?: unknown;
  location?: unknown;
  logo_url?: unknown;
  name?: unknown;
  website?: unknown;
}

function getRequestedOrganizationCreate(
  body: UpdateOrganizationBody,
): CreateOrganizationInput | null {
  if (
    typeof body.name !== "string" ||
    typeof body.description !== "string" ||
    typeof body.contact_email !== "string" ||
    typeof body.contact_phone !== "string"
  ) {
    return null;
  }

  return {
    contact_email: body.contact_email.trim(),
    contact_phone: body.contact_phone.trim(),
    description: body.description.trim(),
    location:
      typeof body.location === "string" && body.location.trim() !== ""
        ? body.location.trim()
        : undefined,
    logo_url:
      typeof body.logo_url === "string" && body.logo_url.trim() !== ""
        ? body.logo_url.trim()
        : undefined,
    name: body.name.trim(),
    website:
      typeof body.website === "string" && body.website.trim() !== ""
        ? body.website.trim()
        : undefined,
  };
}

function getRequestedOrganizationRole(value: unknown): OrganizationMemberRole | null {
  if (!isOrganizationRole(value)) {
    return null;
  }

  return value;
}

function getRequestedOrganizationUpdate(
  body: UpdateOrganizationBody,
): UpdateOrganizationInput | null {
  if (
    typeof body.name !== "string" ||
    typeof body.description !== "string" ||
    typeof body.contact_email !== "string" ||
    typeof body.contact_phone !== "string"
  ) {
    return null;
  }

  return {
    contact_email: body.contact_email.trim(),
    contact_phone: body.contact_phone.trim(),
    description: body.description.trim(),
    location:
      typeof body.location === "string" && body.location.trim() !== ""
        ? body.location.trim()
        : undefined,
    logo_url:
      typeof body.logo_url === "string" && body.logo_url.trim() !== ""
        ? body.logo_url.trim()
        : undefined,
    name: body.name.trim(),
    website:
      typeof body.website === "string" && body.website.trim() !== ""
        ? body.website.trim()
        : undefined,
  };
}

async function getActorOrganizationRole(
  organizationId: string,
  organizationOwnerId: string,
  userId: string,
): Promise<OrganizationAccessRole | null> {
  if (organizationOwnerId === userId) {
    return "OWNER";
  }

  const membership = await getOrganizationMembership(organizationId, userId);
  return membership?.role ?? null;
}

router.post(
  "/organizations",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { appUser } = req as AppUserRequest;
      const requestBody = req.body as UpdateOrganizationBody;
      const organizationInput = getRequestedOrganizationCreate(requestBody);

      if (
        !organizationInput ||
        organizationInput.name === "" ||
        organizationInput.description === "" ||
        organizationInput.contact_email === "" ||
        organizationInput.contact_phone === ""
      ) {
        res.status(400).json({
          error: "name, description, contact_email, and contact_phone are required",
        });
        return;
      }

      const organization = await createOrganization(
        appUser.user_id,
        organizationInput,
      );
      res.status(201).json(organization);
    } catch {
      res.status(500).json({ error: "Failed to create organization" });
    }
  },
);

router.get("/organizations", async (_req: Request, res: Response) => {
  try {
    const orgs = await getAllOrganizations();
    res.json(orgs);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch organizations" });
  }
});

router.get("/organizations/:orgId", async (req: Request, res: Response) => {
  try {
    const org = await getOrganizationByID(req.params["orgId"]!);
    if (!org) {
      res.status(404).json({ error: "Organization not found" });
      return;
    }
    res.json(org);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch organization" });
  }
});

router.patch(
  "/organizations/:orgId",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { orgId } = req.params;
      const { appUser } = req as AppUserRequest;
      const requestBody = req.body as UpdateOrganizationBody;
      const organization = await getOrganizationByID(orgId!);
      const organizationUpdate = getRequestedOrganizationUpdate(requestBody);

      if (!organization) {
        res.status(404).json({ error: "Organization not found" });
        return;
      }

      if (
        !organizationUpdate ||
        organizationUpdate.name === "" ||
        organizationUpdate.description === "" ||
        organizationUpdate.contact_email === "" ||
        organizationUpdate.contact_phone === ""
      ) {
        res.status(400).json({
          error: "name, description, contact_email, and contact_phone are required",
        });
        return;
      }

      const actorRole = await getActorOrganizationRole(
        orgId!,
        organization.owner_id,
        appUser.user_id,
      );
      if (!canManageOrganizationSettings(actorRole)) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      const updatedOrganization = await updateOrganization(
        orgId!,
        organizationUpdate,
      );
      res.json(updatedOrganization);
    } catch {
      res.status(500).json({ error: "Failed to update organization" });
    }
  },
);

router.post(
  "/organizations/:orgId/join",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { orgId } = req.params;
      const { appUser } = req as AppUserRequest;

      const organization = await getOrganizationByID(orgId!);
      if (!organization) {
        res.status(404).json({ error: "Organization not found" });
        return;
      }

      if (organization.owner_id === appUser.user_id) {
        res.status(409).json({ error: "User is already in this organization" });
        return;
      }

      const existingMembership = await getOrganizationMembership(
        orgId!,
        appUser.user_id,
      );
      if (existingMembership) {
        res.status(409).json({ error: "User is already in this organization" });
        return;
      }

      const membership = await joinOrganization(orgId!, appUser.user_id);
      res.status(201).json(membership);
    } catch {
      res.status(500).json({ error: "Failed to join organization" });
    }
  },
);

router.post(
  "/organizations/:orgId/members",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { orgId } = req.params;
      const { appUser } = req as AppUserRequest;
      const requestBody = req.body as AddOrganizationMemberBody;
      const resolvedMember = await resolveTargetMember(requestBody);
      const nextRole = getRequestedOrganizationRole(requestBody.role);
      const organization = await getOrganizationByID(orgId!);

      if (!resolvedMember.ok) {
        res.status(resolvedMember.status).json({ error: resolvedMember.error });
        return;
      }

      const memberId = resolvedMember.userId;

      if (!nextRole) {
        res.status(400).json({ error: "Invalid organization role" });
        return;
      }

      if (!organization) {
        res.status(404).json({ error: "Organization not found" });
        return;
      }

      const actorRole = await getActorOrganizationRole(
        orgId!,
        organization.owner_id,
        appUser.user_id,
      );
      if (!actorRole || !canManageOrganizationMembers(actorRole)) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      if (!canAssignOrganizationRole(actorRole, nextRole)) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      if (organization.owner_id === memberId) {
        res.status(409).json({ error: "User is already in this organization" });
        return;
      }

      const existingMembership = await getOrganizationMembership(
        orgId!,
        memberId,
      );
      if (existingMembership) {
        res.status(409).json({ error: "User is already in this organization" });
        return;
      }

      const membership = await addOrgMember(orgId!, memberId, nextRole);
      res.status(201).json(membership);
    } catch {
      res.status(500).json({ error: "Failed to add member" });
    }
  },
);

router.patch(
  "/organizations/:orgId/members/:userId",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { orgId, userId } = req.params;
      const { appUser } = req as AppUserRequest;
      const requestBody = req.body as UpdateOrganizationMemberBody;
      const nextRole = getRequestedOrganizationRole(requestBody.role);
      const organization = await getOrganizationByID(orgId!);

      if (!nextRole) {
        res.status(400).json({ error: "Invalid organization role" });
        return;
      }

      if (!organization) {
        res.status(404).json({ error: "Organization not found" });
        return;
      }

      const actorRole = await getActorOrganizationRole(
        orgId!,
        organization.owner_id,
        appUser.user_id,
      );
      if (!actorRole || !canManageOrganizationMembers(actorRole)) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      const targetMembership = await getOrganizationMembership(orgId!, userId!);
      if (!targetMembership) {
        res.status(404).json({ error: "Organization member not found" });
        return;
      }

      if (
        !canTransitionOrganizationRole(actorRole, targetMembership.role, nextRole)
      ) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      const membership = await updateOrgMember(orgId!, userId!, nextRole);
      res.json(membership);
    } catch {
      res.status(500).json({ error: "Failed to update member" });
    }
  },
);

export default router;
