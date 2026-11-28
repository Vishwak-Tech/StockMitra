
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import { getInventory } from "../services/api";

const BRANCHES = [
  { id: "1", name: "Hyderabad" },
  { id: "2", name: "Vijayawada" },
  { id: "3", name: "Chennai" },
  { id: "4", name: "Bengaluru" },
  { id: "5", name: "Mumbai" },
];

const STATUSES = [
  { value: "all", label: "All stock" },
  { value: "low", label: "Low stock" },
  { value: "dead", label: "Dead stock" },
  { value: "excess", label: "Excess stock" },
  { value: "healthy", label: "Healthy" },
];

function getStockStatus(item) {
  if (item.is_dead) {
    return {
      label: "Dead stock",
      className: "bg-rose-50 text-rose-700",
      icon: XCircle,
    };
  }

  if (item.is_low) {
    return {
      label: "Low stock",
      className: "bg-amber-50 text-amber-700",
      icon: AlertTriangle,
    };
  }

  if (item.is_excess) {
    return {
      label: "Excess",
      className: "bg-orange-50 text-orange-700",
      icon: Package,
    };
  }

  return {
    label: "Healthy",
    className: "bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  };
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function InventorySkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-5 border-b border-slate-100 p-5"
        >
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-6 w-20 rounded-full bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

function Inventory() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getInventory({
        search,
        branch,
        status,
        page,
        limit: 10,
      });

      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || "Unable to load inventory");
    } finally {
      setLoading(false);
    }
  }, [search, branch, status, page]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadInventory();
    }, search ? 300 : 0);

    return () => clearTimeout(timeoutId);
  }, [loadInventory, search]);

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  function handleBranchChange(event) {
    setBranch(event.target.value);
    setPage(1);
  }

  function handleStatusChange(event) {
    setStatus(event.target.value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setBranch("");
    setStatus("all");
    setPage(1);
  }

  const hasFilters = search || branch || status !== "all";

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand">Stock management</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Inventory
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Monitor stock levels and inventory health across all five branches.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInventory}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_220px_200px_auto]">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search product name or SKU..."
              aria-label="Search inventory"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <select
            value={branch}
            onChange={handleBranchChange}
            aria-label="Filter by branch"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            <option value="">All branches</option>
            {BRANCHES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={handleStatusChange}
            aria-label="Filter by stock status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            {STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <XCircle size={16} />
            Clear
          </button>
        </div>
      </section>

      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={loadInventory}
            className="text-sm font-semibold text-rose-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <InventorySkeleton />
      ) : !error && items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
          <Package className="mx-auto text-slate-300" size={32} />
          <h3 className="mt-3 font-semibold text-ink">No inventory found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Try changing your search or filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 text-sm font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col justify-between gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-semibold text-ink">Stock positions</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Inventory quantities and demand indicators
                </p>
              </div>
              <p className="text-sm text-slate-500">
                {pagination?.total ?? 0} positions
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-4 py-4 font-semibold">Branch</th>
                    <th className="px-4 py-4 text-right font-semibold">On hand</th>
                    <th className="px-4 py-4 text-right font-semibold">Reserved</th>
                    <th className="px-4 py-4 text-right font-semibold">Available</th>
                    <th className="px-4 py-4 text-right font-semibold">Safety</th>
                    <th className="px-4 py-4 text-right font-semibold">Sales / 30d</th>
                    <th className="px-4 py-4 text-right font-semibold">Transferable</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const stockStatus = getStockStatus(item);
                    const StatusIcon = stockStatus.icon;

                    return (
                      <tr
                        key={`${item.branch_id}-${item.product_id}`}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="max-w-[260px] truncate font-semibold text-ink">
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.sku} · {item.colour} · {item.fabric}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-medium text-slate-700">
                            {item.branch_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.branch_code}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-right font-medium tabular-nums text-ink">
                          {item.on_hand}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-500">
                          {item.reserved}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold tabular-nums text-ink">
                          {item.available_stock}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-500">
                          {item.safety_stock}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-500">
                          {item.sales_30d}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold tabular-nums text-emerald-700">
                          {item.transferable}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${stockStatus.className}`}
                          >
                            <StatusIcon size={13} />
                            {stockStatus.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-500">
                Page {pagination?.page ?? page} of {pagination?.totalPages ?? 1}
                {" · "}
                Showing {items.length} of {pagination?.total ?? 0} positions
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={!pagination?.hasPreviousPage || loading}
                  aria-label="Previous page"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={!pagination?.hasNextPage || loading}
                  aria-label="Next page"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Inventory;
