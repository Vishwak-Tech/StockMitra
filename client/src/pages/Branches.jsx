
import { useCallback, useEffect, useState } from "react";
import {
  MapPin,
  RefreshCw,
  Package,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  Building2,
} from "lucide-react";

import { getBranches, getInventory } from "../services/api";

const PAGE_SIZE = 10;

const BRANCH_COLORS = [
  "bg-emerald-50 text-emerald-700",
  "bg-blue-50 text-blue-700",
  "bg-violet-50 text-violet-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function BranchSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
        />
      ))}
    </div>
  );
}

function MetricCard({ title, value, description, icon: Icon, accent }) {
  const accents = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${accents[accent]}`}>
          <Icon size={21} />
        </div>
      </div>
    </article>
  );
}

function HealthMetric({ label, value, color, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Icon size={14} className={color} />
        {label}
      </div>
      <span className="text-sm font-semibold tabular-nums text-slate-700">
        {formatNumber(value)}
      </span>
    </div>
  );
}

function StockStatus({ item }) {
  let label = "Healthy";
  let styles = "bg-emerald-50 text-emerald-700";

  if (item.is_dead) {
    label = "Dead stock";
    styles = "bg-rose-50 text-rose-700";
  } else if (item.is_low) {
    label = "Low stock";
    styles = "bg-amber-50 text-amber-700";
  } else if (item.is_excess) {
    label = "Excess";
    styles = "bg-orange-50 text-orange-700";
  }

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles}`}>
      {label}
    </span>
  );
}

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);

  const [inventory, setInventory] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  const [error, setError] = useState("");
  const [inventoryError, setInventoryError] = useState("");
  const [page, setPage] = useState(1);

  const loadBranches = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await getBranches();
      setBranches(data);
    } catch (err) {
      setError(err.message || "Unable to load branches");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadBranchInventory = useCallback(async () => {
    if (!selectedBranch) return;

    setInventoryLoading(true);
    setInventoryError("");

    try {
      const data = await getInventory({
        branch: String(selectedBranch.branch_id),
        page,
        limit: PAGE_SIZE,
        status: "all",
      });

      setInventory(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setInventoryError(err.message || "Unable to load branch inventory");
    } finally {
      setInventoryLoading(false);
    }
  }, [selectedBranch, page]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    loadBranchInventory();
  }, [loadBranchInventory]);

  const totals = branches.reduce(
    (summary, branch) => {
      summary.inventoryValue += Number(branch.inventory_value || 0);
      summary.blockedCost += Number(branch.blocked_inventory_cost || 0);
      summary.totalUnits += Number(branch.total_units || 0);
      summary.positions += Number(branch.inventory_positions || 0);
      summary.lowStock += Number(branch.low_stock_positions || 0);
      summary.deadStock += Number(branch.dead_stock_positions || 0);
      summary.excessStock += Number(branch.excess_stock_positions || 0);
      return summary;
    },
    {
      inventoryValue: 0,
      blockedCost: 0,
      totalUnits: 0,
      positions: 0,
      lowStock: 0,
      deadStock: 0,
      excessStock: 0,
    }
  );

  const highestInventoryValue = Math.max(
    1,
    ...branches.map((branch) => Number(branch.inventory_value || 0))
  );

  function selectBranch(branch) {
    setSelectedBranch(branch);
    setPage(1);
    setInventory([]);
    setPagination(null);
    setInventoryError("");
  }

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand">Retail network</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Branch Management
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Compare inventory performance and monitor stock health across
            your retail locations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadBranches(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh branches
        </button>
      </section>

      {/* Error */}
      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => loadBranches(true)}
            className="text-sm font-semibold text-rose-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Network summary */}
      {!error && (
        <section>
          <div className="mb-4">
            <h3 className="font-semibold text-ink">Network overview</h3>
            <p className="mt-1 text-xs text-slate-500">
              Combined inventory metrics across all branches
            </p>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-32 animate-pulse rounded-2xl bg-white"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Total inventory value"
                value={formatCurrency(totals.inventoryValue)}
                description={`${formatNumber(totals.positions)} inventory positions`}
                icon={IndianRupee}
                accent="blue"
              />

              <MetricCard
                title="Total stock units"
                value={formatNumber(totals.totalUnits)}
                description="Units across all branches"
                icon={Package}
                accent="emerald"
              />

              <MetricCard
                title="Blocked capital"
                value={formatCurrency(totals.blockedCost)}
                description="Capital tied in excess and dead stock"
                icon={AlertTriangle}
                accent="rose"
              />

              <MetricCard
                title="Low-stock positions"
                value={formatNumber(totals.lowStock)}
                description="Positions below safety stock"
                icon={XCircle}
                accent="amber"
              />
            </div>
          )}
        </section>
      )}

      {/* Branch cards */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">Your branches</h3>
            <p className="mt-1 text-xs text-slate-500">
              Select a branch to inspect its inventory
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {branches.length} locations
          </span>
        </div>

        {loading ? (
          <BranchSkeleton />
        ) : !error && branches.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Building2 className="mx-auto text-slate-300" size={32} />
            <p className="mt-3 font-semibold text-ink">No branches found</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {branches.map((branch, index) => {
              const selected =
                selectedBranch?.branch_id === branch.branch_id;

              const healthTotal =
                Number(branch.inventory_positions || 0);

              return (
                <button
                  type="button"
                  key={branch.branch_id}
                  onClick={() => selectBranch(branch)}
                  aria-pressed={selected}
                  className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                    selected
                      ? "border-brand ring-2 ring-emerald-100"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`rounded-xl p-3 ${BRANCH_COLORS[index % BRANCH_COLORS.length]}`}
                      >
                        <MapPin size={21} />
                      </div>

                      <div>
                        <h4 className="font-semibold text-ink">
                          {branch.branch_name}
                        </h4>
                        <p className="mt-1 text-xs text-slate-400">
                          {branch.branch_code} · {branch.city}
                        </p>
                      </div>
                    </div>

                    <ArrowUpRight
                      size={17}
                      className={selected ? "text-brand" : "text-slate-300"}
                    />
                  </div>

                  <div className="mt-6">
                    <p className="text-xs text-slate-400">
                      Inventory value
                    </p>
                    <p className="mt-1 text-xl font-bold tracking-tight text-ink">
                      {formatCurrency(branch.inventory_value)}
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-xs text-slate-400">Total units</p>
                      <p className="mt-1 text-sm font-semibold text-slate-700">
                        {formatNumber(branch.total_units)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Blocked capital</p>
                      <p className="mt-1 text-sm font-semibold text-rose-600">
                        {formatCurrency(branch.blocked_inventory_cost)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                    <HealthMetric
                      label="Healthy"
                      value={branch.healthy_stock_positions}
                      color="text-emerald-600"
                      icon={CheckCircle2}
                    />
                    <HealthMetric
                      label="Low stock"
                      value={branch.low_stock_positions}
                      color="text-amber-600"
                      icon={AlertTriangle}
                    />
                    <HealthMetric
                      label="Excess stock"
                      value={branch.excess_stock_positions}
                      color="text-orange-600"
                      icon={ArrowUpRight}
                    />
                    <HealthMetric
                      label="Dead stock"
                      value={branch.dead_stock_positions}
                      color="text-rose-600"
                      icon={XCircle}
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span>{healthTotal} inventory positions</span>
                    <span className="font-semibold text-brand">
                      {selected ? "Selected" : "View inventory"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Branch comparison */}
      {!loading && !error && branches.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-6">
            <h3 className="font-semibold text-ink">
              Inventory value comparison
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Compare capital held across your branches
            </p>
          </div>

          <div className="space-y-5">
            {branches.map((branch) => {
              const value = Number(branch.inventory_value || 0);
              const percentage = (value / highestInventoryValue) * 100;

              return (
                <div key={branch.branch_id}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">
                      {branch.branch_name}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-ink">
                      {formatCurrency(value)}
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected branch inventory */}
      {selectedBranch && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-brand" />
                <h3 className="font-semibold text-ink">
                  {selectedBranch.branch_name} inventory
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {selectedBranch.branch_code} · {selectedBranch.city} ·{" "}
                {selectedBranch.inventory_positions} positions
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedBranch(null)}
              className="self-start rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-ink sm:self-auto"
            >
              Close details
            </button>
          </div>

          {inventoryError && (
            <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {inventoryError}
            </div>
          )}

          {inventoryLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : !inventoryError && inventory.length === 0 ? (
            <div className="p-10 text-center">
              <Package className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-ink">
                No inventory positions found
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Product</th>
                      <th className="px-4 py-4 text-right font-semibold">
                        On hand
                      </th>
                      <th className="px-4 py-4 text-right font-semibold">
                        Reserved
                      </th>
                      <th className="px-4 py-4 text-right font-semibold">
                        Available
                      </th>
                      <th className="px-4 py-4 text-right font-semibold">
                        Safety
                      </th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {inventory.map((item) => (
                      <tr
                        key={`${item.branch_id}-${item.product_id}`}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink">
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.sku}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-right tabular-nums">
                          {formatNumber(item.on_hand)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-500">
                          {formatNumber(item.reserved)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold tabular-nums">
                          {formatNumber(item.available_stock)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-slate-500">
                          {formatNumber(item.safety_stock)}
                        </td>

                        <td className="px-5 py-4">
                          <StockStatus item={item} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination && (
                <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                  <p className="text-xs text-slate-500">
                    Page {pagination.page} of {pagination.totalPages}
                    {" · "}
                    {pagination.total} inventory positions
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!pagination.hasPreviousPage || inventoryLoading}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={16} />
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={!pagination.hasNextPage || inventoryLoading}
                      onClick={() => setPage((current) => current + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
