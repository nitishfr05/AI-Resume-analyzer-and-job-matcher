"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-start justify-center px-6 py-16">
      <div
        role="alert"
        className="w-full rounded-2xl border border-rose-300 bg-rose-50 p-6 text-rose-950 shadow-sm"
      >
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-rose-900">
          RoleFit AI encountered an unexpected rendering error. Your pasted text in
          browser storage was not sent anywhere outside this session.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-rose-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-900"
        >
          Reload workbench
        </button>
      </div>
    </main>
  );
}
