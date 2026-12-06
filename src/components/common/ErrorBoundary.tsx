/**
 * The Great Garden School OS - Application Error Boundary
 * Phase 22F: Controlled Error Containment, Sanitized Diagnostics & Chunk Recovery
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RefreshCw, Home, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isChunkLoadError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public props!: Props;
  public state: State;
  public setState!: (state: Partial<State> | ((prevState: State) => Partial<State>)) => void;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isChunkLoadError: false,
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    const isChunk =
      error.name === 'ChunkLoadError' ||
      error.message?.includes('Loading chunk') ||
      error.message?.includes('Failed to fetch dynamically imported module');
    return { hasError: true, error, isChunkLoadError: isChunk };
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && this.props.resetKey !== undefined && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null, errorInfo: null, isChunkLoadError: false });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    // Sanitized logging: never include sensitive state or user data in error reports
    console.error('[SchoolOS ErrorBoundary Caught Error]:', {
      name: error.name,
      message: error.message,
      componentStack: errorInfo.componentStack?.slice(0, 300),
    });
  }

  private handleReload = () => {
    if (this.state.isChunkLoadError) {
      window.location.reload();
    } else {
      this.setState({ hasError: false, error: null, errorInfo: null });
      if (this.props.onReset) this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[350px] w-full flex items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200 shadow-xs">
          <div className="max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <AlertOctagon className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                {this.state.isChunkLoadError
                  ? 'Module Update Detected'
                  : this.props.fallbackTitle || 'Component Error Encountered'}
              </h3>
              <p className="text-xs text-slate-500">
                {this.state.isChunkLoadError
                  ? 'A new version of this module was deployed. Please refresh your browser window.'
                  : 'An isolated error occurred in this view. Other platform subsystems remain operational.'}
              </p>
            </div>

            {/* Sanitized Error Detail (No sensitive parameters or PII) */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl text-left text-xs font-mono text-slate-600 overflow-x-auto max-h-24">
              {this.state.error?.message || 'Unknown runtime error'}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors flex items-center space-x-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{this.state.isChunkLoadError ? 'Refresh Application' : 'Retry View'}</span>
              </button>
              <button
                onClick={() => {
                  if (this.props.onReset) {
                    this.setState({ hasError: false, error: null, errorInfo: null });
                    this.props.onReset();
                  } else {
                    window.location.href = '/';
                  }
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-xs transition-colors flex items-center space-x-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
