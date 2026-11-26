import React from 'react';
import {AlertTriangle, RefreshCw} from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  handleReload = () => {
    this.setState({hasError: false, message: ''});
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-[100dvh] bg-[#1A1410] text-[#F6ECD6] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#2A2118] border border-[#D4A73A]/25 p-6 text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-base font-extrabold">حدث خطأ غير متوقع</h1>
            <p className="text-xs leading-relaxed text-[#B09A7C]">
              بياناتك المحلية بأمان. يمكنك إعادة تحميل التطبيق للمتابعة بشكل طبيعي.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة التحميل</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
