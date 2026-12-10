"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isDemoAccount } from "@/lib/demoMode";
import { loadContractorDetail, type ContractorDetailModel } from "./contractorDetailModel";
import ContractorDetailHeader from "./ContractorDetailHeader";
import ContractorOverviewTab from "./ContractorOverviewTab";
import ContractorJobsTab from "./ContractorJobsTab";
import ContractorComplianceTab from "./ContractorComplianceTab";
import ContractorPerformanceTab from "./ContractorPerformanceTab";
import ContractorReviewsTab from "./ContractorReviewsTab";

const TABS = [
  { id: "overview", label: "Overview", icon: "ri-dashboard-line" },
  { id: "jobs", label: "Jobs", icon: "ri-tools-line" },
  { id: "quotes", label: "Quotes", icon: "ri-file-list-3-line" },
  { id: "compliance", label: "Documents & Compliance", icon: "ri-shield-check-line" },
  { id: "performance", label: "Performance", icon: "ri-bar-chart-2-line" },
  { id: "reviews", label: "Reviews", icon: "ri-star-line" },
];

function StateMessage({
  icon,
  title,
  detail,
}: {
  icon: string;
  title: string;
  detail?: string;
}) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <div className="w-14 h-14 bg-[#F1F5F9] rounded-full flex items-center justify-center mx-auto mb-3">
          <i className={`${icon} text-[#94A3B8] text-2xl`} />
        </div>
        <p className="text-sm text-[#3A3F3A] font-medium">{title}</p>
        {detail && <p className="text-xs text-[#94A3B8] mt-1">{detail}</p>}
        <Link
          href="/dashboard/contractors"
          className="mt-3 inline-block text-sm text-[#C28A78] font-medium hover:underline"
        >
          Back to Contractors
        </Link>
      </div>
    </div>
  );
}

export default function ContractorDetail({ contractorId }: { contractorId: string }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [contractor, setContractor] = useState<ContractorDetailModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    loadContractorDetail(contractorId, isDemoAccount())
      .then((model) => {
        if (!active) return;
        setContractor(model);
      })
      .catch(() => {
        if (!active) return;
        setContractor(null);
        setFailed(true);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contractorId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#C28A78] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#94A3B8]">Loading contractor...</p>
        </div>
      </div>
    );
  }

  if (!contractor) {
    return (
      <StateMessage
        icon={failed ? "ri-error-warning-line" : "ri-user-unfollow-line"}
        title={failed ? "Unable to load this contractor" : "Contractor not found"}
        detail={
          failed
            ? "The record could not be retrieved. Refresh to try again."
            : "This contractor is not available to your account or the link is out of date."
        }
      />
    );
  }

  const expiredDocs = contractor.insurance.filter(
    (policy) => policy.status === "Expired" || policy.status === "Expiring Soon"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-[#687068]">
        <Link href="/dashboard/contractors" className="hover:text-[#C28A78] transition-colors">
          Contractors
        </Link>
        <i className="ri-arrow-right-s-line text-xs" />
        <span className="text-[#3A3F3A] font-medium">{contractor.name}</span>
      </div>

      <ContractorDetailHeader contractor={contractor} />

      {expiredDocs > 0 && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <i className="ri-alert-line text-[#EF4444] text-sm" />
            <span className="text-sm font-semibold text-[#991B1B]">Attention Required</span>
          </div>
          <p className="text-sm text-[#B91C1C]">
            {expiredDocs} insurance document{expiredDocs > 1 ? "s" : ""} expiring or expired.{" "}
            <button onClick={() => setActiveTab("compliance")} className="underline font-medium">
              Review documents
            </button>
          </p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#D5D9D5] overflow-hidden">
        <div className="flex items-center gap-1 px-2 py-2 border-b border-[#D5D9D5] overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id ? "bg-[#C28A78] text-white" : "text-[#687068] hover:bg-[#F1F5F9]"
              }`}
            >
              <i className={`${tab.icon} text-sm`} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === "overview" && <ContractorOverviewTab contractor={contractor} />}
          {activeTab === "jobs" && (
            <ContractorJobsTab quotes={contractor.quotes} title="Recent Jobs" onlyClosed />
          )}
          {activeTab === "quotes" && <ContractorJobsTab quotes={contractor.quotes} title="Recent Quotes" />}
          {activeTab === "compliance" && <ContractorComplianceTab contractor={contractor} />}
          {activeTab === "performance" && <ContractorPerformanceTab contractor={contractor} />}
          {activeTab === "reviews" && <ContractorReviewsTab reviews={contractor.reviews} />}
        </div>
      </div>
    </div>
  );
}