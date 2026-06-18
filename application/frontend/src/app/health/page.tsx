"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface HealthData {
  status: string;
  db: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface ServiceRowProps {
  label: string;
  value: string;
  ok: boolean;
}

function ServiceRow({ label, value, ok }: ServiceRowProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <Badge variant={ok ? "default" : "destructive"}>
        {ok ? "✓" : "✗"} {value}
      </Badge>
    </div>
  );
}

export default function Home() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => res.json())
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  const allOk = health?.status === "ok" && health?.db === "connected";

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold tracking-tight">
              System Health
            </CardTitle>
            {health && (
              <Badge variant={allOk ? "default" : "destructive"}>
                {allOk ? "All systems okkkk" : "Degraded"}
              </Badge>
            )}
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="pt-4 pb-2">
          {error ? (
            <p className="text-sm text-destructive">❌ {error}</p>
          ) : !health ? (
            <p className="text-sm text-muted-foreground animate-pulse">
              Checking services...
            </p>
          ) : (
            <>
              <ServiceRow
                label="API"
                value={health.status}
                ok={health.status === "ok"}
              />
              <Separator />
              <ServiceRow
                label="Database"
                value={health.db}
                ok={health.db === "connected"}
              />
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
