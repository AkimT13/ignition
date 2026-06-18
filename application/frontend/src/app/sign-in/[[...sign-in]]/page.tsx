import type { ReactElement } from "react";

import { SignIn } from "@clerk/nextjs";

export default function Page(): ReactElement {
  return (
    <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background px-4 py-10">
      <SignIn
        fallbackRedirectUrl="/dashboard"
        path="/sign-in"
        signUpFallbackRedirectUrl="/onboarding"
        signUpUrl="/sign-up"
        appearance={{
          elements: {
            rootBox: "w-full max-w-md",
            card: "bg-card border border-border shadow-sm",
            headerTitle: "text-foreground",
            headerSubtitle: "text-muted-foreground",
            socialButtonsBlockButton:
              "bg-background border border-border text-foreground hover:bg-muted",
            formFieldLabel: "text-foreground",
            formFieldInput:
              "bg-background border border-input text-foreground",
            formButtonPrimary:
              "bg-primary text-primary-foreground hover:bg-primary/90",
            footerActionLink: "text-primary hover:text-primary/80",
            dividerLine: "bg-border",
            dividerText: "text-muted-foreground",
          },
        }}
      />
    </div>
  );
}
