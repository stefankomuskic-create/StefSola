import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ŠtefŠola ErrorBoundary caught an error:', error, info);
  }

  private getLanguage(): 'sl' | 'en' {
    try {
      return localStorage.getItem('alpinsola_lang_v1') === 'en' ? 'en' : 'sl';
    } catch {
      return 'sl';
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = this.getLanguage();

    return (
      <div className="min-h-screen bg-[#0B1B2B] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-[#0B1B2B]">
                {lang === 'sl'
                  ? 'Prišlo je do nepričakovane napake'
                  : 'An unexpected error occurred'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {lang === 'sl'
                  ? 'Aplikacija ŠtefŠola je zaznala napako pri prikazu. Vaši lokalni podatki in povezava so varno shranjeni.'
                  : 'ŠtefŠola encountered a display error. Your local data and connection settings remain safely saved.'}
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 font-mono text-xs text-slate-700 break-words">
              {this.state.errorMessage}
            </div>
          )}

          <button
            type="button"
            onClick={this.handleReload}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>{lang === 'sl' ? 'Osveži aplikacijo' : 'Reload app'}</span>
          </button>
        </div>
      </div>
    );
  }
}
