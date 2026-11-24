"use client";

import { Component, type ReactNode } from "react";
import { unstable_rethrow, usePathname, useSearchParams } from "next/navigation";
import SectionError from "./SectionError";

type Props = { children: ReactNode; what?: string; resetKey: string };
type State = { error: unknown };

class Boundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    unstable_rethrow(error);
    return { error };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  componentDidUpdate(prev: Props) {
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
