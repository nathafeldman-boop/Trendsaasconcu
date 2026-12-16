import type { Metadata } from "next";
import { BusinessWheel, RICH_GIFTS } from "@/components/simulation/business-wheel";

export const metadata: Metadata = {
  title: "SaaSFounder.fr",
  robots: { index: false, follow: false },
};

// The Christmas wheel for the creators' videos: rich people's gifts, lands on one at random.
export default function ChristmasWheelPage() {
  return <BusinessWheel items={RICH_GIFTS} target={null} />;
}
