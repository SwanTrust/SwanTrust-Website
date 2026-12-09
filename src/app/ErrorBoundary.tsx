import { Component, type ReactNode } from 'react';
import { Button, Container, Heading, Section, Text } from '@/components/ui';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Section surface="paper" rhythm="spacious">
          <Container width="narrow">
            <div style={{ display: 'grid', gap: 'var(--space-4)', justifyItems: 'start' }}>
              <Heading as="h1" size="2xl" tone="navy">
                Something unexpected happened
              </Heading>
              <Text tone="muted">
                We encountered an issue rendering this view. Reloading the page or returning to the
                home section usually resolves it right away.
              </Text>
              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Button variant="primary" onClick={() => window.location.reload()}>
                  Reload page
                </Button>
                <Button
                  variant="secondary"
                  as="a"
                  href="#/"
                  onClick={() => this.setState({ hasError: false })}
                >
                  Return home
                </Button>
              </div>
            </div>
          </Container>
        </Section>
      );
    }

    return this.props.children;
  }
}
