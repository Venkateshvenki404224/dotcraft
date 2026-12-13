import { Link } from "react-router";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageHeader } from "@/components/page-header";

export function NotFoundPage({ title = "Page not found", description = "This address does not match anything in DotCraft." }: { title?: string; description?: string }) {
  return (
    <>
      <PageHeader>
        <span className="font-medium">{title}</span>
      </PageHeader>
      <Empty className="flex-1">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link to="/library">Open the library</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </>
  );
}
