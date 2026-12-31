import { useLanguage } from "@/lib/language";
import { ManageAccountButton, SignInButton, SignOutButton, SignUpButton } from "@lovable.dev/lovable-auth-js";
import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";

type Props = { children?: ReactNode; variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; className?: string };

export function SignIn({ children = "Sign in", variant = "default", size, className }: Props) {
  const { language, t } = useLanguage();
  const router = useRouter();
  return (
    <SignInButton
      client={lovable.auth}
      callbackURL="/portal"
      errorCallbackURL="/login"
      locale={language}
      onSignedIn={() => void router.invalidate()}
      render={(props, { pending, error }) => (
        <>
          <Button {...props} variant={variant} {...(size ? { size } : {})} className={className}>
            {pending ? t("Opening…") : typeof children === "string" ? t(children) : children}
          </Button>
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error.message}
            </p>
          )}
        </>
      )}
    />
  );
}

export function SignUp({ children = "Create account", variant = "outline", size, className }: Props) {
  const { language, t } = useLanguage();
  const router = useRouter();
  return (
    <SignUpButton
      client={lovable.auth}
      callbackURL="/portal"
      errorCallbackURL="/login"
      locale={language}
      onSignedIn={() => void router.invalidate()}
      render={(props, { pending, error }) => (
        <>
          <Button {...props} variant={variant} {...(size ? { size } : {})} className={className}>
            {pending ? t("Opening…") : typeof children === "string" ? t(children) : children}
          </Button>
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error.message}
            </p>
          )}
        </>
      )}
    />
  );
}

export function SignOut({ children = "Sign out", variant = "ghost", size, className }: Props) {
  const { language, t } = useLanguage();
  const router = useRouter();
  return (
    <SignOutButton client={lovable.auth} callbackURL="/" onSignedOut={() => void router.invalidate()}>
      <Button variant={variant} {...(size ? { size } : {})} className={className}>
        {typeof children === "string" ? t(children) : children}
      </Button>
    </SignOutButton>
  );
}

export function ManageAccount({ children = "Manage account", variant = "outline", size, className }: Props) {
  const { language, t } = useLanguage();
  return (
    <ManageAccountButton client={lovable.auth} locale={language}>
      <Button variant={variant} {...(size ? { size } : {})} className={className}>
        {typeof children === "string" ? t(children) : children}
      </Button>
    </ManageAccountButton>
  );
}
