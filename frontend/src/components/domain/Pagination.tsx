"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui";

export const ADMIN_PAGE_SIZE = 25;

export interface Paged<T> {
  rows: T[];
  page: number;
  pages: number;
  total: number;
  setPage: (page: number) => void;
}

/**
 * Client-side paging for lists the API returns in full. Goes back to page 1
 * whenever `resetKey` changes (e.g. the search text or a filter).
 */
export function usePagination<T>(items: T[], resetKey = "", pageSize = ADMIN_PAGE_SIZE): Paged<T> {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(state.key === resetKey ? state.page : 1, pages);
  return {
    rows: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total: items.length,
    setPage: (p) => setState({ page: p, key: resetKey }),
  };
}

/** Previous / Next bar; renders nothing when everything fits on one page. */
export function Pagination({ paged, noun = "entries" }: { paged: Paged<unknown>; noun?: string }) {
  if (paged.pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
      <span>
        Page {paged.page} of {paged.pages} · {paged.total} {noun}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={paged.page <= 1}
          onClick={() => paged.setPage(paged.page - 1)}
          leftIcon={<ChevronLeft className="h-4 w-4" />}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={paged.page >= paged.pages}
          onClick={() => paged.setPage(paged.page + 1)}
          rightIcon={<ChevronRight className="h-4 w-4" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

/** Pages `items` and renders the current slice via `children`, with the Previous / Next bar below. */
export function Paginated<T>({
  items,
  resetKey,
  noun,
  children,
}: {
  items: T[];
  resetKey?: string;
  noun?: string;
  children: (rows: T[]) => ReactNode;
}) {
  const paged = usePagination(items, resetKey);
  return (
    <>
      {children(paged.rows)}
      <Pagination paged={paged} noun={noun} />
    </>
  );
}
