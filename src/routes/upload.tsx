import { createFileRoute } from "@tanstack/react-router";
import { NotBuiltYet } from "@/components/site/NotBuiltYet";

export const Route = createFileRoute("/upload")({
  head: () => ({ meta: [{ title: "Upload Item | ReUse Connect" }, { name: "robots", content: "noindex" }] }),
  component: () => <NotBuiltYet title="Upload Item" />,
});
