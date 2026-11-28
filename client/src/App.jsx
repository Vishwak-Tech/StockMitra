import { useCallback, useEffect, useState } from "react";
import {
  IndianRupee,
  Wallet,
  AlertTriangle,
  ArrowLeftRight,
  Package,
  RefreshCw,
  Sparkles,
  Mic,
  ArrowUpRight,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import MetricCard from "./components/MetricCard";
import Inventory from "./pages/Inventory";
import { getDashboardSummary } from "./services/api";
import Transfers from "./pages/Transfers";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
        />
      ))}
    </div>
  );
}

function Dashboard({ dashboard, loading, error, loadDashboard }) {
  const metrics = dashboard
    ? [
        {
          title: "Inventory Cost Value",
          value: formatCurrency(dashboard.inventory_value),
          description: `${dashboard.inventory_positions ?? 0} inventory positions`,
          icon: IndianRupee,
          accent: "blue",
        },
        {
          title: "Blocked Inventory Cost",
          value: formatCurrency(dashboard.blocked_inventory_cost),
          description: `${dashboard.affected_positions ?? 0} affected positions`,
          icon: Wallet,
          accent: "rose",
        },
        {
          title: "Low-stock Alerts",
          value: Number(dashboard.low_stock_positions ?? 0).toLocaleString(
            "en-IN",
          ),
          description: "Positions below safety stock",
          icon: AlertTriangle,
          accent: "amber",
        },
        {
          title: "Pending Transfers",
          value: Number(dashboard.pending_transfers ?? 0).toLocaleString(
            "en-IN",
          ),
          description: `${dashboard.pending_transfer_units ?? 0} units awaiting approval`,
          icon: ArrowLeftRight,
          accent: "emerald",
        },
      ]
    : [];

  return (
    <>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand">Retail overview</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Good day, Vastram!
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Here's what's happening across your five branches.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh data
        </button>
      </section>

      <section className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-brand p-3 text-white">
              <Sparkles size={22} />
            </div>

            <div>
              <h3 className="font-semibold text-ink">
                Meet your StockMitra Assistant
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Discover excess stock, identify shortages and recommend safe
                transfers.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled
            title="Command interface is coming in the next milestone"
            className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white opacity-80"
          >
            <Mic size={17} />
            Voice commands coming next
          </button>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">
              Business performance
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Live metrics from your inventory database
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            Live data
          </span>
        </div>

        {loading && !dashboard ? (
          <DashboardSkeleton />
        ) : error && !dashboard ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-6">
            <p className="font-semibold text-rose-700">Dashboard unavailable</p>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <MetricCard key={metric.title} {...metric} />
            ))}
          </div>
        )}

        {error && dashboard && (
          <p className="mt-3 text-sm text-rose-600">
            Refresh failed: {error}. Showing the last successfully loaded data.
          </p>
        )}
      </section>

      {dashboard && (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-ink">Inventory health</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Stock positions requiring attention
                </p>
              </div>
              <Package className="text-slate-400" size={21} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs font-medium text-rose-700">
                  Dead stock positions
                </p>
                <p className="mt-2 text-2xl font-bold text-rose-800">
                  {dashboard.dead_stock_positions ?? 0}
                </p>
                <p className="mt-1 text-xs text-rose-600">
                  {dashboard.dead_stock_skus ?? 0} distinct SKUs
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-4">
                <p className="text-xs font-medium text-amber-700">
                  Excess stock positions
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-800">
                  {dashboard.excess_stock_positions ?? 0}
                </p>
                <p className="mt-1 text-xs text-amber-600">
                  Inventory above demand policy
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-ink">Transfer activity</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Stock movement workflow
                </p>
              </div>
              <ArrowUpRight className="text-slate-400" size={21} />
            </div>

            <div className="mt-6">
              <p className="text-3xl font-bold text-ink">
                {dashboard.pending_transfers ?? 0}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Recommendations awaiting owner approval
              </p>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-700">
                Your inventory is being monitored.
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                StockMitra uses live branch inventory and sales metrics to
                identify safe stock transfer opportunities.
              </p>
            </div>
          </article>
        </section>
      )}
    </>
  );
}

function App() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("Overview");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getDashboardSummary();
      setDashboard(data);
    } catch (err) {
      setError(err.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          setSidebarOpen(false);
        }}
      />

      <div className="min-w-0 flex-1">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        <main className="mx-auto max-w-[1600px] space-y-8 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          {activePage === "Overview" ? (
            <Dashboard
              dashboard={dashboard}
              loading={loading}
              error={error}
              loadDashboard={loadDashboard}
            />
          ) : activePage === "Inventory" ? (
            <Inventory />
          ) : activePage === "Transfers" ? (
            <Transfers />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <h2 className="text-xl font-semibold text-ink">{activePage}</h2>
              <p className="mt-2 text-sm text-slate-500">
                This section is coming in the next development milestone.
              </p>
            </div>
          )}

          <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            StockMitra · Retail Intelligence · Vastram Demo Workspace
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
