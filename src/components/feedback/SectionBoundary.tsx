"use client";

import { Component, type ReactNode } from "react";
import { unstable_rethrow, usePathname, useSearchParams } from "next/navigation";
import SectionError from "./SectionError";

type Props = { children: ReactNode; what?: string; resetKey: string };
type State = { error: unknown };

class Boundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    // redirect(), notFound() and friends are not failures: let Next.js handle them.
    unstable_rethrow(error);
    return { error };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  componentDidUpdate(prev: Props) {
    // Moving to another page or filter starts clean, like Next.js's own error pages.
    if (this.state.error !== null && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error !== null) {
      return <SectionError what={this.props.what} reset={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}

/**
 * Wrap a list (or a page body) so a failure shows an error card in its place while
 * the header, My space rail and bottom tabs stay usable. Place it inside a Suspense
 * boundary: it reads the search params, which Next.js only allows under Suspense.
 */
export default function SectionBoundary({
  children,
  what,
}: {
  children: ReactNode;
  what?: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return (
    <Boundary what={what} resetKey={`${pathname}?${search}`}>
      {children}
    </Boundary>
  );
}
