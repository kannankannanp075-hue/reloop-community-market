import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltYet } from "@/components/site/NotBuiltYet";

export const Route = createFileRoute("/ngos")({
  head: () => ({ meta: [{ title: "NGOs | ReUse Connect" }, { name: "robots", content: "noindex" }] }),
  component: () => <NotBuiltYet title="NGOs" />,
});
