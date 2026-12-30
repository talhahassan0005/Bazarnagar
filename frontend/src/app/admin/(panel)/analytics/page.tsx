"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { BrandLoader, Button } from "@/components/ui";
import { PageHeader } from "@/components/layout/DashboardShell";
import { DataTable, type Column } from "@/components/domain/DataTable";
import { LoadError } from "@/components/domain/LoadError";
import { useGetAnalyticsQuery } from "@/store/apiSlice";
import { useAppDispatch } from "@/store/hooks";
import { addToast } from "@/store/uiSlice";
import { downloadFile } from "@/lib/api";
import { cn, formatCount, getErrorMessage } from "@/lib/utils";
import type { AnalyticsDayRow } from "@/lib/types";

type AnalyticsDayRowWithId = AnalyticsDayRow & { id: string };

const PAGE_SIZE = 31;

function dayBound(date: string, end: boolean): string | undefined {
  if (!date) return undefined;
  return new Date(`${date}T${end ? "23:59:59.999" : "00:00:00"}`).toISOString();
}

export default function AdminAnalyticsPage() {
  const dispatch = useAppDispatch();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [page, setPage] = useState(1);

  const params = {
    from: dayBound(fromDate, false),
    to: dayBound(toDate, true),
  };
  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  const { data, isLoading, isFetching, isError, error, refetch } = useGetAnalyticsQuery(
    params,
    { refetchOnMountOrArgChange: true, skip: invalidRange }
  );

  function clearFilters() {
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  async function downloadCsv() {
    setDownloading(true);
    try {
      await downloadFile(
        "/admin/analytics/export",
        { from: params.from, to: params.to },
        "bazarnagar-analytics.csv"
      );
    } catch (err) {
      dispatch(addToast(getErrorMessage(err, "Could not download the CSV"), "error"));
    } finally {
      setDownloading(false);
    }
  }

  const hasFilters = Boolean(fromDate || toDate);

  const allRows: AnalyticsDayRowWithId[] = (data?.days ?? []).map((d) => ({ ...d, id: d.date }));
  const pages = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = allRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const columns: Column<AnalyticsDayRowWithId>[] = [
    {
      header: "Date",
      cell: (r) => (
        <span className="font-medium text-slate-800">
          {new Date(r.date + "T00:00:00").toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      header: "New Sellers",
      cell: (r) => formatCount(r.newSellers),
    },
    {
      header: "New Stores",
      cell: (r) => formatCount(r.newStores),
    },
    {
      header: "New Products",
      hideOnMobile: true,
      cell: (r) => formatCount(r.newProducts),
    },
    {
      header: "New Buyers",
      hideOnMobile: true,
      cell: (r) => formatCount(r.newBuyers),
    },
    {
      header: "Active Stores",
      cell: (r) => formatCount(r.activeStores),
    },
    {
      header: "Store Views",
      cell: (r) => formatCount(r.storeViews),
    },
    {
      header: "Product Views",
      cell: (r) => formatCount(r.productViews),
    },
    {
      header: "WhatsApp",
      cell: (r) => formatCount(r.whatsappClicks),
    },
    {
      header: "Add to Cart",
      hideOnMobile: true,
      cell: (r) => formatCount(r.addToCart),
    },
    {
      header: "Buy Now",
      hideOnMobile: true,
      cell: (r) => formatCount(r.buyNow),
    },
    {
      header: "Social",
      hideOnMobile: true,
      cell: (r) => formatCount(r.socialClicks),
    },
    {
      header: "Searches",
      hideOnMobile: true,
      cell: (r) => formatCount(r.searches),
    },
  ];

  return (
    <>
      <PageHeader
        title="Date-wise Analytics"
        description="Daily breakdown of new sellers, stores, products, buyers, views, clicks and searches across the platform."
      />

      {/* Totals row */}
      {data && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            { label: "New Sellers", value: data.totals.newSellers },
            { label: "New Stores", value: data.totals.newStores },
            { label: "New Products", value: data.totals.newProducts },
            { label: "New Buyers", value: data.totals.newBuyers },
            { label: "Active Stores", value: data.totals.activeStores },
            { label: "Store Views", value: data.totals.storeViews },
            { label: "Product Views", value: data.totals.productViews },
            { label: "WhatsApp", value: data.totals.whatsappClicks },
            { label: "Add to Cart", value: data.totals.addToCart },
            { label: "Buy Now", value: data.totals.buyNow },
            { label: "Social", value: data.totals.socialClicks },
            { label: "Searches", value: data.totals.searches },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm"
            >
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
              <p className="mt-1 text-xl font-bold text-slate-800">{formatCount(s.value)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        {hasFilters && (
          <Button size="sm" variant="ghost" leftIcon={<X className="h-4 w-4" />} onClick={clearFilters}>
            Clear
          </Button>
        )}
        {invalidRange && (
          <p className="text-sm text-red-500">"From" must be before "To".</p>
        )}

        <div className="ml-auto">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={downloadCsv}
            disabled={downloading || !data?.days.length}
          >
            {downloading ? "Downloading…" : "Export CSV"}
          </Button>
        </div>
      </div>

      {/* Table */}
      {isError ? (
        <LoadError what="analytics" error={error} onRetry={refetch} />
      ) : isLoading ? (
        <BrandLoader />
      ) : (
        <div className={cn(isFetching && "opacity-60 transition-opacity")}>
          <DataTable
            columns={columns}
            rows={rows}
            empty={
              <p className="py-10 text-center text-sm text-slate-400">
                No activity in this period.
              </p>
            }
          />
        </div>
      )}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>
            Page {currentPage} of {pages} · {allRows.length} days
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage >= pages}
              onClick={() => setPage(currentPage + 1)}
              rightIcon={<ChevronRight className="h-4 w-4" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
