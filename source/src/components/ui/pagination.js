import React from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Pagination({ className, ...props }) {
  const { t: tr } = useTranslation();
  return (
    <nav
      role="navigation"
      aria-label={tr("common.pagination.ariaLabel", { defaultValue: "Pagination" })}
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}
Pagination.displayName = "Pagination";

const PaginationContent = React.forwardRef(({ className, ...props }, ref) => {
  return <ul ref={ref} className={cn("flex flex-row items-center gap-1", className)} {...props} />;
});
PaginationContent.displayName = "PaginationContent";

const PaginationItem = React.forwardRef(({ className, ...props }, ref) => {
  return <li ref={ref} className={cn("", className)} {...props} />;
});
PaginationItem.displayName = "PaginationItem";

function PaginationLink({ className, isActive, size = "icon", ...props }) {
  return (
    <a
      aria-current={isActive ? "page" : undefined}
      className={cn(
        buttonVariants({
          variant: isActive ? "outline" : "ghost",
          size,
        }),
        "ppl-pagination-link",
        className,
      )}
      {...props}
    />
  );
}
PaginationLink.displayName = "PaginationLink";

function PaginationPrevious({ className, ...props }) {
  const { t: tr } = useTranslation();
  return (
    <PaginationLink
      aria-label={tr("common.pagination.goToPreviousPage", {
        defaultValue: "Go to previous page",
      })}
      size="default"
      className={cn("gap-1 pl-2.5", className)}
      {...props}
    >
      <ChevronLeft className="h-4 w-4" />
      <span>
        {tr("common.pagination.previous", { defaultValue: "Previous" })}
      </span>
    </PaginationLink>
  );
}
PaginationPrevious.displayName = "PaginationPrevious";

function PaginationNext({ className, ...props }) {
  const { t: tr } = useTranslation();
  return (
    <PaginationLink
      aria-label={tr("common.pagination.goToNextPage", {
        defaultValue: "Go to next page",
      })}
      size="default"
      className={cn("gap-1 pr-2.5", className)}
      {...props}
    >
      <span>{tr("common.pagination.next", { defaultValue: "Next" })}</span>
      <ChevronRight className="h-4 w-4" />
    </PaginationLink>
  );
}
PaginationNext.displayName = "PaginationNext";

function PaginationEllipsis({ className, ...props }) {
  const { t: tr } = useTranslation();
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-9 w-9 items-center justify-center text-muted-foreground",
        className
      )}
      {...props}
    >
      <MoreHorizontal className="h-4 w-4" />
      <span className="sr-only">
        {tr("common.pagination.morePages", { defaultValue: "More pages" })}
      </span>
    </span>
  );
}
PaginationEllipsis.displayName = "PaginationEllipsis";

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
