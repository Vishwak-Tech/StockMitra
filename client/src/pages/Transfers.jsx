import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock3,
  XCircle,
  RefreshCw,
  Search,
  Package,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import {
  getTransfers,
  getInventory,
  createTransferRecommendation,
  approveTransfer,
  rejectTransfer,
} from "../services/api";

const BRANCHES = [
  { id: 1, name: "Hyderabad" },
  { id: 2, name: "Vijayawada" },
  { id: 3, name: "Chennai" },
  { id: 4, name: "Bengaluru" },
  { id: 5, name: "Mumbai" },
];

const FILTERS = [
  { value: "all", label: "All transfers" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function getRecommendationError(error) {
  const messages = {
    NO_SURPLUS:
      "No branch has enough excess stock to transfer safely. Try another product or let StockMitra auto-select the source.",
    NO_UNMET_DEMAND:
      "No eligible branch currently needs additional stock. Try another product or let StockMitra auto-select the destination.",
    NO_VALID_TRANSFER:
      "No valid source-to-destination transfer pair is available for this product. Review branch selections or try automatic selection.",
    PENDING_TRANSFER_CONFLICT:
      "A pending recommendation already exists for this product. Review the existing recommendation in Transfer History.",
    INVENTORY_NOT_FOUND:
      "Inventory information for this product could not be found. Refresh the page and try again.",
    INVALID_REQUEST:
      "The recommendation request is invalid. Check your product and branch selections.",
  };

  return (
    messages[error?.code] ||
    error?.message ||
    "Unable to create a transfer recommendation. Please try again."
  );
}

function StatusBadge({ status }) {
  const styles = {
    PENDING: "bg-amber-50 text-amber-700",
    APPROVED: "bg-emerald-50 text-emerald-700",
    REJECTED: "bg-rose-50 text-rose-700",
  };

  const icons = {
    PENDING: Clock3,
    APPROVED: CheckCircle2,
    REJECTED: XCircle,
  };

  const Icon = icons[status] || Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

function SummaryCard({ label, value, icon: Icon, color }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums text-ink">{value}</p>
    </article>
  );
}

function TransferCard({ transfer, busy, onApprove, onReject }) {
  const explanation = transfer.explanation || {};
  const source = explanation.source || {};
  const destination = explanation.destination || {};

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              TRANSFER #{transfer.id}
            </span>
            <StatusBadge status={transfer.status} />
          </div>

          <h3 className="mt-3 font-semibold text-ink">
            {transfer.product_name}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{transfer.sku}</p>
        </div>

        <p className="text-xs text-slate-400">
          Created {formatDate(transfer.created_at)}
        </p>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
        <div>
          <p className="text-xs text-slate-500">Source branch</p>
          <p className="mt-1 font-semibold text-ink">
            {transfer.source_branch}
          </p>
          <p className="text-xs text-slate-500">{transfer.source_city}</p>
        </div>

        <ArrowRight className="hidden text-slate-400 sm:block" size={20} />

        <div>
          <p className="text-xs text-slate-500">Destination branch</p>
          <p className="mt-1 font-semibold text-ink">
            {transfer.destination_branch}
          </p>
          <p className="text-xs text-slate-500">{transfer.destination_city}</p>
        </div>

        <div className="sm:text-right">
          <p className="text-xs text-slate-500">Transfer quantity</p>
          <p className="mt-1 text-2xl font-bold text-brand tabular-nums">
            {transfer.quantity}
          </p>
          <p className="text-xs text-slate-500">units</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-100 p-4">
        <div className="flex items-center gap-2">
          <Package size={17} className="text-brand" />
          <h4 className="text-sm font-semibold text-ink">
            Recommendation reasoning
          </h4>
        </div>

        <p className="mt-3 text-sm font-medium text-slate-700">
          {explanation.reason || "Inventory-based transfer recommendation"}
        </p>

        {explanation.formula && (
          <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2">
            <p className="text-xs text-emerald-800">
              Transfer quantity = MIN(source transferable, destination unmet
              demand)
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-emerald-800">
              {explanation.formula}
            </p>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-600">
              Source inventory snapshot
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-500">
              <p>On hand: {source.on_hand ?? "—"}</p>
              <p>Reserved: {source.reserved ?? "—"}</p>
              <p>Available: {source.available_stock ?? "—"}</p>
              <p>Transferable: {source.transferable ?? "—"}</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-600">
              Destination inventory snapshot
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-500">
              <p>On hand: {destination.on_hand ?? "—"}</p>
              <p>Reserved: {destination.reserved ?? "—"}</p>
              <p>Available: {destination.available_stock ?? "—"}</p>
              <p>Unmet demand: {destination.unmet_demand ?? "—"}</p>
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Policy: {explanation.policy || "—"} · Cover days:{" "}
          {explanation.policy_cover_days ?? "—"}
        </p>
      </div>

      {transfer.status === "PENDING" && (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() => onReject(transfer.id)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
          >
            <XCircle size={16} />
            Reject
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onApprove(transfer.id)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
          >
            {busy ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <CheckCircle2 size={16} />
            )}
            Approve transfer
          </button>
        </div>
      )}

      {transfer.status !== "PENDING" && (
        <p className="mt-4 text-xs text-slate-400">
          Resolved {formatDate(transfer.resolved_at)}
        </p>
      )}
    </article>
  );
}
function Transfers() {
  const [transfers, setTransfers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [counts, setCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [productOptions, setProductOptions] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [sourceBranch, setSourceBranch] = useState("");
  const [destinationBranch, setDestinationBranch] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const loadTransfers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [list, pending, approved, rejected] = await Promise.all([
        getTransfers({ status, page, limit: 10 }),
        getTransfers({ status: "pending", page: 1, limit: 1 }),
        getTransfers({ status: "approved", page: 1, limit: 1 }),
        getTransfers({ status: "rejected", page: 1, limit: 1 }),
      ]);

      setTransfers(list.items);
      setPagination(list.pagination);

      setCounts({
        pending: pending.pagination.total,
        approved: approved.pagination.total,
        rejected: rejected.pagination.total,
      });
    } catch (err) {
      setError(err.message || "Unable to load transfers");
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  useEffect(() => {
    const search = productSearch.trim();

    if (search.length < 2) {
      setProductOptions([]);
      return;
    }

    let cancelled = false;

    const timeoutId = setTimeout(async () => {
      try {
        const result = await getInventory({
          search,
          page: 1,
          limit: 50,
          status: "all",
        });

        if (cancelled) return;

        const uniqueProducts = [
          ...new Map(
            result.items.map((item) => [
              item.product_id,
              {
                id: item.product_id,
                sku: item.sku,
                name: item.product_name,
              },
            ]),
          ).values(),
        ];

        setProductOptions(uniqueProducts);
      } catch {
        if (!cancelled) setProductOptions([]);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [productSearch]);

  function handleFilterChange(value) {
    setStatus(value);
    setPage(1);
    setNotice("");
  }

  async function handleCreateRecommendation(event) {
    event.preventDefault();
    setFormError("");
    setNotice("");

    if (!selectedProduct) {
      setFormError("Select a product before creating a recommendation.");
      return;
    }

    if (
      sourceBranch &&
      destinationBranch &&
      sourceBranch === destinationBranch
    ) {
      setFormError("Source and destination branches must be different.");
      return;
    }

    setCreating(true);

    try {
      const result = await createTransferRecommendation({
        productId: Number(selectedProduct),
        sourceBranchId: sourceBranch || undefined,
        destinationBranchId: destinationBranch || undefined,
      });

      setNotice(
        result.existing
          ? "An existing pending recommendation was found."
          : "Transfer recommendation created successfully.",
      );

      setSelectedProduct("");
      setProductSearch("");
      setProductOptions([]);
      setSourceBranch("");
      setDestinationBranch("");
      setStatus("all");
      setPage(1);

      await loadTransfers();
    } catch (err) {
      setFormError(getRecommendationError(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleApprove(id) {
    const confirmed = window.confirm(
      "Approve this transfer? Inventory will be updated at both branches.",
    );

    if (!confirmed) return;

    setBusyId(id);
    setError("");
    setNotice("");

    try {
      await approveTransfer(id);
      setNotice(
        `Transfer #${id} approved successfully. Inventory has been updated.`,
      );
      await loadTransfers();
    } catch (err) {
      if (err.code === "TRANSFER_STALE") {
        setError(
          `Transfer #${id} is stale. Inventory changed after this recommendation. Reject it and create a new recommendation.`,
        );
      } else {
        setError(err.message || "Unable to approve transfer.");
      }
      await loadTransfers();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id) {
    const confirmed = window.confirm(
      "Reject this recommendation? Inventory will remain unchanged.",
    );

    if (!confirmed) return;

    setBusyId(id);
    setError("");
    setNotice("");

    try {
      await rejectTransfer(id);
      setNotice(`Transfer #${id} rejected. Inventory was not changed.`);
      await loadTransfers();
    } catch (err) {
      setError(err.message || "Unable to reject transfer.");
      await loadTransfers();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand">Stock movement</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Transfers
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Review recommendations and manage stock movement between branches.
          </p>
        </div>

        <button
          type="button"
          onClick={loadTransfers}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Pending transfers"
          value={counts.pending}
          icon={Clock3}
          color="bg-amber-50 text-amber-700"
        />
        <SummaryCard
          label="Approved transfers"
          value={counts.approved}
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-700"
        />
        <SummaryCard
          label="Rejected transfers"
          value={counts.rejected}
          icon={XCircle}
          color="bg-rose-50 text-rose-700"
        />
      </section>

      <section className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-brand">
            <ArrowLeftRight size={21} />
          </div>
          <div>
            <h3 className="font-semibold text-ink">
              Create transfer recommendation
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Choose a product and optionally constrain the source and
              destination. StockMitra calculates the safe transfer quantity.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateRecommendation} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="product-search"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Search product by name or SKU
            </label>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="product-search"
                value={productSearch}
                onChange={(event) => {
                  setProductSearch(event.target.value);
                  setSelectedProduct("");
                }}
                placeholder="e.g. KAN-RED-001"
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {productOptions.length > 0 && (
              <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                {productOptions.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      setSelectedProduct(String(product.id));
                      setProductSearch(`${product.sku} · ${product.name}`);
                      setProductOptions([]);
                    }}
                    className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50"
                  >
                    <p className="text-sm font-semibold text-ink">
                      {product.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{product.sku}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="source-branch"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Source branch <span className="text-slate-400">(optional)</span>
              </label>
              <select
                id="source-branch"
                value={sourceBranch}
                onChange={(event) => setSourceBranch(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand"
              >
                <option value="">Auto-select source</option>
                {BRANCHES.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="destination-branch"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Destination branch{" "}
                <span className="text-slate-400">(optional)</span>
              </label>
              <select
                id="destination-branch"
                value={destinationBranch}
                onChange={(event) => setDestinationBranch(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand"
              >
                <option value="">Auto-select destination</option>
                {BRANCHES.map((branch) => (
                  <option
                    key={branch.id}
                    value={branch.id}
                    disabled={String(branch.id) === sourceBranch}
                  >
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {formError && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={creating || !selectedProduct}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {creating ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <ArrowLeftRight size={17} />
            )}
            {creating
              ? "Calculating recommendation..."
              : "Generate recommendation"}
          </button>
        </form>
      </section>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-ink">Transfer history</h3>
            <p className="mt-1 text-xs text-slate-500">
              Review recommendations and recorded decisions.
            </p>
          </div>

          <select
            value={status}
            onChange={(event) => handleFilterChange(event.target.value)}
            aria-label="Filter transfers by status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
          >
            {FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            <LoaderCircle className="mx-auto mb-2 animate-spin" size={22} />
            Loading transfers...
          </div>
        ) : transfers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center">
            <ArrowLeftRight className="mx-auto text-slate-300" size={32} />
            <h3 className="mt-3 font-semibold text-ink">No transfers found</h3>
            <p className="mt-1 text-sm text-slate-500">
              No records match the selected status.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {transfers.map((transfer) => (
                <TransferCard
                  key={transfer.id}
                  transfer={transfer}
                  busy={busyId === transfer.id}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))}
            </div>

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-500">
                Page {pagination?.page} of {pagination?.totalPages} ·{" "}
                {pagination?.total} transfers
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={!pagination?.hasPreviousPage || loading}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={!pagination?.hasNextPage || loading}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default Transfers;
