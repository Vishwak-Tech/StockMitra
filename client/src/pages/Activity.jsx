
import { useCallback, useEffect, useState } from "react";
import {
  Activity as ActivityIcon,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Package,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  AlertCircle,
  Filter,
} from "lucide-react";

import { getActivity } from "../services/api";

const BRANCHES = [
  { id: 1, name: "Hyderabad" },
  { id: 2, name: "Vijayawada" },
  { id: 3, name: "Chennai" },
  { id: 4, name: "Bengaluru" },
  { id: 5, name: "Mumbai" },
];

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function MovementBadge({ type }) {
  const isIncoming = type === "TRANSFER_IN";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isIncoming
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}
    >
      {isIncoming ? (
        <ArrowDownLeft size={13} />
      ) : (
        <ArrowUpRight size={13} />
      )}
      {isIncoming ? "Stock received" : "Stock dispatched"}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, accent }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
            {formatNumber(value)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${styles[accent]}`}>
          <Icon size={21} />
        </div>
      </div>
    </article>
  );
}

function ActivitySkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="h-16 animate-pulse rounded-xl bg-slate-100"
        />
      ))}
    </div>
  );
}

function EmptyState({ filtered }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="rounded-2xl bg-slate-100 p-4">
        <ActivityIcon size={28} className="text-slate-400" />
      </div>

      <h3 className="mt-4 font-semibold text-ink">
        No stock movements found
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {filtered
          ? "No activity matches your selected filters. Try changing the filters."
          : "Approved stock transfers will appear here with their complete inventory audit trail."}
      </p>
    </div>
  );
}

export default function Activity() {
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [branchId, setBranchId] = useState("");
  const [movementType, setMovementType] = useState("all");

  const limit = 10;

  const loadActivity = useCallback(
    async ({ showRefresh = false } = {}) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const data = await getActivity({
          page,
          limit,
          branchId,
          movementType,
        });

        setActivity(data);
      } catch (err) {
        setError(err.message || "Unable to load activity");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, branchId, movementType]
  );

  useEffect(() => {
    loadActivity();

  }, [loadActivity]);

  const items = activity?.items || [];
  const pagination = activity?.pagination;

  // These summaries describe the currently displayed page,
  // not the entire historical database.
  const receivedUnits = items.reduce(
    (total, item) =>
      item.movement_type === "TRANSFER_IN"
        ? total + Number(item.quantity_change)
        : total,
    0
  );

  const dispatchedUnits = items.reduce(
    (total, item) =>
      item.movement_type === "TRANSFER_OUT"
        ? total + Math.abs(Number(item.quantity_change))
        : total,
    0
  );

  const uniqueTransfers = new Set(
    items.map((item) => item.transfer_id)
  ).size;

  const hasFilters = Boolean(branchId) || movementType !== "all";

  function handleBranchChange(event) {
    setBranchId(event.target.value);
    setPage(1);
  }

  function handleMovementChange(event) {
    setMovementType(event.target.value);
    setPage(1);
  }

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-brand">
            <ActivityIcon size={17} />
            Inventory audit trail
          </div>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Stock Activity
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Track every committed stock movement across your branches.
            Verify where stock moved and how inventory changed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadActivity({ showRefresh: true })}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh activity
        </button>
      </section>

      {/* Error state */}
      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-rose-600"
            />
            <div>
              <p className="font-semibold text-rose-800">
                Unable to load activity
              </p>
              <p className="mt-1 text-sm text-rose-700">{error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadActivity({ showRefresh: true })}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary cards */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">
            Current page summary
          </h3>
          <span className="text-xs text-slate-400">
            {pagination ? `${items.length} displayed records` : "Loading"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total movements"
            value={items.length}
            description="Records on this page"
            icon={ActivityIcon}
            accent="blue"
          />

          <SummaryCard
            title="Stock received"
            value={receivedUnits}
            description="Units transferred in"
            icon={ArrowDownLeft}
            accent="emerald"
          />

          <SummaryCard
            title="Stock dispatched"
            value={dispatchedUnits}
            description="Units transferred out"
            icon={ArrowUpRight}
            accent="amber"
          />

          <SummaryCard
            title="Completed transfers"
            value={uniqueTransfers}
            description="Distinct transfer IDs on this page"
            icon={ArrowLeftRight}
            accent="blue"
          />
        </div>
      </section>

      {/* Activity history */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-ink">Movement history</h3>
            <p className="mt-1 text-xs text-slate-500">
              Immutable records from the stock movement ledger
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Filter by branch</span>
              <MapPin
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={branchId}
                onChange={handleBranchChange}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:border-brand sm:w-44"
              >
                <option value="">All branches</option>
                {BRANCHES.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="relative">
              <span className="sr-only">Filter by movement type</span>
              <Filter
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={movementType}
                onChange={handleMovementChange}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:border-brand sm:w-48"
              >
                <option value="all">All movements</option>
                <option value="TRANSFER_IN">Stock received</option>
                <option value="TRANSFER_OUT">Stock dispatched</option>
              </select>
            </label>
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
            <p className="text-xs text-slate-500">
              Showing filtered activity
            </p>

            <button
              type="button"
              onClick={() => {
                setBranchId("");
                setMovementType("all");
                setPage(1);
              }}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="p-4 sm:p-5">
          {loading ? (
            <ActivitySkeleton />
          ) : items.length === 0 ? (
            <EmptyState filtered={hasFilters} />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1000px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      <th className="px-3 py-3">Movement</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">Branch</th>
                      <th className="px-3 py-3">Quantity</th>
                      <th className="px-3 py-3">Stock change</th>
                      <th className="px-3 py-3">Transfer</th>
                      <th className="px-3 py-3">Date & time</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-3 py-4">
                          <MovementBadge type={item.movement_type} />
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-semibold text-ink">
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.sku}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-700">
                            {item.branch_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.branch_code}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              Number(item.quantity_change) > 0
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            {Number(item.quantity_change) > 0 ? "+" : ""}
                            {formatNumber(item.quantity_change)}
                          </span>
                          <span className="ml-1 text-xs text-slate-400">
                            units
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-700 tabular-nums">
                            {formatNumber(item.on_hand_before)}
                            <span className="mx-2 text-slate-300">→</span>
                            {formatNumber(item.on_hand_after)}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Before → After
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            #{item.transfer_id}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <p className="whitespace-nowrap text-sm text-slate-600">
                            {formatDate(item.created_at)}
                          </p>
                          <p className="mt-1 text-xs text-emerald-600">
                            {item.transfer_status}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile and tablet cards */}
              <div className="space-y-3 lg:hidden">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <MovementBadge type={item.movement_type} />
                      <span className="text-xs text-slate-400">
                        #{item.transfer_id}
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-semibold text-ink">
                        {item.product_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.sku}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-400">Branch</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {item.branch_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Quantity</p>
                        <p
                          className={`mt-1 text-sm font-bold ${
                            Number(item.quantity_change) > 0
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {Number(item.quantity_change) > 0 ? "+" : ""}
                          {formatNumber(item.quantity_change)} units
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Stock before</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {formatNumber(item.on_hand_before)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Stock after</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {formatNumber(item.on_hand_after)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-500">
                        {formatDate(item.created_at)}
                      </span>
                      <span className="text-xs font-medium text-emerald-600">
                        {item.transfer_status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Pagination */}
        {!loading && pagination && pagination.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {(pagination.page - 1) * pagination.limit + 1}
                {"–"}
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.total
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {pagination.total}
              </span>{" "}
              movements
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage || loading}
                onClick={() => setPage((current) => current - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="px-2 text-xs font-medium text-slate-500">
                {pagination.page} / {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
        <Clock size={17} className="mt-0.5 shrink-0 text-blue-600" />
        <p className="text-xs leading-5 text-blue-800">
          <span className="font-semibold">Audit integrity:</span> Each record
          represents a committed inventory movement. Incoming and outgoing
          entries share a transfer ID, allowing both sides of a transfer to
          be traced.
        </p>
      </div>
    </div>
  );
}
