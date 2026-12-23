import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onResetRoute?: () => void;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg =
      error instanceof Error && error.message
        ? error.message
        : 'Terjadi gangguan tak terduga pada tampilan ini.';
    return { hasError: true, errorMessage: msg };
  }

  componentDidCatch(error: unknown) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[NawakAi ErrorBoundary]', error);
    }
  }

  private handleReloadView = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onResetRoute?.();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        style={{
          backgroundColor: 'var(--md-background)',
          color: 'var(--md-on-background)',
        }}
        className="flex-1 h-full w-full flex items-center justify-center p-6"
      >
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="w-full max-w-md rounded-[28px] border p-6 text-center space-y-4 shadow-sm"
        >
          <div
            style={{
              backgroundColor: 'var(--md-error-container)',
              color: 'var(--md-on-error-container)',
            }}
            className="w-12 h-12 rounded-2xl mx-auto inline-flex items-center justify-center"
          >
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-lg">Tampilan perlu dimuat ulang</h2>
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs leading-relaxed"
            >
              Maaf, ada kendala sementara saat menampilkan halaman ini. Data percakapan Anda tetap aman.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReloadView}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[44px] px-5 rounded-full text-xs font-semibold inline-flex items-center gap-2 m3-pressable touch-manipulation"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Ulang Tampilan</span>
            </button>
            {this.props.onResetRoute && (
              <button
                type="button"
                onClick={this.handleGoHome}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[44px] px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center m3-pressable touch-manipulation"
              >
                Beranda
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
