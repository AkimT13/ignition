"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowRight, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import {
  createHackathonTeam,
  getHackathonParticipationState,
  joinHackathonTeam,
  leaveHackathonTeam,
  registerForHackathon,
  removeHackathonTeamMember,
  withdrawFromHackathon,
  type Hackathon,
  type HackathonParticipant,
  type HackathonParticipationState,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface HackathonParticipationPanelProps {
  hackathon: Hackathon;
}

interface RegistrationFormState {
  school: string;
  gradYear: string;
  levelOfStudy: string;
  skills: string;
  motivation: string;
  goals: string;
  notes: string;
}

interface CreateTeamFormState {
  name: string;
  capacity: string;
}

type AlertTone = "error" | "info" | "success" | "warning";

interface ToneAlertProps {
  message: string;
  tone: AlertTone;
}

interface RegistrationFormProps {
  formState: RegistrationFormState;
  isDisabled: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  requiresProfile: boolean;
  isTeamRequired: boolean;
  supportsTeams: boolean;
  onChange: <Field extends keyof RegistrationFormState>(
    field: Field,
    value: RegistrationFormState[Field],
  ) => void;
  onSubmit: () => void;
}

interface CurrentTeamCardProps {
  appUserId: string;
  isBusy: boolean;
  canManageTeam: boolean;
  team: NonNullable<HackathonParticipationState["current_team"]>;
  onLeave: () => void;
  onRemoveMember: (memberHackerId: string) => void;
}

interface AvailableTeamsListProps {
  isBusy: boolean;
  canCreateTeam: boolean;
  teams: HackathonParticipationState["available_teams"];
  onJoin: (teamId: string) => void;
}

const INITIAL_REGISTRATION_FORM: RegistrationFormState = {
  school: "",
  gradYear: "",
  levelOfStudy: "",
  skills: "",
  motivation: "",
  goals: "",
  notes: "",
};

const INITIAL_TEAM_FORM: CreateTeamFormState = {
  name: "",
  capacity: "4",
};

function parseSkillsInput(rawSkills: string): string[] {
  return rawSkills
    .split(/[\n,]/)
    .map((skill) => skill.trim())
    .filter(
      (skill, index, skills) =>
        skill.length > 0 && skills.indexOf(skill) === index,
    );
}

function formatRegistrationStatus(status: string): string {
  switch (status) {
    case "ACCEPTED":
      return "Registered";
    case "APPLIED":
      return "Applied";
    case "WAITLISTED":
      return "Waitlisted";
    case "REJECTED":
      return "Rejected";
    case "CLOSED":
      return "Closed";
    default:
      return status;
  }
}

function formatTeamStatus(status: string): string {
  switch (status) {
    case "ACCEPTING":
      return "Accepting members";
    case "FULL":
      return "Team full";
    default:
      return status;
  }
}

function formatJoinDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function ToneAlert({ message, tone }: ToneAlertProps) {
  if (tone === "error") {
    return (
      <Alert variant="destructive">
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function RegistrationForm({
  formState,
  isDisabled,
  isSubmitting,
  onCancel,
  requiresProfile,
  isTeamRequired,
  supportsTeams,
  onChange,
  onSubmit,
}: RegistrationFormProps) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Join Hackathon</DialogTitle>
        <DialogDescription>
          {isTeamRequired
            ? "Register yourself first. After that, you will need to create or join a team."
            : supportsTeams
              ? "Register now, then decide whether you want to work solo or with a team."
              : "Answer the registration questions below to join this hackathon."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6 py-2">
        <Alert>
          <AlertDescription>
            Fields marked with <span className="font-semibold">*</span> are
            required.
          </AlertDescription>
        </Alert>

        {requiresProfile && (
          <div className="space-y-4">
            <div>
              <h5 className="text-sm font-semibold text-foreground">
                Participant Profile
              </h5>
              <p className="mt-1 text-sm text-muted-foreground">
                We need this the first time you register as a participant.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reg-school">
                  School <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="reg-school"
                  value={formState.school}
                  onChange={(event) => onChange("school", event.target.value)}
                  placeholder="San Francisco State University"
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-grad-year">
                  Graduation Year{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="reg-grad-year"
                  type="number"
                  min={1900}
                  value={formState.gradYear}
                  onChange={(event) => onChange("gradYear", event.target.value)}
                  placeholder="2027"
                  disabled={isDisabled}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reg-level">Level of Study</Label>
                <Input
                  id="reg-level"
                  value={formState.levelOfStudy}
                  onChange={(event) =>
                    onChange("levelOfStudy", event.target.value)
                  }
                  placeholder="Undergraduate"
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-skills">Skills</Label>
                <Input
                  id="reg-skills"
                  value={formState.skills}
                  onChange={(event) => onChange("skills", event.target.value)}
                  placeholder="React, Python, Figma"
                  disabled={isDisabled}
                />
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <h5 className="text-sm font-semibold text-foreground">
              Hackathon Questions
            </h5>
            <p className="mt-1 text-sm text-muted-foreground">
              These answers apply only to this hackathon.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-motivation">
              Why do you want to join?{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reg-motivation"
              rows={3}
              value={formState.motivation}
              onChange={(event) => onChange("motivation", event.target.value)}
              placeholder="What excites you about this hackathon?"
              disabled={isDisabled}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-goals">
              What are you hoping to build or learn?{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reg-goals"
              rows={3}
              value={formState.goals}
              onChange={(event) => onChange("goals", event.target.value)}
              placeholder="Share your goals for this event."
              disabled={isDisabled}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-notes">
              Anything else the organizers should know?
            </Label>
            <Textarea
              id="reg-notes"
              rows={3}
              value={formState.notes}
              onChange={(event) => onChange("notes", event.target.value)}
              placeholder="Optional notes"
              disabled={isDisabled}
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isDisabled}
        >
          Cancel
        </Button>
        <Button type="button" onClick={onSubmit} disabled={isDisabled}>
          {isSubmitting ? "Joining..." : "Join Hackathon"}
        </Button>
      </DialogFooter>
    </>
  );
}

function renderMemberActionButton(
  appUserId: string,
  isBusy: boolean,
  canManageTeam: boolean,
  onRemoveMember: (memberHackerId: string) => void,
  team: NonNullable<HackathonParticipationState["current_team"]>,
  member: HackathonParticipant,
) {
  const isCurrentUser = member.user_id === appUserId;
  const canManageMembers = team.is_creator || team.is_lead;

  if (isCurrentUser || !canManageTeam || !canManageMembers) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      onClick={() => onRemoveMember(member.hacker_id)}
      disabled={isBusy}
      className="text-destructive"
    >
      Remove
    </Button>
  );
}

function CurrentTeamCard({
  appUserId,
  isBusy,
  canManageTeam,
  team,
  onLeave,
  onRemoveMember,
}: CurrentTeamCardProps) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-foreground">
            {team.name}
          </h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Code {team.team_code} · {team.member_count}/{team.capacity} members
          </p>
        </div>
        <Badge variant="outline" className="shrink-0">
          {formatTeamStatus(team.status)}
        </Badge>
      </div>

      <div className="space-y-2">
        {team.members.map((member) => {
          const isCurrentUser = member.user_id === appUserId;

          return (
            <div
              key={member.hacker_id}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {member.first_name} {member.last_name}
                  {isCurrentUser ? " (You)" : ""}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Joined {formatJoinDate(member.joined_at)} · {member.email}
                </p>
              </div>

              {renderMemberActionButton(
                appUserId,
                isBusy,
                canManageTeam,
                onRemoveMember,
                team,
                member,
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {canManageTeam ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLeave}
            disabled={isBusy}
          >
            Leave Team
          </Button>
        ) : (
          <Badge variant="secondary">
            Team changes are closed for this hackathon.
          </Badge>
        )}

        {(team.is_creator || team.is_lead) && (
          <Badge variant="secondary">
            {canManageTeam
              ? "You can manage this team's roster."
              : "You were the team lead."}
          </Badge>
        )}
      </div>
    </div>
  );
}

function AvailableTeamsList({
  isBusy,
  canCreateTeam,
  teams,
  onJoin,
}: AvailableTeamsListProps) {
  if (teams.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
        {canCreateTeam
          ? "No teams are open yet. You can create one below."
          : "There are no team actions available right now."}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {teams.map((team) => (
        <div
          key={team.team_id}
          className="rounded-md border border-border bg-card px-4 py-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="truncate text-sm font-semibold text-foreground">
                {team.name}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Code {team.team_code} · {team.member_count}/{team.capacity}{" "}
                members
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              variant={team.can_join ? "default" : "outline"}
              onClick={() => onJoin(team.team_id)}
              disabled={isBusy || !team.can_join}
            >
              {team.can_join ? "Join" : "Full"}
            </Button>
          </div>

          {team.members.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {team.members.map((member) => (
                <Badge
                  key={member.hacker_id}
                  variant="secondary"
                  className="font-normal"
                >
                  {member.first_name} {member.last_name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function HackathonParticipationPanel({
  hackathon,
}: HackathonParticipationPanelProps) {
  const {
    appUser,
    loading: userLoading,
    needsOnboarding,
    error: appUserError,
    isSignedIn,
    getToken,
  } = useAppUser();
  const [participationState, setParticipationState] =
    useState<HackathonParticipationState | null>(null);
  const [isLoadingState, setIsLoadingState] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);
  const [registrationForm, setRegistrationForm] =
    useState<RegistrationFormState>(INITIAL_REGISTRATION_FORM);
  const [teamForm, setTeamForm] = useState<CreateTeamFormState>(INITIAL_TEAM_FORM);

  const supportsTeams = hackathon.participation_type !== "SOLO";
  const isTeamRequired = hackathon.participation_type === "TEAM";
  const isBusy = activeAction !== null;

  useEffect(() => {
    if (!isSignedIn || !appUser || needsOnboarding) {
      setParticipationState(null);
      return;
    }

    let isCancelled = false;

    async function loadParticipationState() {
      setIsLoadingState(true);
      setErrorMessage(null);

      try {
        const token = await getToken();
        if (!token) {
          throw new Error("Could not access your session token");
        }

        const state = await getHackathonParticipationState(
          token,
          hackathon.hackathon_id,
        );
        if (!isCancelled) {
          setParticipationState(state);
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load participation details",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingState(false);
        }
      }
    }

    loadParticipationState();

    return () => {
      isCancelled = true;
    };
  }, [appUser, getToken, hackathon.hackathon_id, isSignedIn, needsOnboarding]);

  function updateRegistrationForm<Field extends keyof RegistrationFormState>(
    field: Field,
    value: RegistrationFormState[Field],
  ) {
    setRegistrationForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateTeamForm<Field extends keyof CreateTeamFormState>(
    field: Field,
    value: CreateTeamFormState[Field],
  ) {
    setTeamForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function applyMutation(
    actionName: string,
    mutation: (token: string) => Promise<HackathonParticipationState>,
    nextSuccessMessage?: string,
  ): Promise<boolean> {
    setActiveAction(actionName);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Could not access your session token");
      }

      const nextState = await mutation(token);
      setParticipationState(nextState);

      if (nextSuccessMessage) {
        setSuccessMessage(nextSuccessMessage);
      }

      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong",
      );

      return false;
    } finally {
      setActiveAction(null);
    }
  }

  async function handleRegister() {
    if (!participationState?.can_register) {
      return;
    }

    const motivation = registrationForm.motivation.trim();
    const goals = registrationForm.goals.trim();

    if (motivation.length === 0 || goals.length === 0) {
      setErrorMessage("Please answer the required hackathon questions.");
      return;
    }

    if (participationState.requires_profile) {
      const school = registrationForm.school.trim();
      const gradYear = Number.parseInt(registrationForm.gradYear, 10);

      if (school.length === 0 || !Number.isInteger(gradYear) || gradYear < 1900) {
        setErrorMessage(
          "Please complete your participant profile before joining.",
        );
        return;
      }
    }

    const didRegister = await applyMutation(
      "register",
      (token) =>
        registerForHackathon(token, hackathon.hackathon_id, {
          profile: participationState.requires_profile
            ? {
                school: registrationForm.school.trim(),
                grad_year: Number.parseInt(registrationForm.gradYear, 10),
                level_of_study:
                  registrationForm.levelOfStudy.trim() || null,
                skills: parseSkillsInput(registrationForm.skills),
              }
            : undefined,
          answers: {
            motivation,
            goals,
            notes: registrationForm.notes.trim() || null,
          },
        }),
      "You are registered for this hackathon.",
    );

    if (didRegister) {
      setIsRegistrationModalOpen(false);
    }
  }

  async function handleWithdraw() {
    await applyMutation(
      "withdraw",
      (token) => withdrawFromHackathon(token, hackathon.hackathon_id),
      "Your participation has been withdrawn.",
    );
  }

  async function handleCreateTeam() {
    const name = teamForm.name.trim();
    const capacity = Number.parseInt(teamForm.capacity, 10);

    if (name.length === 0) {
      setErrorMessage("Enter a team name before creating your team.");
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 2) {
      setErrorMessage("Team capacity must be at least 2.");
      return;
    }

    const didCreateTeam = await applyMutation(
      "create-team",
      (token) =>
        createHackathonTeam(token, hackathon.hackathon_id, {
          name,
          capacity,
        }),
      "Your team has been created.",
    );

    if (didCreateTeam) {
      setTeamForm(INITIAL_TEAM_FORM);
    }
  }

  async function handleJoinTeam(teamId: string) {
    await applyMutation(
      `join-team-${teamId}`,
      (token) => joinHackathonTeam(token, hackathon.hackathon_id, teamId),
      "You joined the team.",
    );
  }

  async function handleLeaveTeam() {
    if (!participationState?.current_team) {
      return;
    }

    const currentTeam = participationState.current_team;

    await applyMutation(
      "leave-team",
      (token) =>
        leaveHackathonTeam(
          token,
          hackathon.hackathon_id,
          currentTeam.team_id,
        ),
      "You left the team.",
    );
  }

  async function handleRemoveMember(memberHackerId: string) {
    if (!participationState?.current_team) {
      return;
    }

    const currentTeam = participationState.current_team;

    await applyMutation(
      `remove-member-${memberHackerId}`,
      (token) =>
        removeHackathonTeamMember(
          token,
          hackathon.hackathon_id,
          currentTeam.team_id,
          memberHackerId,
        ),
      "The team member has been removed.",
    );
  }

  if (userLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participation</CardTitle>
          <CardDescription>
            Loading your participation options...
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!isSignedIn) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participation</CardTitle>
          <CardDescription>
            Sign in to join this hackathon, answer registration questions, and
            manage your team.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <SignInButton mode="redirect">
            <Button variant="outline" size="sm">
              Sign In
            </Button>
          </SignInButton>
          <SignUpButton mode="redirect">
            <Button size="sm">Create Account</Button>
          </SignUpButton>
        </CardContent>
      </Card>
    );
  }

  if (needsOnboarding) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participation</CardTitle>
          <CardDescription>
            Finish onboarding before you can join hackathons and manage teams.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="sm">
            <Link href="/onboarding">Complete Onboarding</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (appUserError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participation</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>{appUserError}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (!appUser) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participation</CardTitle>
          <CardDescription>Loading your account details...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const isRegistered = !!participationState?.is_registered;
  const statusAllowsSubmit = hackathon.status === "LIVE";
  const teamRequirementMet =
    !supportsTeams || !!participationState?.current_team || !isTeamRequired;
  const existingSubmission = participationState?.existing_submission ?? null;
  const hasSubmitted = !!existingSubmission;
  const canSubmitProject =
    isRegistered && statusAllowsSubmit && teamRequirementMet && !hasSubmitted;

  const submitBlockedReason = hasSubmitted
    ? null
    : !statusAllowsSubmit
      ? `Submissions open when this hackathon is live. Current status: ${hackathon.status}.`
      : !teamRequirementMet
        ? "Join or create a team before you can submit a project."
        : null;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Participation</CardTitle>
              <CardDescription>
                Register yourself first, then manage your team here.
              </CardDescription>
            </div>

            {participationState?.registration && (
              <Badge variant="default">
                {formatRegistrationStatus(
                  participationState.registration.status,
                )}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {errorMessage && (
            <ToneAlert message={errorMessage} tone="error" />
          )}
          {successMessage && (
            <ToneAlert message={successMessage} tone="success" />
          )}

          {isLoadingState || !participationState ? (
            <p className="text-sm text-muted-foreground">
              Loading your participation details...
            </p>
          ) : (
            <>
              {!participationState.is_registered ? (
                <>
                  {participationState.eligibility_message && (
                    <ToneAlert
                      message={participationState.eligibility_message}
                      tone={
                        participationState.can_register ? "info" : "warning"
                      }
                    />
                  )}

                  {participationState.can_register ? (
                    <div className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">
                          Ready to join?
                        </h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Open the registration form to answer the required
                          questions.
                        </p>
                      </div>

                      <Button
                        type="button"
                        className="w-full"
                        onClick={() => setIsRegistrationModalOpen(true)}
                        disabled={isBusy}
                      >
                        Join Hackathon
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Registration is not currently available for this
                      hackathon.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-md border border-border bg-muted/30 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-foreground">
                          You are registered
                        </h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Your registration answers are saved for this
                          hackathon.
                        </p>
                      </div>

                      {participationState.can_withdraw && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleWithdraw}
                          disabled={isBusy}
                          className="text-destructive"
                        >
                          {activeAction === "withdraw"
                            ? "Withdrawing..."
                            : "Withdraw"}
                        </Button>
                      )}
                    </div>

                    {participationState.registration?.answers && (
                      <div className="mt-4 space-y-3 text-sm">
                        <div>
                          <span className="font-medium text-foreground">
                            Why you joined:
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {participationState.registration.answers.motivation}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-foreground">
                            Your goals:
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {participationState.registration.answers.goals}
                          </span>
                        </div>
                        {participationState.registration.answers.notes && (
                          <div>
                            <span className="font-medium text-foreground">
                              Notes:
                            </span>{" "}
                            <span className="text-muted-foreground">
                              {participationState.registration.answers.notes}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {supportsTeams && (
                    <div className="space-y-5">
                      {isTeamRequired && !participationState.current_team && (
                        <ToneAlert
                          message="This hackathon is team-based. Create a team or join an existing one to complete your participation."
                          tone="warning"
                        />
                      )}

                      {participationState.current_team ? (
                        <CurrentTeamCard
                          appUserId={appUser.user_id}
                          isBusy={isBusy}
                          canManageTeam={participationState.can_withdraw}
                          team={participationState.current_team}
                          onLeave={handleLeaveTeam}
                          onRemoveMember={handleRemoveMember}
                        />
                      ) : (
                        <div className="space-y-5">
                          <div className="space-y-3">
                            <div>
                              <h4 className="text-sm font-semibold text-foreground">
                                Join an Existing Team
                              </h4>
                              <p className="mt-1 text-sm text-muted-foreground">
                                Browse open teams for this hackathon and join
                                one directly.
                              </p>
                            </div>

                            <AvailableTeamsList
                              isBusy={isBusy}
                              canCreateTeam={
                                participationState.can_create_team
                              }
                              teams={participationState.available_teams}
                              onJoin={handleJoinTeam}
                            />
                          </div>

                          {participationState.can_create_team && (
                            <div className="space-y-4 border-t border-border pt-5">
                              <div>
                                <h4 className="text-sm font-semibold text-foreground">
                                  Create a Team
                                </h4>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  Start a team and invite other participants to
                                  join you.
                                </p>
                              </div>

                              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                                <div className="space-y-2">
                                  <Label htmlFor="team-name">Team Name</Label>
                                  <Input
                                    id="team-name"
                                    value={teamForm.name}
                                    onChange={(event) =>
                                      updateTeamForm("name", event.target.value)
                                    }
                                    placeholder="Builder Guild"
                                    disabled={isBusy}
                                  />
                                </div>

                                <div className="space-y-2">
                                  <Label htmlFor="team-capacity">Capacity</Label>
                                  <Input
                                    id="team-capacity"
                                    type="number"
                                    min={2}
                                    value={teamForm.capacity}
                                    onChange={(event) =>
                                      updateTeamForm(
                                        "capacity",
                                        event.target.value,
                                      )
                                    }
                                    disabled={isBusy}
                                  />
                                </div>
                              </div>

                              <Button
                                type="button"
                                onClick={handleCreateTeam}
                                disabled={isBusy}
                              >
                                {activeAction === "create-team"
                                  ? "Creating..."
                                  : "Create Team"}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <Separator />
                  <div className="space-y-3 rounded-md border border-border bg-accent/40 p-4">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">
                        {hasSubmitted
                          ? "Project submitted"
                          : "Submit your project"}
                      </h4>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {hasSubmitted
                          ? `"${existingSubmission?.title}" was submitted for this hackathon. Only one submission is allowed per participant.`
                          : submitBlockedReason
                            ? submitBlockedReason
                            : "Share what your team built for this hackathon."}
                      </p>
                    </div>
                    {hasSubmitted ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
                        <CheckCircle
                          className="h-4 w-4"
                          weight="fill"
                          aria-hidden
                        />
                        Project Submitted
                      </div>
                    ) : canSubmitProject ? (
                      <Button asChild className="w-full">
                        <Link
                          href={`/hackathons/${hackathon.hackathon_id}/submit`}
                        >
                          Submit Project
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                      </Button>
                    ) : (
                      <Button type="button" className="w-full" disabled>
                        Submit Project
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={isRegistrationModalOpen}
        onOpenChange={(open) => {
          if (!isBusy) {
            setIsRegistrationModalOpen(open);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {participationState?.can_register && (
            <RegistrationForm
              formState={registrationForm}
              isDisabled={isBusy}
              isSubmitting={activeAction === "register"}
              onCancel={() => setIsRegistrationModalOpen(false)}
              requiresProfile={participationState.requires_profile}
              isTeamRequired={isTeamRequired}
              supportsTeams={supportsTeams}
              onChange={updateRegistrationForm}
              onSubmit={handleRegister}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
