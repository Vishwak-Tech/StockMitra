
import { Menu, Bell, ChevronDown } from "lucide-react";

export default function Header({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <p className="text-sm font-semibold text-ink">
            Overview
          </p>
          <p className="text-xs text-slate-500">
            Monitor inventory across your branches
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-brand sm:inline-flex">
          Demo environment
        </span>

        <button
          type="button"
          aria-label="Notifications"
          disabled
          className="rounded-xl border border-slate-200 p-2.5 text-slate-500"
        >
          <Bell size={18} />
        </button>

        <button
          type="button"
          disabled
          className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 sm:flex"
        >
          Vastram
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}
