import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { LaunchSimulation } from "@/components/simulation/launch-simulation";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-sim" });

export const metadata: Metadata = {
  title: "SaaSFounder",
  robots: { index: false, follow: false },
};

/** The simulation to film on a computer. Opened from the admin menu. */
export default function LancerPage() {
  return (
    <div className={bricolage.variable}>
      <LaunchSimulation />
    </div>
  );
}
