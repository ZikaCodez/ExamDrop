import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-stone-200 bg-white py-5 pb-24 lg:pb-5">
      <div className="mx-auto flex w-full max-w-360 flex-col items-center justify-between gap-2 px-4 text-xs text-stone-500 sm:flex-row sm:px-6">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          <span>100% browser-side — your PDF never leaves your device.</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm font-medium text-stone-700">
          <span className="text-stone-500">Developed by</span>
          <a
            href="https://linktr.ee/zikadev"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md px-1.5 py-0.5 font-semibold text-emerald-800 underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 focus-visible:ring-offset-2"
          >
            Zika
          </a>
        </div>
      </div>
    </footer>
  );
}
