import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { getHackathons, type Hackathon } from "@/lib/api";
import HackathonCard from "@/components/hackathons/HackathonCard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function getFeaturedHackathons(hackathons: Hackathon[]): Hackathon[] {
  const sorted = [...hackathons].sort(
    (a, b) =>
      new Date(a.start_date).getTime() - new Date(b.start_date).getTime(),
  );
  return sorted.slice(0, 3);
}

export default async function LandingPage() {
  let featured: Hackathon[] = [];
  try {
    featured = getFeaturedHackathons(
      await getHackathons({
        isPublished: "true",
        limit: 3,
        startsAfter: new Date().toISOString(),
        status: "OPEN",
      }),
    );
  } catch {
    // Keep the landing page usable if the API is unavailable during local dev.
  }

  return (
    <div className="bg-background text-foreground">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border bg-background pt-20 pb-28 sm:pt-28 lg:pt-36 lg:pb-36">
        <div className="absolute inset-x-0 -top-40 -z-10 blur-3xl sm:-top-80">
          <div
            className="mx-auto h-[400px] w-[600px] rounded-full bg-primary/10 opacity-70"
            aria-hidden
          />
        </div>

        <div className="mx-auto max-w-3xl px-6 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            Discover and Join{" "}
            <span className="text-primary">Hackathons</span>
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">
            The modern platform for builders. Find hackathons, collaborate with
            talented teams, and build the next big thing.
          </p>

          <div className="mt-10 flex justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/hackathons">
                Browse Hackathons
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="bg-muted/40 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Featured Upcoming Hackathons
            </h2>
            <p className="mt-4 text-muted-foreground">
              Hand-picked hackathons to jumpstart your next project.
            </p>
          </div>

          {featured.length > 0 ? (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((hackathon) => (
                <HackathonCard
                  key={hackathon.hackathon_id}
                  hackathon={hackathon}
                />
              ))}
            </div>
          ) : (
            <p className="mt-12 text-center text-sm text-muted-foreground">
              No upcoming hackathons right now. Check back soon.
            </p>
          )}

          <div className="mt-12 text-center">
            <Button asChild variant="link">
              <Link href="/hackathons">
                View all hackathons
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
