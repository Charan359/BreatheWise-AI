import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from './Card';
import { Button } from './Button';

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
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error) {
    console.error('[BreatheWise ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="p-8 text-center max-w-lg mx-auto my-10">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            Something went wrong
          </h2>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {this.state.message}
          </p>
          <Button
            className="mt-4"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            <RefreshCw className="h-4 w-4" />
            Reload View
          </Button>
        </Card>
      );
    }
    return this.props.children;
  }
}
