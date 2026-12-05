"use client";

import React, { useState } from "react";
import type { BulletRewrite } from "@/lib/schemas";

interface BulletRewriteListProps {
  rewrites: BulletRewrite[];
}

export function BulletRewriteList({ rewrites }: BulletRewriteListProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2500);
    } catch {
      setCopiedIndex(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-950">
        <p className="font-semibold">Honesty &amp; Grounding Guardrail</p>
        <p className="mt-0.5 text-indigo-900">
          Rewrites preserve your original facts. Where your resume lacked numbers,
          bracketed placeholders like <code className="font-mono font-bold">[X%]</code>{" "}
          are inserted—replace them with your verified metrics before sending.
        </p>
      </div>

      <div className="space-y-4">
        {rewrites.map((item, idx) => (
          <article
            key={`${item.targetRequirement}-${idx}`}
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-900">
                Targets: {item.targetRequirement}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(item.improved, idx)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {copiedIndex === idx ? "Copied Improved Bullet" : "Copy Improved Bullet"}
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Original Bullet
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  {item.original}
                </p>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                  Tailored XYZ Rewrite
                </p>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900">
                  {item.improved}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Why it helps:</span>{" "}
              {item.rationale}
            </p>
          </article>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {copiedIndex !== null ? "Improved resume bullet copied to clipboard." : ""}
      </p>
    </div>
  );
}
