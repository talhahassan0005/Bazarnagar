"use client";

import { useState } from "react";
import { ExternalLink, Search, Tag, Trash2 } from "lucide-react";
import { BrandLoader, Button, ConfirmDialog, Input, Modal } from "@/components/ui";
import { PageHeader } from "@/components/layout/DashboardShell";
import { Paginated } from "@/components/domain/Pagination";
import { DataTable, type Column } from "@/components/domain/DataTable";
import { CategoryChips } from "@/components/domain/CategoryChips";
import { CopyId } from "@/components/domain/CopyId";
import {
  ModerationBadge,
  ProductStatusBadge,
} from "@/components/domain/StatusBadges";
import { useGetAllProductsQuery, useAdminDeleteProductMutation, useAdminUpdateProductTagsMutation } from "@/store/apiSlice";
import { useAppDispatch } from "@/store/hooks";
import { addToast } from "@/store/uiSlice";
import { MODERATION_META } from "@/lib/constants";
import { formatCount, formatPrice, getErrorMessage } from "@/lib/utils";
import type { ModerationStatus, ProductWithStore } from "@/lib/types";

const MOD_FILTERS = Object.keys(MODERATION_META) as ModerationStatus[];

export default function AdminProductsPage() {
  const dispatch = useAppDispatch();
  const { data, isLoading } = useGetAllProductsQuery();
  const [deleteProduct, { isLoading: isDeleting }] = useAdminDeleteProductMutation();
  const [updateTags, { isLoading: isSavingTags }] = useAdminUpdateProductTagsMutation();
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("");
  const [toDelete, setToDelete] = useState<ProductWithStore | null>(null);
  const [tagTarget, setTagTarget] = useState<ProductWithStore | null>(null);
  const [tagInput, setTagInput] = useState("");

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteProduct(toDelete.id).unwrap();
      dispatch(addToast("Product deleted", "success"));
      setToDelete(null);
    } catch (err) {
      dispatch(addToast(getErrorMessage(err, "Failed to delete"), "error"));
    }
  }

  function openTagEditor(p: ProductWithStore) {
    setTagTarget(p);
    setTagInput(p.tags?.join(", ") ?? "");
  }

  async function saveTags() {
    if (!tagTarget) return;
    try {
      const tags = tagInput.split(",").map((t) => t.trim()).filter(Boolean);
      await updateTags({ id: tagTarget.id, tags }).unwrap();
      dispatch(addToast("Tags updated", "success"));
      setTagTarget(null);
    } catch (err) {
      dispatch(addToast(getErrorMessage(err, "Failed to update tags"), "error"));
    }
  }

  if (isLoading) return <BrandLoader />;

  const needle = q.trim().toLowerCase();
  const rows = (data ?? []).filter((p) => {
    if (mod && p.moderationStatus !== mod) return false;
    if (needle && ![p.name, p.store.name, p.id].some((v) => v.toLowerCase().includes(needle))) return false;
    return true;
  });

  const columns: Column<ProductWithStore>[] = [
    {
      header: "Product",
      cell: (p) => (
        <div className="flex items-center gap-3">
          <img src={p.images[0]} alt={p.name} className="h-10 w-10 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-800">{p.name}</p>
            <p className="text-xs text-slate-400">{p.store.name}</p>
            <CopyId id={p.id} />
          </div>
        </div>
      ),
    },
    { header: "Price", hideOnMobile: true, cell: (p) => formatPrice(p.price) },
    { header: "Views", hideOnMobile: true, cell: (p) => formatCount(p.views) },
    { header: "WhatsApp inquiries", hideOnMobile: true, cell: (p) => formatCount(p.whatsappClicks) },
    { header: "Add to cart", hideOnMobile: true, cell: (p) => formatCount(p.addToCartClicks ?? 0) },
    { header: "Buy now", hideOnMobile: true, cell: (p) => formatCount(p.buyNowClicks ?? 0) },
    { header: "Searches", hideOnMobile: true, cell: (p) => formatCount(p.searchCount ?? 0) },
    { header: "Status", hideOnMobile: true, cell: (p) => <ProductStatusBadge status={p.status} /> },
    { header: "Moderation", cell: (p) => <ModerationBadge status={p.moderationStatus} /> },
    {
      header: "Action",
      className: "text-right",
      cell: (p) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => openTagEditor(p)} className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-500" aria-label="Edit tags">
            <Tag className="h-4 w-4" />
          </button>
          <Button
            href={`/store/${p.store.slug}/product/${p.id}`}
            target="_blank"
            variant="ghost"
            size="sm"
            leftIcon={<ExternalLink className="h-4 w-4" />}
          >
            View
          </Button>
          <button onClick={() => setToDelete(p)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label="Remove">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Products" description="All products across the platform." />

      <div className="mb-4 space-y-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by product, store or ID…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <CategoryChips
          categories={MOD_FILTERS.map((s) => MODERATION_META[s].label)}
          value={mod ? MODERATION_META[mod as ModerationStatus].label : ""}
          onChange={(label) => {
            const found = MOD_FILTERS.find((s) => MODERATION_META[s].label === label);
            setMod(found ?? "");
          }}
        />
      </div>

      <Paginated items={rows} resetKey={`${q}|${mod}`}>
        {(pageRows) => (
          <DataTable
          columns={columns}
          rows={pageRows}
          empty={<p className="py-10 text-center text-sm text-slate-400">No products match.</p>}
        />
        )}
      </Paginated>

      <Modal
        open={!!tagTarget}
        onClose={() => setTagTarget(null)}
        title={`Edit Tags — ${tagTarget?.name ?? ""}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTagTarget(null)}>Cancel</Button>
            <Button onClick={saveTags} loading={isSavingTags}>Save</Button>
          </>
        }
      >
        <Input
          label="Tags"
          value={tagInput}
          placeholder="kurti, embroidered, lawn"
          hint="Comma-separated search keywords."
          onChange={(e) => setTagInput(e.target.value)}
        />
        {tagTarget?.tags && tagTarget.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tagTarget.tags.map((t) => (
              <span key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">{t}</span>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete product?"
        message={`"${toDelete?.name}" will be permanently deleted along with its images. This cannot be undone.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
