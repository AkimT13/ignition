"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, X } from "@phosphor-icons/react/dist/ssr";
import { createHackathon } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CreateHackathonPage() {
  const params = useParams();
  const router = useRouter();
  const { getToken } = useAuth();
  const orgId = params.orgId as string;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracks, setTracks] = useState<string[]>([]);
  const [trackInput, setTrackInput] = useState("");
  const [type, setType] = useState("ONLINE");
  const [participationType, setParticipationType] = useState("SOLO");

  function addTrack() {
    const tag = trackInput.trim();
    if (tag && !tracks.includes(tag)) {
      setTracks([...tracks, tag]);
    }
    setTrackInput("");
  }

  function removeTrack(tag: string) {
    setTracks(tracks.filter((t) => t !== tag));
  }

  function handleTrackKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      addTrack();
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    const name = (form.get("name") as string).trim();
    const description = (form.get("description") as string).trim();
    const theme = (form.get("theme") as string).trim();
    const startDate = form.get("start_date") as string;
    const endDate = form.get("end_date") as string;
    const location = (form.get("location") as string).trim();
    const prizes = (form.get("prizes") as string).trim();
    const rules = (form.get("rules") as string).trim();
    const capacityStr = (form.get("capacity") as string).trim();

    if (!name || !description || !startDate || !endDate) {
      setError("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await createHackathon(token, {
        organizationId: orgId,
        name,
        description,
        theme: theme || undefined,
        tracks,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        type,
        location: location || undefined,
        prizes: prizes || undefined,
        rules: rules || undefined,
        capacity: capacityStr ? parseInt(capacityStr, 10) : undefined,
        participation_type: participationType,
      });
      router.push(`/organizations/${orgId}/settings`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create hackathon");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="mb-6">
          <Link
            href={`/organizations/${orgId}/settings`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to Organization
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Create New Hackathon
          </h1>
          <p className="mt-2 text-muted-foreground">
            Set up the details for your upcoming event.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <form onSubmit={handleSubmit}>
            <div className="space-y-8 p-6 sm:p-8">
              <section className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Basic Details
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    The core information about your hackathon.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">
                    Hackathon Title{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    placeholder="e.g., Global AI Innovators 2024"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">
                    Description <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="description"
                    name="description"
                    rows={5}
                    required
                    placeholder="Describe the theme, goals, who should attend..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="theme">Theme</Label>
                  <Input
                    id="theme"
                    name="theme"
                    type="text"
                    placeholder="e.g., AI for Good"
                  />
                </div>
              </section>

              <Separator />

              <section className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Schedule &amp; Location
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    When and where is this happening?
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">
                      Start Date &amp; Time{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="start_date"
                      name="start_date"
                      type="datetime-local"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end_date">
                      End Date &amp; Time{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="end_date"
                      name="end_date"
                      type="datetime-local"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="type">
                      Format <span className="text-destructive">*</span>
                    </Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger id="type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ONLINE">Online</SelectItem>
                        <SelectItem value="IN_PERSON">In-Person</SelectItem>
                        <SelectItem value="HYBRID">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location Details</Label>
                    <Input
                      id="location"
                      name="location"
                      type="text"
                      placeholder="e.g., San Francisco, CA or Zoom link"
                    />
                  </div>
                </div>
              </section>

              <Separator />

              <section className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Additional Details
                  </h2>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="participation_type">
                      Participation Type
                    </Label>
                    <Select
                      value={participationType}
                      onValueChange={setParticipationType}
                    >
                      <SelectTrigger id="participation_type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SOLO">Solo</SelectItem>
                        <SelectItem value="TEAM">Team</SelectItem>
                        <SelectItem value="BOTH">Solo or Team</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="capacity">Capacity</Label>
                    <Input
                      id="capacity"
                      name="capacity"
                      type="number"
                      min="1"
                      placeholder="Max participants"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prizes">Prizes</Label>
                  <Textarea
                    id="prizes"
                    name="prizes"
                    rows={3}
                    placeholder="Describe the prizes for winners..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rules">Rules</Label>
                  <Textarea
                    id="rules"
                    name="rules"
                    rows={3}
                    placeholder="Rules and guidelines for participants..."
                  />
                </div>
              </section>

              <Separator />

              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Tracks</h2>
                  <p className="text-sm text-muted-foreground">
                    Add tracks or tags to help participants find your event.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    onKeyDown={handleTrackKeyDown}
                    placeholder="Type a track and press Enter"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addTrack}
                  >
                    Add
                  </Button>
                </div>

                {tracks.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tracks.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTrack(tag)}
                          className="rounded-sm p-0.5 hover:bg-foreground/10"
                          aria-label={`Remove ${tag}`}
                        >
                          <X className="h-3 w-3" aria-hidden />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <CardContent className="flex items-center justify-end gap-3 border-t border-border bg-muted/30 py-5">
              <Button asChild variant="outline" type="button">
                <Link href={`/organizations/${orgId}/settings`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Hackathon"}
              </Button>
            </CardContent>
          </form>
        </Card>
      </main>
    </div>
  );
}
