import type { ReactNode } from "react";
import { Fraunces, Source_Serif_4 } from "next/font/google";
import "./apothecary.css";

const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["500", "600", "700"],
  variable: "--font-apo-display",
  display: "swap",
});

const serif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "600", "700"],
  variable: "--font-apo-serif",
  display: "swap",
});

export default function ApothecaryLayout({ children }: { children: ReactNode }) {
  return <div className={`${display.variable} ${serif.variable} apo-root`}>{children}</div>;
}
