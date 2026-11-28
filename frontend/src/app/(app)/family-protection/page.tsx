import type { Metadata } from "next";
import { FamilyProtectionView } from "@/features/family-protection/family-protection-view";

export const metadata: Metadata = {
  title: "Family Protection Intelligence — SaansSaathi",
  description:
    "Tailored, demographic-specific air pollution precautions for children, older adults, and family households with zero child profiling.",
};

export const dynamic = "force-dynamic";

export default function FamilyProtectionPage() {
  return <FamilyProtectionView />;
}
