import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltYet } from "@/components/site/NotBuiltYet";

export const Route = createFileRoute("/messages")({
  head: () => ({ meta: [{ title: "Messages | ReUse Connect" }, { name: "robots", content: "noindex" }] }),
  component: () => <NotBuiltYet title="Messages" />,
});
