import { Badge } from "@/components/ui/badge";
import type { Hackathon } from "@/lib/api";

interface HackathonStatusBadgeProps {
  status: Hackathon["status"];
  className?: string;
}

function statusLabel(status: Hackathon["status"]): string {
  switch (status) {
    case "OPEN":
      return "Open";
    case "LIVE":
      return "Live";
    case "CLOSED":
      return "Closed";
    default:
      return status;
  }
}

function statusVariant(
  status: Hackathon["status"],
): "default" | "secondary" | "outline" | "destructive" {
  switch (status) {
    case "OPEN":
      return "default";
    case "LIVE":
      return "default";
    case "CLOSED":
      return "outline";
    default:
      return "secondary";
  }
}

export function HackathonStatusBadge({
  status,
  className,
}: HackathonStatusBadgeProps) {
  const isActive = status === "OPEN" || status === "LIVE";

  return (
    <Badge variant={statusVariant(status)} className={className}>
      {isActive && (
        <span
          className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${
            status === "LIVE" ? "animate-pulse bg-primary-foreground" : "bg-primary-foreground/80"
          }`}
          aria-hidden
        />
      )}
      {statusLabel(status)}
    </Badge>
  );
}

export function hackathonTypeLabel(type: Hackathon["type"]): string {
  switch (type) {
    case "ONLINE":
      return "Online";
    case "IN_PERSON":
      return "In-Person";
    case "HYBRID":
      return "Hybrid";
    default:
      return type;
  }
}

export function formatHackathonDateRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  const startStr = s.toLocaleDateString("en-US", opts);
  const endStr = e.toLocaleDateString("en-US", { ...opts, year: "numeric" });
  return `${startStr} – ${endStr}`;
}
