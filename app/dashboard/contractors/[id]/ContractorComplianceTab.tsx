import type { ContractorDetailModel } from "./contractorDetailModel";

export default function ContractorComplianceTab({ contractor }: { contractor: ContractorDetailModel }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#3A3F3A]">Certifications</h3>
        {contractor.certifications.length === 0 ? (
          <p className="text-sm text-[#94A3B8] py-4">No certifications recorded</p>
        ) : (
          <div className="space-y-2">
            {contractor.certifications.map((cert, index) => (
              <div
                key={`${cert.name}-${index}`}
                className="flex items-start gap-3 p-3 bg-[#F8FAFC] rounded-lg border border-[#D5D9D5]"
              >
                <div className="w-10 h-10 bg-[#3B82F6]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <i className="ri-file-shield-line text-[#3B82F6] text-sm" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#3A3F3A]">{cert.name}</p>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        cert.status === "Valid"
                          ? "bg-[#10B981]/10 text-[#10B981]"
                          : "bg-[#F59E0B]/10 text-[#F59E0B]"
                      }`}
                    >
                      {cert.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#687068] mt-0.5">{cert.issuer}</p>
                  {cert.expiry && cert.expiry !== "—" && (
                    <p className="text-xs text-[#94A3B8] mt-0.5">Expires {cert.expiry}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#3A3F3A]">Insurance</h3>
        {contractor.insurance.length === 0 ? (
          <p className="text-sm text-[#94A3B8] py-4">No insurance records on file</p>
        ) : (
          <div className="space-y-2">
            {contractor.insurance.map((policy, index) => (
              <div
                key={`${policy.type}-${index}`}
                className="flex items-start gap-3 p-3 bg-[#F8FAFC] rounded-lg border border-[#D5D9D5]"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    policy.status === "Valid" ? "bg-[#10B981]/10" : "bg-[#F59E0B]/10"
                  }`}
                >
                  <i
                    className={`ri-shield-check-line text-sm ${
                      policy.status === "Valid" ? "text-[#10B981]" : "text-[#F59E0B]"
                    }`}
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#3A3F3A]">{policy.type}</p>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        policy.status === "Valid"
                          ? "bg-[#10B981]/10 text-[#10B981]"
                          : policy.status === "Expiring Soon"
                            ? "bg-[#F59E0B]/10 text-[#F59E0B]"
                            : policy.status === "Expired"
                              ? "bg-[#EF4444]/10 text-[#EF4444]"
                              : "bg-[#94A3B8]/10 text-[#94A3B8]"
                      }`}
                    >
                      {policy.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#687068] mt-0.5">
                    {policy.provider} · Cover: {policy.coverAmount}
                  </p>
                  {policy.expiry && policy.expiry !== "—" && (
                    <p className="text-xs text-[#94A3B8] mt-0.5">Expires {policy.expiry}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}