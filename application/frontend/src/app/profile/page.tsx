"use client";

import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  getMyHackerProfile,
  saveMyHackerProfile,
  HACKER_ROLE_OPTIONS,
  REGION_OPTIONS,
  SKILL_OPTIONS,
  VISIBILITY_OPTIONS,
  type HackerRoleValue,
  type MyHackerProfile,
  type RegionValue,
  type SkillValue,
  type User,
  type VisibilityValue,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface ProfileFormState {
  bio: string;
  github: string;
  grad_year: string;
  level_of_study: string;
  linkedin: string;
  location: string;
  portfolio: string;
  region: RegionValue;
  resume: string;
  roles: HackerRoleValue[];
  school: string;
  skills: SkillValue[];
  visibility: VisibilityValue;
}

const DEFAULT_PROFILE_FORM: ProfileFormState = {
  bio: "",
  github: "",
  grad_year: "",
  level_of_study: "",
  linkedin: "",
  location: "",
  portfolio: "",
  region: "SAN_FRANCISCO",
  resume: "",
  roles: [],
  school: "",
  skills: [],
  visibility: "PRIVATE",
};

function formatEnumLabel(value: string): string {
  const specialLabels: Record<string, string> = {
    AWS: "AWS",
    AWS_STACK: "AWS Stack",
    JAVASCRIPT: "JavaScript",
    MEAN: "MEAN",
    MERN: "MERN",
    NEXTJS: "Next.js",
    NODEJS: "Node.js",
    POSTGRES: "Postgres",
    SQL: "SQL",
    TYPESCRIPT: "TypeScript",
  };

  if (specialLabels[value]) return specialLabels[value];

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function buildProfileFormState(
  profile: MyHackerProfile | null,
  user: User | null,
): ProfileFormState {
  return {
    bio: user?.bio ?? "",
    github: user?.github ?? "",
    grad_year: profile ? String(profile.grad_year) : "",
    level_of_study: profile?.level_of_study ?? "",
    linkedin: user?.linkedin ?? "",
    location: user?.location ?? "",
    portfolio: user?.portfolio ?? "",
    region: profile?.region ?? "SAN_FRANCISCO",
    resume: user?.resume ?? "",
    roles: profile?.roles ?? [],
    school: profile?.school ?? "",
    skills: profile?.skills ?? [],
    visibility: profile?.visibility ?? "PRIVATE",
  };
}

function toggleArrayValue<T extends string>(
  values: T[],
  targetValue: T,
): T[] {
  return values.includes(targetValue)
    ? values.filter((value) => value !== targetValue)
    : [...values, targetValue];
}

function CheckboxGroup<T extends string>({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  onChange: (values: T[]) => void;
  options: readonly T[];
  values: T[];
}): ReactElement {
  return (
    <div className="space-y-3">
      <Label>{label}</Label>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
          >
            <Checkbox
              checked={values.includes(option)}
              onCheckedChange={() => onChange(toggleArrayValue(values, option))}
            />
            <span>{formatEnumLabel(option)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage(): ReactElement {
  const router = useRouter();
  const {
    appUser,
    getToken,
    isSignedIn,
    loading: userLoading,
    needsOnboarding,
  } = useAppUser();
  const [formState, setFormState] =
    useState<ProfileFormState>(DEFAULT_PROFILE_FORM);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !isSignedIn) {
      router.replace("/sign-in");
    }
  }, [isSignedIn, router, userLoading]);

  useEffect(() => {
    if (!userLoading && needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router, userLoading]);

  useEffect(() => {
    async function loadProfile(): Promise<void> {
      try {
        const token = await getToken();
        if (!token) return;

        const currentProfile = await getMyHackerProfile(token);
        setFormState(buildProfileFormState(currentProfile, appUser));
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load profile",
        );
      } finally {
        setLoading(false);
      }
    }

    if (isSignedIn && appUser) {
      void loadProfile();
    }
  }, [appUser, getToken, isSignedIn]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const parsedGradYear = Number.parseInt(formState.grad_year, 10);
    if (
      formState.school.trim() === "" ||
      formState.grad_year.trim() === "" ||
      Number.isNaN(parsedGradYear)
    ) {
      setError("School and graduation year are required.");
      return;
    }

    if (formState.skills.length === 0) {
      setError("Please select at least one skill.");
      return;
    }

    if (formState.roles.length === 0) {
      setError("Please select at least one role.");
      return;
    }

    try {
      setIsSaving(true);
      const token = await getToken();
      if (!token) return;

      await saveMyHackerProfile(token, {
        bio: formState.bio.trim() || null,
        github: formState.github.trim() || null,
        grad_year: parsedGradYear,
        level_of_study: formState.level_of_study.trim() || null,
        linkedin: formState.linkedin.trim() || null,
        location: formState.location.trim() || null,
        portfolio: formState.portfolio.trim() || null,
        region: formState.region,
        resume: formState.resume.trim() || null,
        roles: formState.roles,
        school: formState.school.trim(),
        skills: formState.skills,
        visibility: formState.visibility,
      });

      setSuccess("Profile saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Failed to save profile",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (loading || userLoading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  const displayName =
    [appUser?.first_name, appUser?.last_name].filter(Boolean).join(" ") ||
    appUser?.username ||
    "Profile";
  const displayEmail = appUser?.email ?? "";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="overflow-hidden border-border/80 bg-gradient-to-br from-card via-card to-accent/60">
            <CardContent className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary ring-4 ring-accent/50">
                  {initial}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                      Profile
                    </h1>
                    <Badge variant="outline">
                      {formatEnumLabel(formState.visibility)}
                    </Badge>
                    {appUser?.is_recruiter && (
                      <Badge variant="secondary">Recruiter</Badge>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {displayName}
                    {displayEmail ? ` - ${displayEmail}` : ""}
                  </p>
                  <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                    Manage your account details, public profile, and structured
                    matching fields from one place.
                  </p>
                </div>
              </div>

              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="public" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 sm:w-fit">
              <TabsTrigger value="public">Profile</TabsTrigger>
              <TabsTrigger value="matching">Matching</TabsTrigger>
              <TabsTrigger value="account">Account</TabsTrigger>
            </TabsList>

            <TabsContent value="public" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Public Profile</CardTitle>
                  <CardDescription>
                    These fields appear on your profile and recruiter candidate
                    cards.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={formState.location}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            location: event.target.value,
                          }))
                        }
                        placeholder="San Francisco, CA"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="github">GitHub</Label>
                      <Input
                        id="github"
                        value={formState.github}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            github: event.target.value,
                          }))
                        }
                        placeholder="https://github.com/username"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="linkedin">LinkedIn</Label>
                      <Input
                        id="linkedin"
                        value={formState.linkedin}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            linkedin: event.target.value,
                          }))
                        }
                        placeholder="https://linkedin.com/in/username"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="portfolio">Portfolio</Label>
                      <Input
                        id="portfolio"
                        value={formState.portfolio}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            portfolio: event.target.value,
                          }))
                        }
                        placeholder="https://your-site.example"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="resume">Resume</Label>
                    <Input
                      id="resume"
                      value={formState.resume}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          resume: event.target.value,
                        }))
                      }
                      placeholder="https://your-site.example/resume.pdf"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={formState.bio}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          bio: event.target.value,
                        }))
                      }
                      placeholder="Short summary of what you build and what roles you are looking for."
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="matching" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Recruiter Matching</CardTitle>
                  <CardDescription>
                    These structured fields drive recruiter recommendations and
                    candidate search.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="school">
                        School <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="school"
                        value={formState.school}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            school: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="grad_year">
                        Graduation Year{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="grad_year"
                        type="number"
                        value={formState.grad_year}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            grad_year: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="level_of_study">Level of Study</Label>
                      <Input
                        id="level_of_study"
                        value={formState.level_of_study}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            level_of_study: event.target.value,
                          }))
                        }
                        placeholder="e.g. Undergraduate"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="region">Region</Label>
                      <Select
                        value={formState.region}
                        onValueChange={(value: RegionValue) =>
                          setFormState((current) => ({
                            ...current,
                            region: value,
                          }))
                        }
                      >
                        <SelectTrigger id="region" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {REGION_OPTIONS.map((region) => (
                            <SelectItem key={region} value={region}>
                              {formatEnumLabel(region)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="visibility">Profile Visibility</Label>
                      <Select
                        value={formState.visibility}
                        onValueChange={(value: VisibilityValue) =>
                          setFormState((current) => ({
                            ...current,
                            visibility: value,
                          }))
                        }
                      >
                        <SelectTrigger id="visibility" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VISIBILITY_OPTIONS.map((visibility) => (
                            <SelectItem key={visibility} value={visibility}>
                              {formatEnumLabel(visibility)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <CheckboxGroup
                    label="Skills"
                    options={SKILL_OPTIONS}
                    values={formState.skills}
                    onChange={(values) =>
                      setFormState((current) => ({
                        ...current,
                        skills: values,
                      }))
                    }
                  />

                  <CheckboxGroup
                    label="Roles"
                    options={HACKER_ROLE_OPTIONS}
                    values={formState.roles}
                    onChange={(values) =>
                      setFormState((current) => ({
                        ...current,
                        roles: values,
                      }))
                    }
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="account" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="text-xl">Account</CardTitle>
                      <CardDescription>
                        Sign-in details come from your account provider.
                      </CardDescription>
                    </div>
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox: "h-10 w-10",
                        },
                      }}
                    />
                  </div>
                </CardHeader>
                <CardContent className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">First Name</Label>
                    <Input
                      id="first_name"
                      value={appUser?.first_name ?? ""}
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last_name">Last Name</Label>
                    <Input
                      id="last_name"
                      value={appUser?.last_name ?? ""}
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={appUser?.username ?? ""}
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={appUser?.email ?? ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="telephone">Phone</Label>
                    <Input
                      id="telephone"
                      value={appUser?.telephone ?? ""}
                      disabled
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end border-t border-border pt-5">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
