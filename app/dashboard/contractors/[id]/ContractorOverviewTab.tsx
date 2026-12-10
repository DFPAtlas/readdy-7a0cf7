import type { ContractorDetailModel } from "./contractorDetailModel";

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-[#F8FAFC] rounded-lg p-3 border border-[#D5D9D5]">
      <p className="text-xs text-[#94A3B8]">{label}</p>
      <p className={`text-lg font-bold ${tone || "text-[#3A3F3A]"}`}>{value}</p>
    </div>
  );
}

export default function ContractorOverviewTab({ contractor }: { contractor: ContractorDetailModel }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#3A3F3A]">Contact</h3>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <i className="ri-user-line text-[#94A3B8] text-xs" />
            <span className="text-[#3A3F3A]">{contractor.contactName}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <i className="ri-mail-line text-[#94A3B8] text-xs" />
            <span className="text-[#3A3F3A]">{contractor.email}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <i className="ri-phone-line text-[#94A3B8] text-xs" />
            <span className="text-[#3A3F3A]">{contractor.phone}</span>
          </div>
          {contractor.address && (
            <div className="flex items-center gap-2 text-sm">
              <i className="ri-map-pin-line text-[#94A3B8] text-xs" />
              <span className="text-[#3A3F3A]">{contractor.address}</span>
            </div>
          )}
          {contractor.gasSafe && (
            <div className="flex items-center gap-2 text-sm">
              <i className="ri-fire-line text-[#94A3B8] text-xs" />
              <span className="text-[#3A3F3A]">Gas Safe: {contractor.gasSafe}</span>
            </div>
          )}
          {contractor.niceic && (
            <div className="flex items-center gap-2 text-sm">
              <i className="ri-flashlight-line text-[#94A3B8] text-xs" />
              <span className="text-[#3A3F3A]">Electrical registration: {contractor.niceic}</span>
            </div>
          )}
        </div>
        {contractor.serviceAreas.length > 0 && (
          <div>
            <p className="text-xs text-[#94A3B8] mb-1">Service Areas</p>
            <div className="flex flex-wrap gap-1">
              {contractor.serviceAreas.map((area) => (
                <span key={area} className="text-xs text-[#C28A78] bg-[#C28A78]/10 px-2 py-0.5 rounded-full">
                  {area}
                </span>
              ))}
            </div>
          </div>
        )}
        {contractor.bio && (
          <div>
            <p className="text-xs text-[#94A3B8] mb-1">Bio</p>
            <p className="text-sm text-[#3A3F3A] leading-relaxed">{contractor.bio}</p>
          </div>
        )}
        {contractor.notes && (
          <div>
            <p className="text-xs text-[#94A3B8] mb-1">Internal Notes</p>
            <p className="text-sm text-[#687068] bg-[#FBF9F4] rounded-lg p-3">{contractor.notes}</p>
          </div>
        )}
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#3A3F3A]">Workload</h3>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Active Jobs" value={String(contractor.activeJobs)} />
          <Stat
            label="Completed"
            value={String(contractor.completedJobs)}
            tone="text-[#10B981]"
          />
          <Stat
            label="Response Time"
            value={contractor.responseTimeHours === null ? "—" : `${contractor.responseTimeHours}h`}
          />
          <Stat
            label="On-Time Rate"
            value={contractor.onTimeRate === null ? "—" : `${Math.round(contractor.onTimeRate)}%`}
          />
        </div>
        {contractor.insuranceExpiry && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#3A3F3A] mt-4">Insurance</h3>
            <p className="text-sm text-[#687068]">Expires {contractor.insuranceExpiry}</p>
            {contractor.publicLiability && (
              <p className="text-sm text-[#687068]">Public liability: {contractor.publicLiability}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}