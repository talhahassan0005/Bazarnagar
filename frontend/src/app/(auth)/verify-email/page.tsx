"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { Button, Spinner } from "@/components/ui";
import { AuthCard } from "@/components/auth/AuthCard";
import { useVerifyEmailMutation } from "@/store/apiSlice";
import { getErrorMessage } from "@/lib/utils";

/**
 * Page the verification email links to: `/verify-email?token=…`. It verifies
 * the seller without creating a browser session on the device that opened the
 * email, which may not be the device/profile used for signup.
 */
export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}

function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const [verify] = useVerifyEmailMutation();
  const [error, setError] = useState(token ? "" : "This page needs the link from your verification email.");
  const [verified, setVerified] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // The token is single-use: don't send it twice (React dev double-mount).
    if (!token || started.current) return;
    started.current = true;
    verify({ token })
      .unwrap()
      .then(() => {
        setVerified(true);
      })
      .catch((err) => {
        const timedOut = (err as { status?: unknown })?.status === "TIMEOUT_ERROR";
        setError(
          timedOut
            ? "Verification is taking too long. Please try the link again, or request a fresh verification email."
            : getErrorMessage(err, "Could not verify your email.")
        );
      });
  }, [token, verify]);

  if (verified) {
    return (
      <AuthCard
        title="Email verified"
        subtitle="Your seller account is now active."
        icon={<MailCheck className="h-5 w-5" />}
        footer={{ text: "Already signed in?", linkText: "Go to dashboard", href: "/dashboard" }}
      >
        <p className="text-sm text-slate-600">
          Return to the browser tab where you created your account and log in with your email and password.
        </p>
        <Button href="/login?role=seller" fullWidth className="mt-4">
          Go to log in
        </Button>
      </AuthCard>
    );
  }

  if (error) {
    return (
      <AuthCard
        title="Verification failed"
        subtitle={error}
        icon={<MailCheck className="h-5 w-5" />}
        footer={{ text: "Need help?", linkText: "Contact us", href: "/contact" }}
      >
        <p className="text-sm text-slate-600">
          Log in with your email and password. If your email isn&apos;t verified yet, you can get a new link there.
        </p>
        <Button href="/login?role=seller" fullWidth className="mt-4">
          Go to log in
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Verifying your email…"
      subtitle="This only takes a moment."
      icon={<MailCheck className="h-5 w-5" />}
      footer={{ text: "Wrong page?", linkText: "Back to log in", href: "/login?role=seller" }}
    >
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    </AuthCard>
  );
}
