import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltYet } from "@/components/site/NotBuiltYet";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard | ReUse Connect" }, { name: "robots", content: "noindex" }] }),
  component: () => <NotBuiltYet title="Dashboard" />,
});
