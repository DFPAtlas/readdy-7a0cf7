import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ContractorDetailModel } from "./contractorDetailModel";

export default function ContractorPerformanceTab({ contractor }: { contractor: ContractorDetailModel }) {
  const completionRate =
    contractor.totalJobs > 0 ? `${Math.round((contractor.completedJobs / contractor.totalJobs) * 100)}%` : "—";

  const stats = [
    {
      label: "Response Time",
      value: contractor.responseTimeHours === null ? "—" : `${contractor.responseTimeHours}h`,
      icon: "ri-time-line",
      color: "#3B82F6",
    },
    {
      label: "On-Time Rate",
      value: contractor.onTimeRate === null ? "—" : `${Math.round(contractor.onTimeRate)}%`,
      icon: "ri-timer-line",
      color: "#10B981",
    },
    { label: "Completion Rate", value: completionRate, icon: "ri-check-double-line", color: "#8B5CF6" },
    {
      label: "Avg Quote",
      value: contractor.avgQuoteAmount === null ? "—" : `£${contractor.avgQuoteAmount}`,
      icon: "ri-money-pound-circle-line",
      color: "#F59E0B",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-[#F8FAFC] rounded-lg p-3 border border-[#D5D9D5] text-center">
            <div
              className="w-8 h-8 mx-auto rounded-lg flex items-center justify-center mb-1.5"
              style={{ backgroundColor: `${stat.color}15` }}
            >
              <i className={`${stat.icon} text-sm`} style={{ color: stat.color }} />
            </div>
            <p className="text-lg font-bold text-[#3A3F3A]">{stat.value}</p>
            <p className="text-xs text-[#94A3B8]">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="bg-[#F8FAFC] rounded-lg p-4 border border-[#D5D9D5]">
        <h3 className="text-sm font-semibold text-[#3A3F3A] mb-3">Revenue This Year</h3>
        {contractor.revenue.length === 0 ? (
          <p className="text-sm text-[#94A3B8] py-8 text-center">No revenue history recorded</p>
        ) : (
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={contractor.revenue}>
                <defs>
                  <linearGradient id="contractorRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C28A78" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#C28A78" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#687068" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: "#687068" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `£${value}`}
                />
                <Tooltip
                  formatter={(value: any) => [`£${value}`, "Revenue"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #D5D9D5", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#C28A78" strokeWidth={2} fill="url(#contractorRevGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}