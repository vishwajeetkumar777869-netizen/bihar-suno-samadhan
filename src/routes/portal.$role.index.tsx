import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/portal/$role/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/portal/$role/$section", params: { role: params.role, section: "overview" } });
  },
});
