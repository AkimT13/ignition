import { OrganizationMemberRole } from "../generated/prisma/client.js";

/**
 * Centralized organization role rules used by membership APIs so the rest of
 * the lifecycle can share one permission model.
 */
export type OrganizationAccessRole = "OWNER" | OrganizationMemberRole;

export function isOrganizationRole(
  value: unknown,
): value is OrganizationMemberRole {
  return (
    typeof value === "string" &&
    Object.values(OrganizationMemberRole).includes(
      value as OrganizationMemberRole,
    )
  );
}

export function canManageOrganizationMembers(
  actorRole: OrganizationAccessRole | null,
): boolean {
  return actorRole === "OWNER" || actorRole === OrganizationMemberRole.ADMIN;
}

export function canManageOrganizationSettings(
  actorRole: OrganizationAccessRole | null,
): boolean {
  return actorRole === "OWNER" || actorRole === OrganizationMemberRole.ADMIN;
}

export function canAssignOrganizationRole(
  actorRole: OrganizationAccessRole,
  nextRole: OrganizationMemberRole,
): boolean {
  if (actorRole === "OWNER") {
    return true;
  }

  return (
    actorRole === OrganizationMemberRole.ADMIN &&
    nextRole !== OrganizationMemberRole.ADMIN
  );
}

export function canTransitionOrganizationRole(
  actorRole: OrganizationAccessRole,
  currentRole: OrganizationMemberRole,
  nextRole: OrganizationMemberRole,
): boolean {
  if (actorRole === "OWNER") {
    return true;
  }

  return (
    actorRole === OrganizationMemberRole.ADMIN &&
    currentRole !== OrganizationMemberRole.ADMIN &&
    nextRole !== OrganizationMemberRole.ADMIN
  );
}
