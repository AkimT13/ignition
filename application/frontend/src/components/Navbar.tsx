"use client";

import Link from "next/link";
import { useState } from "react";
import { useUser, SignInButton, SignUpButton } from "@clerk/nextjs";
import { List, UserCircle, X } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const { isSignedIn, isLoaded } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);

  function closeMobile() {
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-2 lg:justify-self-start">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <List className="h-5 w-5" aria-hidden />
            )}
          </Button>

          <Link
            href="/"
            onClick={closeMobile}
            className="text-lg font-semibold tracking-tight text-foreground transition-colors hover:text-primary"
          >
            Ignition
          </Link>
        </div>

        <nav className="hidden items-center gap-1 justify-self-center lg:flex">
          <Button asChild variant="ghost" size="sm">
            <Link href="/hackathons">Browse Hackathons</Link>
          </Button>

          {isSignedIn && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          )}
        </nav>

        <div className="flex items-center gap-2 lg:justify-self-end">
          {!isLoaded ? (
            <div className="h-8 w-20" />
          ) : isSignedIn ? (
            <Button asChild variant="ghost" size="icon">
              <Link href="/profile" aria-label="My profile">
                <UserCircle className="h-6 w-6" aria-hidden />
              </Link>
            </Button>
          ) : (
            <>
              <SignInButton mode="redirect">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="redirect">
                <Button size="sm">Sign Up</Button>
              </SignUpButton>
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav"
          className="border-t border-border bg-background lg:hidden"
        >
          <nav className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-6 py-3">
            <Link
              href="/hackathons"
              onClick={closeMobile}
              className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Browse Hackathons
            </Link>

            {isSignedIn && (
              <>
                <Link
                  href="/dashboard"
                  onClick={closeMobile}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  Dashboard
                </Link>
                <Link
                  href="/profile"
                  onClick={closeMobile}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  My Profile
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
