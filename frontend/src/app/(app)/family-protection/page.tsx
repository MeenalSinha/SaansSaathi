import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/section-heading";
import { FamilyProtectionView } from "@/features/family-protection/family-protection-view";

export const metadata: Metadata = {
  title: "Family Protection Intelligence — SaansSaathi",
  description:
    "Tailored, demographic-specific air pollution precautions for children, older adults, and family households with zero child profiling.",
};

export const dynamic = "force-dynamic";

export default function FamilyProtectionPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        title="Family Protection Intelligence"
        description="Tailored, demographic-specific air pollution precautions for children, older adults, and family households with zero child profiling."
      />
      <FamilyProtectionView />
    </div>
  );
}
