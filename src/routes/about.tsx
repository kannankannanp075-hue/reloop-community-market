import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltYet } from "@/components/site/NotBuiltYet";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About Us | ReUse Connect" }, { name: "robots", content: "noindex" }] }),
  component: () => <NotBuiltYet title="About Us" />,
});
