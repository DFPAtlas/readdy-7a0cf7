import ContractorRatingStars from "./ContractorRatingStars";
import type { ContractorReview } from "./contractorDetailModel";

export default function ContractorReviewsTab({ reviews }: { reviews: ContractorReview[] }) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-[#3A3F3A]">Reviews ({reviews.length})</h3>
      {reviews.length === 0 ? (
        <p className="text-sm text-[#94A3B8] py-4 text-center">No reviews recorded for this contractor</p>
      ) : (
        reviews.map((review, index) => (
          <div
            key={`${review.name}-${index}`}
            className="flex items-start gap-4 p-3 bg-[#F8FAFC] rounded-lg border border-[#D5D9D5]"
          >
            <div className="w-10 h-10 rounded-full bg-[#C28A78] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
              {review.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#3A3F3A]">{review.name}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {review.property} · {review.jobType}
                  </p>
                </div>
                <div className="text-right">
                  <ContractorRatingStars rating={review.rating} />
                  <p className="text-xs text-[#94A3B8] mt-0.5">{review.date}</p>
                </div>
              </div>
              <p className="text-sm text-[#3A3F3A] leading-relaxed mt-2">{review.text}</p>
            </div>
          </div>
        ))
      )}
    </div>
  );
}