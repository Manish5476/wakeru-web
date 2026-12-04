'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { RetryErrorState } from './Feedback';
import { Container } from './Layout';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('AppErrorBoundary caught error:', error, info.componentStack);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Container className="py-12">
          <RetryErrorState
            title="Something went wrong"
            message={
              this.state.error?.message ||
              'An unexpected display error occurred. Please retry.'
            }
            onRetry={this.handleRetry}
          />
        </Container>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;
