import { Component, type ErrorInfo, type ReactNode } from 'react';
import { navigate } from './Router';
import { useToastStore } from './Toast';

interface Props {
  children: ReactNode;
  onRecover: () => void;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Brainiac ErrorBoundary]', error.message, info.componentStack);
    window.setTimeout(() => {
      this.setState({ hasError: false });
      this.props.onRecover();
      navigate('s01-attract');
      useToastStore.getState().push({
        title: 'Welcome back. Your scores are safe.',
        tone: 'brand',
      });
    }, 50);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
