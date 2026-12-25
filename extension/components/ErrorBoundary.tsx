import React, { Component, ReactNode } from 'react';
import { EmptyState } from './bits';
import { Button } from './ui/button';

/** Shows what went wrong in one part of the app, and keeps the rest working */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Failed to show a part of the app:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <EmptyState className="h-full" title="This can't be shown">
        <p className="max-w-md break-words">{this.state.error.message}</p>
        <div className="flex gap-2">
          <Button onClick={() => this.setState({ error: null })}>Try again</Button>
          <Button variant="outline" onClick={() => location.reload()}>Reload PingPong</Button>
        </div>
      </EmptyState>
    );
  }
}
