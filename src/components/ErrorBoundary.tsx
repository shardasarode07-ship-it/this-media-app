import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#060914]">
          <div className="glass-panel-strong max-w-md w-full rounded-3xl p-8 text-center">
            <h1 className="font-[var(--font-display)] text-2xl font-bold text-white">
              hub<span className="text-sky-400">.</span>
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Something interrupted this view. Refreshing usually resolves it.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl hub-primary-btn px-5 py-2.5 text-sm font-medium"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
