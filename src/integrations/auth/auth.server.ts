// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/login",
      hooks: {
        session: {
          create: {
            before: async ({ user }) => {
              try {
                const { linkAccount } = await import("@/lib/account.server");
                await linkAccount({ id: user.id, email: user.email, name: user.name });
              } catch (error) {
                console.error("Could not prepare the account on sign-in", error);
              }
            },
          },
        },
      },
    });
  }
  return instance;
}
