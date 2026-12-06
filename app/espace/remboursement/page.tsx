import type { Metadata } from "next";
import { RefundForm } from "@/components/espace/refund-form";

export const metadata: Metadata = {
  title: "Garantie 48 h — SaaSFounder",
};

export default function RemboursementPage() {
  return <RefundForm />;
}
