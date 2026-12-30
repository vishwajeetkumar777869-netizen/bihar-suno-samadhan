import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

// Everything under /portal needs a signed-in user. This only shapes the screen:
// the database and server functions decide what each person can read or change.
export const Route = createFileRoute("/portal")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Dashboard — Siwan Grievance Management System" }, { name: "robots", content: "noindex" }] }),
  component: () => <Outlet />,
});
