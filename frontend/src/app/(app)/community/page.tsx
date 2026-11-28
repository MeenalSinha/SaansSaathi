import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/section-heading";
import { CommunityDashboard } from "@/features/community/community-dashboard";

export const metadata: Metadata = {
  title: "Community Air Intelligence & Collective Action — SaansSaathi",
  description:
    "Neighbourhood pollution source reporting, verified community air alerts, and collective clean air action across Delhi NCR.",
};

export const dynamic = "force-dynamic";

export default function CommunityPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        title="Community Air Intelligence"
        description="Neighbourhood pollution source reporting, verified community air alerts, and collective clean air action across Delhi NCR."
      />
      <CommunityDashboard />
    </div>
  );
}
