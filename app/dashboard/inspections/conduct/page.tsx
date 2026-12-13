"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ConductInspectionView from "./ConductInspectionView";

function Loading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#C28A78] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

function ConductRoute() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  if (!id) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-sm p-6 max-w-sm text-center">
          <i className="ri-clipboard-line text-[#94A3B8] text-3xl"></i>
          <p className="text-sm text-[#3A3F3A] mt-3">Choose an inspection to carry out.</p>
          <Link
            href="/dashboard/inspections"
            className="inline-block mt-5 px-4 py-2.5 text-sm font-medium bg-[#C28A78] text-white rounded-xl"
          >
            Back to inspections
          </Link>
        </div>
      </div>
    );
  }

  return <ConductInspectionView inspectionId={id} />;
}

export default function ConductInspectionPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ConductRoute />
    </Suspense>
  );
}