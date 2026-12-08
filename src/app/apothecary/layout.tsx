import type { ReactNode } from "react";
import { Fraunces } from "next/font/google";
import "./apothecary.css";

const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "600", "700"],
  variable: "--font-apo-display",
  display: "swap",
});

export default function ApothecaryLayout({ children }: { children: ReactNode }) {
  return <div className={`${display.variable} apo-root`}>{children}</div>;
}
