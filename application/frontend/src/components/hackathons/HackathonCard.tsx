import Link from "next/link";
import { Calendar, MapPin, Trophy } from "@phosphor-icons/react/dist/ssr";
import type { Hackathon } from "@/lib/api";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  HackathonStatusBadge,
  formatHackathonDateRange,
  hackathonTypeLabel,
} from "./HackathonStatusBadge";

interface HackathonCardProps {
  hackathon: Hackathon;
}

export default function HackathonCard({ hackathon }: HackathonCardProps) {
  const hasFooter = Boolean(hackathon.prizes) || hackathon.tracks.length > 0;

  return (
    <Card className="group flex h-full flex-col gap-0 overflow-hidden py-0 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
      <Link
        href={`/hackathons/${hackathon.hackathon_id}`}
        className="flex flex-1 flex-col"
      >
        <CardHeader className="gap-3 px-6 pt-6 pb-0">
          <div className="flex items-center justify-between gap-3">
            <HackathonStatusBadge status={hackathon.status} />
            {hackathon.organization && (
              <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">
                {hackathon.organization.name}
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-lg leading-tight font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {hackathon.name}
          </h3>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-4 px-6 pt-4 pb-6">
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {hackathon.description}
          </p>

          <div className="mt-auto flex flex-col gap-1.5 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar
                className="h-4 w-4 shrink-0 text-primary/80"
                aria-hidden
              />
              <span className="truncate">
                {formatHackathonDateRange(
                  hackathon.start_date,
                  hackathon.end_date,
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin
                className="h-4 w-4 shrink-0 text-primary/80"
                aria-hidden
              />
              <span className="truncate">
                {hackathon.location
                  ? `${hackathonTypeLabel(hackathon.type)} · ${hackathon.location}`
                  : hackathonTypeLabel(hackathon.type)}
              </span>
            </div>
          </div>
        </CardContent>
      </Link>

      {hasFooter && (
        <CardFooter className="flex-col items-start gap-3 border-t bg-muted/40 px-6 pt-4 pb-5">
          {hackathon.prizes && (
            <div className="flex w-full items-center gap-2 text-sm font-medium text-foreground">
              <Trophy
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden
              />
              <span className="line-clamp-1">{hackathon.prizes}</span>
            </div>
          )}

          {hackathon.tracks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {hackathon.tracks.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="font-normal">
                  {tag}
                </Badge>
              ))}
              {hackathon.tracks.length > 3 && (
                <Badge variant="outline" className="font-normal">
                  +{hackathon.tracks.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
