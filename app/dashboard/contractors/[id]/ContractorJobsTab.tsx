import type { ContractorQuoteLine } from "./contractorDetailModel";

export default function ContractorJobsTab({
  quotes,
  title,
  onlyClosed,
}: {
  quotes: ContractorQuoteLine[];
  title: string;
  onlyClosed?: boolean;
}) {
  const visible = onlyClosed
    ? quotes.filter((quote) => quote.status === "Completed" || quote.status === "Approved")
    : quotes;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-[#3A3F3A]">{title}</h3>
      {visible.length === 0 ? (
        <p className="text-sm text-[#94A3B8] py-4 text-center">No records available</p>
      ) : (
        visible.map((quote, index) => (
          <div
            key={`${quote.jobTitle}-${index}`}
            className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#D5D9D5]"
          >
            <div>
              <p className="text-sm font-medium text-[#3A3F3A]">{quote.jobTitle}</p>
              <p className="text-xs text-[#687068]">
                {quote.property} · {quote.date}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-[#C28A78]">£{quote.total.toLocaleString()}</span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#687068]">
                {quote.status}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}