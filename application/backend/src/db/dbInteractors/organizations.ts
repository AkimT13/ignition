import { OrganizationMemberRole } from "../../generated/prisma/client.js";
import type { OrganizationAccessRole } from "../../auth/organizationRoles.js";
import prisma from "../../db/prisma.js";

/**
 * Organization persistence helpers own the data-layer operations for org
 * creation, membership lookup, and role updates used across organizer flows.
 */
export interface CreateOrganizationInput {
  contact_email: string;
  contact_phone: string;
  description: string;
  location?: string;
  logo_url?: string;
  name: string;
  website?: string;
}

export interface UpdateOrganizationInput {
  contact_email: string;
  contact_phone: string;
  description: string;
  location?: string;
  logo_url?: string;
  name: string;
  website?: string;
}

// organization interactors
export async function createOrganization(
  userId: string,
  organizationInput: CreateOrganizationInput,
) {
  const organization = await prisma.organization.create({
    data: {
      name: organizationInput.name,
      owner_id: userId,
      website: organizationInput.website,
      logo_url: organizationInput.logo_url,
      contact_email: organizationInput.contact_email,
      contact_phone: organizationInput.contact_phone,
      location: organizationInput.location,
      description: organizationInput.description,
    },
  });

  return organization;
}

export async function updateOrganization(
  organizationId: string,
  organizationInput: UpdateOrganizationInput,
) {
  return await prisma.organization.update({
    where: { organization_id: organizationId },
    data: {
      contact_email: organizationInput.contact_email,
      contact_phone: organizationInput.contact_phone,
      description: organizationInput.description,
      location: organizationInput.location,
      logo_url: organizationInput.logo_url,
      name: organizationInput.name,
      updated_at: new Date(),
      website: organizationInput.website,
    },
  });
}

export async function getAllOrganizations() {
  return await prisma.organization.findMany();
}

export async function getOrganizationByID(organizationId: string) {
  return await prisma.organization.findUnique({
    where: {
      organization_id: organizationId,
    },
    include: {
      owner: true,
      members: {
        include: { member: true },
      },
      hackathons: true,
    },
  });
}

export async function getOrganizationsByOwner(userId: string) {
  return await prisma.organization.findMany({
    where: { owner_id: userId },
    include: {
      members: true,
    },
  });
}

export async function getOrganizationsByMember(userId: string) {
  const memberships = await prisma.organizationMember.findMany({
    where: { member_id: userId },
    include: {
      organization: {
        include: {
          members: true,
          hackathons: true,
        },
      },
    },
  });

  return memberships.map((m) => ({ ...m.organization, role: m.role }));
}

export async function getOrganizationMembership(
  organizationId: string,
  memberId: string,
) {
  return await prisma.organizationMember.findUnique({
    where: {
      member_id_organization_id: {
        member_id: memberId,
        organization_id: organizationId,
      },
    },
    include: {
      member: true,
    },
  });
}

export async function addOrgMember(
  organizationId: string,
  memberId: string,
  initialRole: OrganizationMemberRole = OrganizationMemberRole.ADMIN,
) {
  const organizationMember = await prisma.organizationMember.create({
    data: {
      member_id: memberId,
      organization_id: organizationId,
      role: initialRole,
    },
    include: {
      member: true,
    },
  });
  return organizationMember;
}

export async function joinOrganization(
  organizationId: string,
  memberId: string,
) {
  return await addOrgMember(
    organizationId,
    memberId,
    OrganizationMemberRole.MEMBER,
  );
}

export async function updateOrgMember(
  organizationId: string,
  memberId: string,
  newRole: OrganizationMemberRole,
) {
  const organizationMember = await prisma.organizationMember.update({
    where: {
      member_id_organization_id: {
        member_id: memberId,
        organization_id: organizationId,
      },
    },
    data: {
      role: newRole,
    },
    include: {
      member: true,
    },
  });
  return organizationMember;
}

// get a user's effective role for an organization
export async function getOrganizationRoleForUser(
  organizationID: string,
  userID: string,
): Promise<OrganizationAccessRole | null> {
  const organization = await prisma.organization.findUnique({
    where: {
      organization_id: organizationID,
    },
    select: {
      owner_id: true,
    },
  });

  if (!organization) {
    return null;
  }

  if (organization.owner_id === userID) {
    return "OWNER";
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      member_id_organization_id: {
        member_id: userID,
        organization_id: organizationID,
      },
    },
    select: {
      role: true,
    },
  });

  return membership?.role ?? null;
}
