import { CONTRACTOR_STATUS, getStatusConfig } from "@/lib/contractorSystem";
import type { ContractorDetailModel } from "./contractorDetailModel";

export default function ContractorDetailHeader({ contractor }: { contractor: ContractorDetailModel }) {
  const statusCfg = getStatusConfig(contractor.statusKey, CONTRACTOR_STATUS);

  return (
    <div className="bg-white rounded-xl border border-[#D5D9D5] overflow-hidden">
      <div className="h-32 bg-gradient-to-r from-[#C28A78] to-[#D4A85C]" />
      <div className="px-6 pb-5 relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12">
          <div className="w-20 h-20 rounded-xl border-4 border-white bg-[#F1F5F9] flex items-center justify-center shadow-lg flex-shrink-0">
            <i className="ri-user-3-line text-[#94A3B8] text-3xl" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-[#3A3F3A]">{contractor.name}</h2>
            <p className="text-sm text-[#687068]">
              {contractor.trade}
              {contractor.memberSince ? ` · Member since ${contractor.memberSince}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusCfg.bg} ${statusCfg.color}`}>
                <i className={`${statusCfg.icon} mr-1 text-[10px]`} />
                {statusCfg.label}
              </span>
              {contractor.categories.slice(0, 3).map((category) => (
                <span key={category} className="text-xs text-[#C28A78] bg-[#C28A78]/10 px-2 py-0.5 rounded-full">
                  {category}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 flex-shrink-0">
            <div className="text-center">
              <div className="flex items-center gap-1">
                <i className="ri-star-fill text-amber-400 text-sm" />
                <span className="text-lg font-bold text-[#3A3F3A]">
                  {contractor.rating === null ? "—" : contractor.rating}
                </span>
              </div>
              <p className="text-xs text-[#687068]">Rating</p>
            </div>
            <div className="w-px h-8 bg-[#D5D9D5]" />
            <div className="text-center">
              <p className="text-lg font-bold text-[#3A3F3A]">{contractor.completedJobs}</p>
              <p className="text-xs text-[#687068]">Completed</p>
            </div>
            <div className="w-px h-8 bg-[#D5D9D5]" />
            <div className="text-center">
              <p className="text-lg font-bold text-[#3A3F3A]">{contractor.totalJobs}</p>
              <p className="text-xs text-[#687068]">Total</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}