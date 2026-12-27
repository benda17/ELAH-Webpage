import type { CSSProperties, ReactNode } from "react";
import SpotlightCard from "./reactbits/SpotlightCard";

// React Bits' spotlight card on the site's theme variables, so it follows light and dark.
export default function Spot({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <SpotlightCard
      className={className}
      spotlightColor="var(--brand)"
      intensity={0.2}
      spotlightSize={320}
      style={
        {
          "--spotlight-card-surface": "var(--panel)",
          "--spotlight-card-border": "var(--line)",
          "--spotlight-card-shadow": "var(--shadow)",
        } as CSSProperties
      }
    >
      {children}
    </SpotlightCard>
  );
}
