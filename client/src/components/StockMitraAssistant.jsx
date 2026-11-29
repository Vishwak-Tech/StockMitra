
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Keyboard,
  LoaderCircle,
  Sparkles,
  AlertCircle,
} from "lucide-react";

export default function StockMitraAssistant({ onCommandSubmit }) {
  const [command, setCommand] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedCommand = command.trim();
    if (!trimmedCommand || loading) return;

    setLoading(true);
    setResult(null);

    try {
      const response = await onCommandSubmit(trimmedCommand);
      setResult({
        success: true,
        message: response?.message || "Command processed.",
      });
    } catch (error) {
      setResult({
        success: false,
        message: error.message || "Unable to process this command.",
      });
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    setCommand(event.target.value);
    setResult(null);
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
            placeholder="Example: Transfer Red Kanjivaram sarees from Hyderabad to Vijayawada"
            rows={3}
            maxLength={500}
            disabled={loading}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/10 disabled:opacity-60"
          />

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Keyboard size={15} />
              <span>Type normally or dictate using Wispr Flow</span>
            </div>

            <button
              type="submit"
              disabled={!command.trim() || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  Analyze command
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              result.success
                ? "border-emerald-200 bg-emerald-50"
                : "border-rose-200 bg-rose-50"
            }`}
          >
            <div
              className={`flex items-center gap-2 text-sm font-semibold ${
                result.success ? "text-emerald-800" : "text-rose-800"
              }`}
            >
              {result.success ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertCircle size={17} />
              )}
              {result.success ? "Command processed" : "Action required"}
            </div>

            <p
              className={`mt-2 text-sm leading-6 ${
                result.success ? "text-emerald-900" : "text-rose-900"
              }`}
            >
              {result.message}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
