import type { ReactNode } from "react";
import "./apothecary.css";

export default function ApothecaryLayout({ children }: { children: ReactNode }) {
  return <div className="apo-root">{children}</div>;
}
