import { Link } from "@tanstack/react-router";
import { Hammer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./ui";

export function NotBuiltYet({ title }: { title: string }) {
  return (
    <div className="container-page py-12">
      <EmptyState icon={Hammer} title={`${title} is not built yet`} text="This page is still to be completed. Nothing here works yet."
        action={<Button asChild><Link to="/browse">Browse items</Link></Button>} />
    </div>
  );
}
