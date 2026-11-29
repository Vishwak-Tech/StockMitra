
import { useState } from "react";
import { ArrowRight, CheckCircle2, Keyboard, Send, Sparkles } from "lucide-react";

export default function StockMitraAssistant({ onCommandSubmit }) {
  const [command, setCommand] = useState("");
  const [submittedCommand, setSubmittedCommand] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const trimmedCommand = command.trim();

    if (!trimmedCommand) return;

    setSubmittedCommand(trimmedCommand);
    onCommandSubmit?.(trimmedCommand);
  }

  function handleChange(event) {
    setCommand(event.target.value);
    setSubmittedCommand("");
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white shadow-sm">
      <div className="p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-brand p-3 text-white shadow-sm">
            <Sparkles size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-ink">
              Meet your StockMitra Assistant
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Discover excess stock, identify shortages and recommend safe
              transfers across your branches.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6">
          <label
            htmlFor="stockmitra-command"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            What would you like StockMitra to do?
          </label>

          <textarea
            id="stockmitra-command"
            value={command}
            onChange={handleChange}
            placeholder="Example: Find excess Red Kanjivaram sarees in Hyderabad and check whether Vijayawada needs stock..."
            rows={3}
            maxLength={1000}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/10"
          />

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Keyboard size={15} />
              <span>
                Type normally or dictate using Wispr Flow
              </span>
            </div>

            <button
              type="submit"
              disabled={!command.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              Analyze command
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        {submittedCommand && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 size={17} />
              Command received successfully
            </div>

            <p className="mt-2 text-sm leading-6 text-emerald-900">
              {submittedCommand}
            </p>

            <p className="mt-3 border-t border-emerald-200 pt-3 text-xs leading-5 text-emerald-700">
              Command understanding and inventory execution will be connected
              in the next milestone. No inventory has been changed.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

