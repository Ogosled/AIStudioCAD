import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Error inesperado en la aplicación.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ArtPhysics ErrorBoundary caught:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      let friendly = 'Se produjo un error al sincronizar los datos o renderizar la vista.';
      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'Permisos insuficientes para acceder a tu cuenta. Verifica tu sesión.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'Se alcanzó el límite temporal de guardado. Intenta más tarde.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-[#000000] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-8 text-center">
            <div className="mx-auto mb-4 w-11 h-11 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Interrupción detectada
            </h1>
            <p className="mt-2 text-sm text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
