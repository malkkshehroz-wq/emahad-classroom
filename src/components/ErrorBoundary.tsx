import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendlyText = `Cloud sync permission error (${parsed.operationType} on ${parsed.path || 'database'}): ${parsed.error}`;
        }
      } catch {
        // Not structured JSON; display raw safe message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#ECE6D9] dark:bg-[#23211F] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#33312E] rounded-3xl border border-[#C3C6BF] dark:border-[#4D4A45] p-6 shadow-xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FDECEC] dark:bg-[#4A2626] text-[#B83B3E] dark:text-[#F5B7B7] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-[#33312E] dark:text-[#ECE6D9]">
              Something went wrong
            </h2>
            <p className="text-xs text-[#66625C] dark:text-[#C3C6BF] leading-relaxed break-words">
              {friendlyText}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
