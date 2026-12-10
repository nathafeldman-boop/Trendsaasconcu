import type { Metadata } from "next";
import { BusinessWheel } from "@/components/simulation/business-wheel";

export const metadata: Metadata = {
  title: "SaaSFounder.fr",
  robots: { index: false, follow: false },
};

export default function WheelPage() {
  return <BusinessWheel />;
}
