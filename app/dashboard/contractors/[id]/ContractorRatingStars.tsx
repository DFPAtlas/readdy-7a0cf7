export default function ContractorRatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <i
          key={star}
          className={`ri-star-fill text-sm ${star <= Math.round(rating) ? "text-amber-400" : "text-[#D5D9D5]"}`}
        />
      ))}
    </div>
  );
}