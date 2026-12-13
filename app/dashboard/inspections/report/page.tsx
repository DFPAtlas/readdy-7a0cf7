"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import InspectionReportView from "./InspectionReportView";

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="w-8 h-8 border-2 border-[#C28A78] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

function ReportRoute() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  if (!id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6">
        <div className="bg-white rounded-2xl shadow-sm p-6 max-w-sm text-center">
          <p className="text-sm text-[#3A3F3A]">Choose an inspection to view its report.</p>
          <Link
            href="/dashboard/inspections"
            className="inline-block mt-4 px-4 py-2.5 text-sm font-medium text-[#687068] border border-[#E2E8F0] rounded-xl"
          >
            Back to inspections
          </Link>
        </div>
      </div>
    );
  }

  return <InspectionReportView inspectionId={id} />;
}

export default function InspectionReportPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ReportRoute />
    </Suspense>
  );
}