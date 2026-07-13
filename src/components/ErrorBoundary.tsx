import { Component, ReactNode } from 'react';

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: unknown) {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary] Caught runtime error:', error, info);
  }

  handleReload = () => {
    try {
      // Clear any transient caches so the reload picks up a fresh bundle
      sessionStorage.removeItem('app:build-version');
    } catch {}
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const msg = this.state.error?.message || 'An unexpected error occurred.';
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card p-6 text-center space-y-4">
          <h1 className="text-2xl font-display font-bold">Something went wrong</h1>
          <p className="text-sm text-muted-foreground break-words">{msg}</p>
          <button
            onClick={this.handleReload}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition"
          >
            Reload app
          </button>
          {import.meta.env.DEV && this.state.error?.stack && (
            <pre className="text-[10px] text-left text-muted-foreground overflow-auto max-h-48 bg-muted/40 p-2 rounded">
              {this.state.error.stack}
            </pre>
          )}
        </div>
      </div>
    );
  }
}
