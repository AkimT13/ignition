"use client";

import { useEffect, useState, useCallback } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import HackathonCard from "@/components/hackathons/HackathonCard";
import { getHackathons, type Hackathon } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

const STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "LIVE", label: "Live" },
  { value: "CLOSED", label: "Closed" },
];

const TYPE_OPTIONS = [
  { value: "ONLINE", label: "Online" },
  { value: "IN_PERSON", label: "In-Person" },
  { value: "HYBRID", label: "Hybrid" },
];

export default function HackathonsPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(
    new Set(),
  );
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  const fetchHackathons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = { isPublished: "true" };
      if (selectedStatuses.size === 1) {
        filters.status = [...selectedStatuses][0];
      }
      if (selectedTypes.size === 1) {
        filters.type = [...selectedTypes][0];
      }

      let results = await getHackathons(filters);

      if (selectedStatuses.size > 1) {
        results = results.filter((h) => selectedStatuses.has(h.status));
      }
      if (selectedTypes.size > 1) {
        results = results.filter((h) => selectedTypes.has(h.type));
      }

      setHackathons(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hackathons");
    } finally {
      setLoading(false);
    }
  }, [selectedStatuses, selectedTypes]);

  useEffect(() => {
    fetchHackathons();
  }, [fetchHackathons]);

  function toggleFilter(
    set: Set<string>,
    value: string,
    setter: (s: Set<string>) => void,
  ) {
    const next = new Set(set);
    if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }
    setter(next);
  }

  function clearFilters() {
    setSelectedStatuses(new Set());
    setSelectedTypes(new Set());
    setSearchQuery("");
  }

  const displayed = searchQuery.trim()
    ? hackathons.filter((h) => {
        const q = searchQuery.toLowerCase();
        return (
          h.name.toLowerCase().includes(q) ||
          h.description.toLowerCase().includes(q) ||
          (h.organization?.name.toLowerCase().includes(q) ?? false) ||
          h.tracks.some((t) => t.toLowerCase().includes(q))
        );
      })
    : hackathons;

  const hasActiveFilters = selectedStatuses.size > 0 || selectedTypes.size > 0;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-7xl px-6 py-8 md:py-12">
        <div className="mb-8 md:mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Discover Hackathons
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Find your next project, connect with builders, and compete for
            prizes.
          </p>
        </div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          <aside className="w-full flex-shrink-0 lg:sticky lg:top-24 lg:w-64">
            <Card>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">
                    Status
                  </h3>
                  <div className="space-y-2.5">
                    {STATUS_OPTIONS.map(({ value, label }) => (
                      <div
                        key={value}
                        className="flex items-center gap-2.5"
                      >
                        <Checkbox
                          id={`status-${value}`}
                          checked={selectedStatuses.has(value)}
                          onCheckedChange={() =>
                            toggleFilter(
                              selectedStatuses,
                              value,
                              setSelectedStatuses,
                            )
                          }
                        />
                        <Label
                          htmlFor={`status-${value}`}
                          className="text-sm font-normal text-muted-foreground"
                        >
                          {label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">
                    Format
                  </h3>
                  <div className="space-y-2.5">
                    {TYPE_OPTIONS.map(({ value, label }) => (
                      <div
                        key={value}
                        className="flex items-center gap-2.5"
                      >
                        <Checkbox
                          id={`type-${value}`}
                          checked={selectedTypes.has(value)}
                          onCheckedChange={() =>
                            toggleFilter(
                              selectedTypes,
                              value,
                              setSelectedTypes,
                            )
                          }
                        />
                        <Label
                          htmlFor={`type-${value}`}
                          className="text-sm font-normal text-muted-foreground"
                        >
                          {label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {hasActiveFilters && (
                  <>
                    <Separator />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearFilters}
                      className="w-full"
                    >
                      Clear all filters
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </aside>

          <div className="w-full flex-1">
            <div className="relative mb-6">
              <MagnifyingGlass
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="text"
                placeholder="Search hackathons, organizations, tracks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 pl-9"
              />
            </div>

            {hasActiveFilters && (
              <div className="mb-6 flex flex-wrap gap-2">
                {[...selectedStatuses].map((s) => (
                  <Badge
                    key={s}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {STATUS_OPTIONS.find((o) => o.value === s)?.label}
                    <button
                      type="button"
                      onClick={() =>
                        toggleFilter(selectedStatuses, s, setSelectedStatuses)
                      }
                      className="rounded-sm p-0.5 hover:bg-foreground/10"
                      aria-label={`Remove ${s} filter`}
                    >
                      <X className="h-3 w-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
                {[...selectedTypes].map((t) => (
                  <Badge
                    key={t}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {TYPE_OPTIONS.find((o) => o.value === t)?.label}
                    <button
                      type="button"
                      onClick={() =>
                        toggleFilter(selectedTypes, t, setSelectedTypes)
                      }
                      className="rounded-sm p-0.5 hover:bg-foreground/10"
                      aria-label={`Remove ${t} filter`}
                    >
                      <X className="h-3 w-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-72 w-full" />
                ))}
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : displayed.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center text-sm text-muted-foreground">
                  No hackathons found. Try adjusting your filters.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {displayed.map((hackathon) => (
                  <HackathonCard
                    key={hackathon.hackathon_id}
                    hackathon={hackathon}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
