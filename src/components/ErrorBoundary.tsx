"use client";

import React from "react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Unexpected UI error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-rose-950"
        >
          <h2 className="text-lg font-semibold">Workbench display recovered safely</h2>
          <p className="mt-1 text-sm text-rose-900">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: "" })}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-rose-800 px-4 py-2 text-sm font-medium text-white hover:bg-rose-900"
          >
            Reset panel
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
