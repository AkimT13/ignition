"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus } from "@phosphor-icons/react/dist/ssr";
import {
  addOrgMember,
  getOrganization,
  joinOrganization,
  updateOrganization,
  updateOrgMemberRole,
  type Organization,
  type OrganizationRole,
  type OrgMember,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HackathonStatusBadge } from "@/components/hackathons/HackathonStatusBadge";

const OWNER_ROLE = "OWNER" as const;
const ROLE_OPTIONS: OrganizationRole[] = ["ADMIN", "JUDGE", "MEMBER"];
const TAB_VALUES = ["details", "hackathons", "members"] as const;
type TabValue = (typeof TAB_VALUES)[number];

interface MemberDisplay {
  email: string | null;
  first_name: string;
  last_name: string;
}

interface OrganizationFormState {
  contact_email: string;
  contact_phone: string;
  description: string;
  location: string;
  name: string;
  website: string;
}

function getMemberDisplay(member: OrgMember): MemberDisplay | undefined {
  return member.member ?? member.user;
}

function isOrganizationRole(value: string): value is OrganizationRole {
  return ROLE_OPTIONS.includes(value as OrganizationRole);
}

function buildOrganizationFormState(
  organization: Organization,
): OrganizationFormState {
  return {
    contact_email: organization.contact_email,
    contact_phone: organization.contact_phone,
    description: organization.description,
    location: organization.location ?? "",
    name: organization.name,
    website: organization.website ?? "",
  };
}

function isTabValue(value: string | null): value is TabValue {
  return !!value && TAB_VALUES.includes(value as TabValue);
}

export default function OrganizationSettingsPage(): ReactElement {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const orgIdParam = params.orgId;
  const orgId = Array.isArray(orgIdParam) ? orgIdParam[0] : orgIdParam ?? "";
  const { appUser, loading: userLoading, needsOnboarding, getToken } = useAppUser();

  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditingOrganization, setIsEditingOrganization] = useState(false);
  const [isSavingOrganization, setIsSavingOrganization] = useState(false);
  const [organizationForm, setOrganizationForm] = useState<OrganizationFormState | null>(null);

  const [newMemberIdentifier, setNewMemberIdentifier] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<OrganizationRole>("ADMIN");
  const [isJoiningOrganization, setIsJoiningOrganization] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberSuccess, setMemberSuccess] = useState<string | null>(null);

  const tabParam = searchParams.get("tab");
  const activeTab: TabValue = isTabValue(tabParam) ? tabParam : "details";

  useEffect(() => {
    if (!userLoading && needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router, userLoading]);

  const loadOrganization = useCallback(async (): Promise<void> => {
    try {
      const data = await getOrganization(orgId);
      setOrg(data);
      setOrganizationForm(buildOrganizationFormState(data));
      setError(null);
    } catch {
      setError("Organization not found");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadOrganization();
  }, [loadOrganization]);

  function handleTabChange(value: string): void {
    if (!isTabValue(value)) return;
    const params = new URLSearchParams(searchParams.toString());
    if (value === "details") {
      params.delete("tab");
    } else {
      params.set("tab", value);
    }
    const query = params.toString();
    router.replace(
      `/organizations/${orgId}/settings${query ? `?${query}` : ""}`,
      { scroll: false },
    );
  }

  async function handleAddMember(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setMemberError(null);
    setMemberSuccess(null);

    const identifier = newMemberIdentifier.trim();
    if (!identifier) {
      setMemberError("Please enter an email or username");
      return;
    }

    try {
      const token = await getToken();
      if (!token) return;
      await addOrgMember(token, orgId, identifier, newMemberRole);
      setMemberSuccess("Member added successfully");
      setNewMemberIdentifier("");
      await loadOrganization();
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Failed to add member");
    }
  }

  async function handleJoinOrganization(): Promise<void> {
    setMemberError(null);
    setMemberSuccess(null);
    setIsJoiningOrganization(true);

    try {
      const token = await getToken();
      if (!token) return;
      await joinOrganization(token, orgId);
      setMemberSuccess("Joined organization successfully");
      await loadOrganization();
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : "Failed to join organization",
      );
    } finally {
      setIsJoiningOrganization(false);
    }
  }

  async function handleOrganizationSubmit(
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    e.preventDefault();
    if (!organizationForm) return;

    setMemberError(null);
    setMemberSuccess(null);

    if (
      organizationForm.name.trim() === "" ||
      organizationForm.description.trim() === "" ||
      organizationForm.contact_email.trim() === "" ||
      organizationForm.contact_phone.trim() === ""
    ) {
      setMemberError(
        "Organization name, description, contact email, and contact phone are required",
      );
      return;
    }

    try {
      setIsSavingOrganization(true);
      const token = await getToken();
      if (!token) return;

      await updateOrganization(token, orgId, {
        contact_email: organizationForm.contact_email.trim(),
        contact_phone: organizationForm.contact_phone.trim(),
        description: organizationForm.description.trim(),
        location:
          organizationForm.location.trim() === ""
            ? undefined
            : organizationForm.location.trim(),
        name: organizationForm.name.trim(),
        website:
          organizationForm.website.trim() === ""
            ? undefined
            : organizationForm.website.trim(),
      });
      setIsEditingOrganization(false);
      setMemberSuccess("Organization updated successfully");
      await loadOrganization();
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : "Failed to update organization",
      );
    } finally {
      setIsSavingOrganization(false);
    }
  }

  async function handleRoleChange(
    memberId: string,
    newRole: OrganizationRole,
  ): Promise<void> {
    setMemberError(null);
    setMemberSuccess(null);

    try {
      const token = await getToken();
      if (!token) return;
      await updateOrgMemberRole(token, orgId, memberId, newRole);
      setMemberSuccess("Member role updated successfully");
      await loadOrganization();
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Failed to update role");
    }
  }

  function handleOrganizationFormChange(
    field: keyof OrganizationFormState,
    value: string,
  ): void {
    setOrganizationForm((currentForm) => {
      if (!currentForm) return currentForm;
      return { ...currentForm, [field]: value };
    });
  }

  function handleOrganizationEditToggle(): void {
    if (!org) return;
    if (isEditingOrganization) {
      setOrganizationForm(buildOrganizationFormState(org));
    }
    setIsEditingOrganization((currentValue) => !currentValue);
  }

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background px-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{error || "Organization not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const currentMembership = org.members?.find(
    (member) => member.member_id === appUser?.user_id,
  );
  const currentRole = appUser?.user_id === org.owner_id
    ? OWNER_ROLE
    : currentMembership?.role ?? null;
  const isOwner = currentRole === OWNER_ROLE;
  const isLeadership = currentRole === OWNER_ROLE || currentRole === "ADMIN";
  const canAddAdminMembers = currentRole === OWNER_ROLE;
  const isMember = Boolean(currentMembership) || isOwner;
  const members = (org.members as OrgMember[]) || [];
  const currentMember = members.find((member) => member.member_id === appUser?.user_id);
  const canReviewSubmissions =
    isOwner || currentMember?.role === "ADMIN" || currentMember?.role === "JUDGE";
  const canManageWinners = isOwner || currentMember?.role === "ADMIN";

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <div className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to Dashboard
          </Link>
        </div>

        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {org.name}
            </h1>
            <p className="mt-2 text-muted-foreground">
              View and manage your organization settings.
            </p>
          </div>

          {!isMember && appUser && (
            <Button
              type="button"
              onClick={handleJoinOrganization}
              disabled={isJoiningOrganization}
            >
              {isJoiningOrganization ? "Joining..." : "Join Organization"}
            </Button>
          )}
        </div>

        {(memberError || memberSuccess) && (
          <div className="mb-6 space-y-3">
            {memberError && (
              <Alert variant="destructive">
                <AlertDescription>{memberError}</AlertDescription>
              </Alert>
            )}
            {memberSuccess && (
              <Alert>
                <AlertDescription>{memberSuccess}</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="hackathons">Hackathons</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-6">
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Organization Details</CardTitle>
                  <CardDescription className="mt-1.5">
                    Public information about your organization.
                  </CardDescription>
                </div>
                {isLeadership && organizationForm && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleOrganizationEditToggle}
                  >
                    {isEditingOrganization ? "Cancel" : "Edit"}
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {isEditingOrganization && organizationForm ? (
                  <form onSubmit={handleOrganizationSubmit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="org-name">Name</Label>
                      <Input
                        id="org-name"
                        type="text"
                        value={organizationForm.name}
                        onChange={(event) =>
                          handleOrganizationFormChange("name", event.target.value)
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="org-description">Description</Label>
                      <Textarea
                        id="org-description"
                        value={organizationForm.description}
                        onChange={(event) =>
                          handleOrganizationFormChange(
                            "description",
                            event.target.value,
                          )
                        }
                        rows={4}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="org-website">Website</Label>
                      <Input
                        id="org-website"
                        type="url"
                        value={organizationForm.website}
                        onChange={(event) =>
                          handleOrganizationFormChange(
                            "website",
                            event.target.value,
                          )
                        }
                      />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="org-contact-email">Contact Email</Label>
                        <Input
                          id="org-contact-email"
                          type="email"
                          value={organizationForm.contact_email}
                          onChange={(event) =>
                            handleOrganizationFormChange(
                              "contact_email",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="org-contact-phone">Contact Phone</Label>
                        <Input
                          id="org-contact-phone"
                          type="tel"
                          value={organizationForm.contact_phone}
                          onChange={(event) =>
                            handleOrganizationFormChange(
                              "contact_phone",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="org-location">Location</Label>
                      <Input
                        id="org-location"
                        type="text"
                        value={organizationForm.location}
                        onChange={(event) =>
                          handleOrganizationFormChange(
                            "location",
                            event.target.value,
                          )
                        }
                      />
                    </div>

                    <div className="flex justify-end border-t border-border pt-5">
                      <Button type="submit" disabled={isSavingOrganization}>
                        {isSavingOrganization ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Name
                      </dt>
                      <dd className="mt-1 text-foreground">{org.name}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Description
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap text-foreground">
                        {org.description}
                      </dd>
                    </div>
                    {org.website && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Website
                        </dt>
                        <dd className="mt-1 text-foreground">{org.website}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Contact Email
                      </dt>
                      <dd className="mt-1 text-foreground">
                        {org.contact_email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Contact Phone
                      </dt>
                      <dd className="mt-1 text-foreground">
                        {org.contact_phone}
                      </dd>
                    </div>
                    {org.location && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Location
                        </dt>
                        <dd className="mt-1 text-foreground">{org.location}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hackathons" className="mt-6">
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Hackathons</CardTitle>
                  <CardDescription className="mt-1.5">
                    Hackathons hosted by this organization.
                  </CardDescription>
                </div>
                {isOwner && (
                  <Button asChild size="sm">
                    <Link
                      href={`/organizations/${orgId}/hackathons/new`}
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      Create Hackathon
                    </Link>
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {org.hackathons && org.hackathons.length > 0 ? (
                  <div className="space-y-3">
                    {org.hackathons.map((hackathon) => (
                      <div
                        key={hackathon.hackathon_id}
                        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center md:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <HackathonStatusBadge status={hackathon.status} />
                          </div>
                          <p className="font-semibold text-foreground">
                            {hackathon.name}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/hackathons/${hackathon.hackathon_id}`}>
                              View
                            </Link>
                          </Button>
                          {canReviewSubmissions && (
                            <Button asChild variant="outline" size="sm">
                              <Link
                                href={`/organizations/${orgId}/hackathons/${hackathon.hackathon_id}/review`}
                              >
                                Review
                              </Link>
                            </Button>
                          )}
                          {canManageWinners && (
                            <Button asChild variant="outline" size="sm">
                              <Link
                                href={`/organizations/${orgId}/hackathons/${hackathon.hackathon_id}/winners`}
                              >
                                Winners
                              </Link>
                            </Button>
                          )}
                          <Button asChild size="sm">
                            <Link
                              href={`/organizations/${orgId}/hackathons/${hackathon.hackathon_id}/edit`}
                            >
                              Edit
                            </Link>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No hackathons yet.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Members</CardTitle>
                <CardDescription className="mt-1.5">
                  People with access to this organization.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {org.owner && (
                  <div className="mb-4 flex items-center justify-between rounded-lg border border-border bg-muted/40 p-4">
                    <div>
                      <p className="font-medium text-foreground">
                        {org.owner.first_name} {org.owner.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {org.owner.email}
                      </p>
                    </div>
                    <Badge>OWNER</Badge>
                  </div>
                )}

                {members.length > 0 && (
                  <div className="space-y-3">
                    {members.map((member) => {
                      const display = getMemberDisplay(member);
                      return (
                        <div
                          key={member.member_id}
                          className="flex items-center justify-between rounded-lg border border-border bg-card p-4"
                        >
                          <div>
                            <p className="font-medium text-foreground">
                              {display?.first_name} {display?.last_name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {display?.email}
                            </p>
                          </div>
                          {isLeadership ? (
                            <Select
                              value={member.role}
                              onValueChange={(value) => {
                                if (!isOrganizationRole(value)) return;
                                void handleRoleChange(member.member_id, value);
                              }}
                              disabled={!canAddAdminMembers && member.role === "ADMIN"}
                            >
                              <SelectTrigger size="sm" className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ROLE_OPTIONS.filter(
                                  (role) => canAddAdminMembers || role !== "ADMIN",
                                ).map((role) => (
                                  <SelectItem key={role} value={role}>
                                    {role}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant="secondary">{member.role}</Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {isLeadership && (
                  <>
                    <Separator className="my-6" />
                    <h3 className="mb-1 text-sm font-semibold text-foreground">
                      Add Member
                    </h3>
                    <p className="mb-4 text-xs text-muted-foreground">
                      The user must already have an account on the platform.
                    </p>
                    <form
                      onSubmit={handleAddMember}
                      className="flex flex-col gap-3 sm:flex-row"
                    >
                      <div className="flex-1 space-y-2">
                        <Label htmlFor="new-member-identifier">
                          Email or Username
                        </Label>
                        <Input
                          id="new-member-identifier"
                          type="text"
                          value={newMemberIdentifier}
                          onChange={(event) =>
                            setNewMemberIdentifier(event.target.value)
                          }
                          placeholder="user@example.com or johndoe"
                        />
                      </div>
                      <div className="space-y-2 sm:w-40">
                        <Label htmlFor="new-member-role">Role</Label>
                        <Select
                          value={newMemberRole}
                          onValueChange={(value) => {
                            if (!isOrganizationRole(value)) return;
                            setNewMemberRole(value);
                          }}
                        >
                          <SelectTrigger id="new-member-role" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLE_OPTIONS.filter(
                              (role) => canAddAdminMembers || role !== "ADMIN",
                            ).map((role) => (
                              <SelectItem key={role} value={role}>
                                {role}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button type="submit">Add</Button>
                      </div>
                    </form>
                  </>
                )}

                {members.length === 0 && !isLeadership && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No additional members yet.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
