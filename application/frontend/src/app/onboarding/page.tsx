"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  bootstrapUser,
  type HackerRole,
  type RecruiterPreferenceInput,
  type Region,
  type Skill,
  type TechStack,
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
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";

type CheckboxOption<T extends string> = {
  label: string;
  value: T;
};

const SKILL_OPTIONS: CheckboxOption<Skill>[] = [
  { label: "JavaScript", value: "JAVASCRIPT" },
  { label: "TypeScript", value: "TYPESCRIPT" },
  { label: "Python", value: "PYTHON" },
  { label: "Java", value: "JAVA" },
  { label: "React", value: "REACT" },
  { label: "Node.js", value: "NODEJS" },
  { label: "AWS", value: "AWS" },
  { label: "Docker", value: "DOCKER" },
  { label: "SQL", value: "SQL" },
  { label: "Postgres", value: "POSTGRES" },
];

const TECH_STACK_OPTIONS: CheckboxOption<TechStack>[] = [
  { label: "MERN", value: "MERN" },
  { label: "MEAN", value: "MEAN" },
  { label: "Django", value: "DJANGO" },
  { label: "Spring Boot", value: "SPRING_BOOT" },
  { label: "Flask", value: "FLASK" },
  { label: "Next.js", value: "NEXTJS" },
  { label: "React Native", value: "REACT_NATIVE" },
  { label: "AWS Stack", value: "AWS_STACK" },
];

const ROLE_OPTIONS: CheckboxOption<HackerRole>[] = [
  { label: "Frontend", value: "FRONTEND" },
  { label: "Backend", value: "BACKEND" },
  { label: "Fullstack", value: "FULLSTACK" },
  { label: "Mobile", value: "MOBILE" },
  { label: "Data Scientist", value: "DATA_SCIENTIST" },
  { label: "ML Engineer", value: "ML_ENGINEER" },
  { label: "DevOps", value: "DEVOPS" },
];

const REGION_OPTIONS: CheckboxOption<Region>[] = [
  { label: "San Francisco", value: "SAN_FRANCISCO" },
  { label: "San Jose", value: "SAN_JOSE" },
  { label: "Oakland", value: "OAKLAND" },
  { label: "Berkeley", value: "BERKELEY" },
  { label: "Fremont", value: "FREMONT" },
  { label: "Palo Alto", value: "PALO_ALTO" },
  { label: "Mountain View", value: "MOUNTAIN_VIEW" },
  { label: "Sunnyvale", value: "SUNNYVALE" },
  { label: "Santa Clara", value: "SANTA_CLARA" },
  { label: "Redwood City", value: "REDWOOD_CITY" },
  { label: "San Mateo", value: "SAN_MATEO" },
];

function toggleOption<T extends string>(
  values: T[],
  value: T,
  checked: boolean,
): T[] {
  if (checked) {
    return values.includes(value) ? values : [...values, value];
  }

  return values.filter((item) => item !== value);
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}

function PreferenceCheckboxGroup<T extends string>({
  idPrefix,
  label,
  options,
  values,
  onChange,
}: {
  idPrefix: string;
  label: string;
  options: CheckboxOption<T>[];
  values: T[];
  onChange: (values: T[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const id = `${idPrefix}-${option.value.toLowerCase()}`;
          return (
            <div
              key={option.value}
              className="flex min-h-10 items-center gap-3 rounded-md border border-border px-3 py-2"
            >
              <Checkbox
                id={id}
                checked={values.includes(option.value)}
                onCheckedChange={(checked) =>
                  onChange(toggleOption(values, option.value, checked === true))
                }
              />
              <Label htmlFor={id} className="text-sm font-normal">
                {option.label}
              </Label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const { getToken } = useAuth();
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const { appUser, loading } = useAppUser();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecruiter, setIsRecruiter] = useState(false);
  const [targetSkills, setTargetSkills] = useState<Skill[]>([]);
  const [targetTechStack, setTargetTechStack] = useState<TechStack[]>([]);
  const [targetRoles, setTargetRoles] = useState<HackerRole[]>([]);
  const [targetLocations, setTargetLocations] = useState<Region[]>([]);
  const [remoteOk, setRemoteOk] = useState(false);
  const [gradYearMin, setGradYearMin] = useState("");
  const [gradYearMax, setGradYearMax] = useState("");
  const [prioritizeWinners, setPrioritizeWinners] = useState(false);

  useEffect(() => {
    if (!loading && appUser) {
      router.replace("/dashboard");
    }
  }, [appUser, loading, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const token = await getToken();
    if (!token || !clerkUser) return;

    const email = (form.get("email") as string).trim();
    const username = (form.get("username") as string).trim();
    const first_name = (form.get("first_name") as string).trim();
    const last_name = (form.get("last_name") as string).trim();
    const telephone = (form.get("telephone") as string).trim();

    if (!email || !username || !first_name || !last_name || !telephone) {
      setError("Please fill in all required fields.");
      return;
    }

    const parsedGradYearMin = parseOptionalNumber(gradYearMin);
    const parsedGradYearMax = parseOptionalNumber(gradYearMax);

    if (
      isRecruiter &&
      ((parsedGradYearMin !== null && !Number.isInteger(parsedGradYearMin)) ||
        (parsedGradYearMax !== null && !Number.isInteger(parsedGradYearMax)))
    ) {
      setError("Graduation year preferences must be whole numbers.");
      return;
    }

    if (
      isRecruiter &&
      parsedGradYearMin !== null &&
      parsedGradYearMax !== null &&
      parsedGradYearMin > parsedGradYearMax
    ) {
      setError("Minimum graduation year cannot be after maximum graduation year.");
      return;
    }

    const recruiterPreferences: RecruiterPreferenceInput | undefined =
      isRecruiter
        ? {
            target_skills: targetSkills,
            target_tech_stack: targetTechStack,
            target_roles: targetRoles,
            target_locations: targetLocations,
            remote_ok: remoteOk,
            grad_year_min: parsedGradYearMin,
            grad_year_max: parsedGradYearMax,
            prioritize_winners: prioritizeWinners,
            min_average_score: null,
          }
        : undefined;

    setSubmitting(true);
    setError(null);

    try {
      await bootstrapUser(token, {
        email,
        username,
        first_name,
        last_name,
        telephone,
        is_recruiter: isRecruiter,
        recruiter_preferences: recruiterPreferences,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete profile");
    } finally {
      setSubmitting(false);
    }
  }

  if (!isLoaded || loading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!isSignedIn || !clerkUser) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Please sign in to continue.
      </div>
    );
  }

  const email =
    clerkUser.primaryEmailAddress?.emailAddress ||
    clerkUser.emailAddresses[0]?.emailAddress ||
    "";

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="flex items-center justify-center px-6 py-10">
        <Card className="w-full max-w-4xl">
          <CardHeader>
            <CardTitle className="text-2xl">Complete Your Profile</CardTitle>
            <CardDescription>
              We need a few details before creating your account.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  defaultValue={email}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">
                  Username <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  required
                  defaultValue={clerkUser.username ?? ""}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="first_name">
                    First Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="first_name"
                    name="first_name"
                    type="text"
                    required
                    defaultValue={clerkUser.firstName ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">
                    Last Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="last_name"
                    name="last_name"
                    type="text"
                    required
                    defaultValue={clerkUser.lastName ?? ""}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="telephone">
                  Phone Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="telephone"
                  name="telephone"
                  type="tel"
                  required
                />
              </div>

              <div className="rounded-md border border-border p-4">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="is_recruiter"
                    checked={isRecruiter}
                    onCheckedChange={(checked) =>
                      setIsRecruiter(checked === true)
                    }
                  />
                  <div className="space-y-1">
                    <Label htmlFor="is_recruiter" className="text-base">
                      I am a recruiter
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Add hiring preferences for candidate matching.
                    </p>
                  </div>
                </div>

                {isRecruiter && (
                  <div className="mt-5 space-y-6 border-t border-border pt-5">
                    <PreferenceCheckboxGroup
                      idPrefix="target-skills"
                      label="Target Skills"
                      options={SKILL_OPTIONS}
                      values={targetSkills}
                      onChange={setTargetSkills}
                    />

                    <PreferenceCheckboxGroup
                      idPrefix="target-tech-stack"
                      label="Target Tech Stack"
                      options={TECH_STACK_OPTIONS}
                      values={targetTechStack}
                      onChange={setTargetTechStack}
                    />

                    <PreferenceCheckboxGroup
                      idPrefix="target-roles"
                      label="Target Roles"
                      options={ROLE_OPTIONS}
                      values={targetRoles}
                      onChange={setTargetRoles}
                    />

                    <PreferenceCheckboxGroup
                      idPrefix="target-locations"
                      label="Target Locations"
                      options={REGION_OPTIONS}
                      values={targetLocations}
                      onChange={setTargetLocations}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 py-2">
                        <Checkbox
                          id="remote_ok"
                          checked={remoteOk}
                          onCheckedChange={(checked) =>
                            setRemoteOk(checked === true)
                          }
                        />
                        <Label htmlFor="remote_ok" className="font-normal">
                          Remote OK
                        </Label>
                      </div>

                      <div className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 py-2">
                        <Checkbox
                          id="prioritize_winners"
                          checked={prioritizeWinners}
                          onCheckedChange={(checked) =>
                            setPrioritizeWinners(checked === true)
                          }
                        />
                        <Label
                          htmlFor="prioritize_winners"
                          className="font-normal"
                        >
                          Prioritize Winners
                        </Label>
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="grad_year_min">
                          Graduation Year Min
                        </Label>
                        <Input
                          id="grad_year_min"
                          name="grad_year_min"
                          type="number"
                          inputMode="numeric"
                          min="1900"
                          step="1"
                          value={gradYearMin}
                          onChange={(e) => setGradYearMin(e.target.value)}
                          placeholder="2026"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="grad_year_max">
                          Graduation Year Max
                        </Label>
                        <Input
                          id="grad_year_max"
                          name="grad_year_max"
                          type="number"
                          inputMode="numeric"
                          min="1900"
                          step="1"
                          value={gradYearMax}
                          onChange={(e) => setGradYearMax(e.target.value)}
                          placeholder="2028"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-border pt-5">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
