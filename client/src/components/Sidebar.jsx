
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Warehouse,
  History,
  Settings,
  Store,
  X,
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Inventory", icon: Package },
  { label: "Transfers", icon: ArrowLeftRight },
  { label: "Branches", icon: Warehouse },
  { label: "Activity", icon: History },
];

export default function Sidebar({
  open,
  onClose,
  activePage,
  onNavigate,
}) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
              <Store size={21} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight text-ink">
                StockMitra
              </h1>
              <p className="text-xs text-slate-500">
                Retail Intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1" aria-label="Main navigation">
            {navigation.map(({ label, icon: Icon }) => {
              const active = activePage === label;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => onNavigate(label)}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-50 text-brand"
                      : "text-slate-500 hover:bg-slate-50 hover:text-ink"
                  }`}
                >
                  <Icon size={19} strokeWidth={1.9} />
                  {label}

                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-100 p-4">
          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 opacity-60"
          >
            <Settings size={19} />
            Settings
          </button>

          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              Demo workspace
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Vastram · 5 branches
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
