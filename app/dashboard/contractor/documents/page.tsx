"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { isDemoAccount } from "@/lib/demoMode";
import { contractorDocs } from "./ContractorData";

export default function ContractorDocumentsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [isDemo, setIsDemo] = useState<boolean | null>(null);

  useEffect(() => {
    setIsDemo(isDemoAccount());
  }, []);

  const typeCounts = {
    All: contractorDocs.length,
    Insurance: contractorDocs.filter((d) => d.type === "Insurance").length,
    Certification: contractorDocs.filter((d) => d.type === "Certification").length,
    "Completion Photo": contractorDocs.filter((d) => d.type === "Completion Photo").length,
    Invoice: contractorDocs.filter((d) => d.type === "Invoice").length,
  };

  if (isDemo === null) {
    return (
      <DashboardShell>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center">
          <div className="w-8 h-8 border-2 border-[#C28A78] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-[#687068]">Loading page...</p>
        </div>
      </DashboardShell>
    );
  }

  if (!isDemo) {
    return (
      <DashboardShell>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#3A3F3A]">My Documents</h1>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 max-w-2xl">
            <div className="w-12 h-12 bg-[#F1F5F9] rounded-full flex items-center justify-center mb-4">
              <i className="ri-file-text-line text-[#94A3B8] text-xl"></i>
            </div>
            <h2 className="text-lg font-semibold text-[#3A3F3A]">Contractor documents aren&rsquo;t available on this page yet.</h2>
            <p className="text-sm text-[#687068] mt-2 leading-6">
              This page cannot display or upload real contractor documents at the moment. Nothing on this page reflects your
              account records.
            </p>
            <Link
              href="/dashboard/contractor"
              className="inline-flex items-center gap-2 mt-5 px-4 py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#3A3F3A] hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
            >
              <i className="ri-arrow-left-line"></i>
              Back to contractor dashboard
            </Link>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const filteredDocs = contractorDocs.filter((d) => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "All" || d.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#3A3F3A]">My Documents</h1>
          <p className="text-sm text-[#687068] mt-1">Sample document list for demonstration purposes only</p>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-3">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
            <i className="ri-information-line text-[#B45309]"></i>
          </div>
          <div>
            <p className="text-sm font-medium text-[#B45309]">Sample contractor documents (demo only)</p>
            <p className="text-xs text-[#92400E] mt-1">
              These records are examples. No files can be viewed, downloaded, deleted or uploaded from this page.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-[#E2E8F0] rounded-lg bg-white">
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-search-line text-[#94A3B8] text-sm"></i>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="flex-1 text-sm text-[#3A3F3A] placeholder:text-[#94A3B8] outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {["All", "Insurance", "Certification", "Completion Photo", "Invoice"].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`text-xs font-medium px-3 py-2 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  typeFilter === type ? "bg-[#C28A78] text-white" : "bg-[#F1F5F9] text-[#687068] hover:bg-[#E2E8F0]"
                }`}
              >
                {type} ({typeCounts[type as keyof typeof typeCounts]})
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <div key={doc.id} className="bg-white rounded-xl border border-[#E2E8F0] p-4 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 ${doc.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <i className={`${doc.icon} text-white text-lg`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[#3A3F3A] truncate">{doc.name}</p>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                      doc.status === "Valid" ? "bg-[#10B981]/10 text-[#10B981]" : "bg-[#F59E0B]/10 text-[#F59E0B]"
                    }`}>{doc.status}</span>
                  </div>
                  <p className="text-xs text-[#687068] mt-0.5">{doc.type} · {doc.date} · {doc.size}</p>
                  {doc.expiry && (
                    <p className="text-xs text-[#94A3B8] mt-0.5">Expires {doc.expiry}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filteredDocs.length === 0 && (
            <div className="col-span-full bg-white rounded-xl border border-[#E2E8F0] p-8 text-center">
              <div className="w-12 h-12 bg-[#F1F5F9] rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="ri-folder-line text-[#94A3B8] text-xl"></i>
              </div>
              <p className="text-sm text-[#94A3B8]">No sample documents match your filters</p>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}