import Link from "next/link";

export const BRAND_LOGO_SRC =
  "https://static.readdy.ai/image/9488891b00282eb843a12fa42ac0ead8/4c907c13c74a4d0af1735d2d8908f02c.png";

type Size = "sm" | "md" | "lg";
type Tone = "navy" | "gold" | "light";

const markSizes: Record<Size, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

const wordSizes: Record<Size, string> = {
  sm: "text-lg",
  md: "text-xl",
  lg: "text-2xl",
};

const toneClasses: Record<Tone, string> = {
  navy: "text-[color:var(--lh-navy)]",
  gold: "text-[color:var(--lh-gold)]",
  light: "text-white",
};

export function BrandMark({
  size = "md",
  className = "",
}: {
  size?: Size;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-[color:var(--lh-navy-08)] ${markSizes[size]} ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="LetHub"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export default function BrandLogo({
  href = "/",
  size = "md",
  tone = "navy",
  showWordmark = true,
  className = "",
}: {
  href?: string;
  size?: Size;
  tone?: Tone;
  showWordmark?: boolean;
  className?: string;
}) {
  const content = (
    <>
      <BrandMark size={size} />
      {showWordmark && (
        <span
          className={`brand-wordmark leading-none whitespace-nowrap ${wordSizes[size]} ${toneClasses[tone]}`}
        >
          LetHub
        </span>
      )}
    </>
  );

  if (!href) {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        {content}
      </span>
    );
  }

  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 ${className}`}>
      {content}
    </Link>
  );
}