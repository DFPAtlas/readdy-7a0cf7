import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

export default function Footer() {
  return (
    <footer className="w-full bg-[color:var(--lh-deep)] text-white py-16 px-6 lg:px-12">
      <div className="w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          <div className="lg:col-span-1">
            <BrandLogo href="/" size="md" tone="gold" showWordmark={false} className="mb-4" />
            <p className="text-sm text-[color:var(--lh-white-70)] leading-relaxed mb-4">
              The complete cloud-based property management platform for UK estate agents, letting agents, and property managers.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-[color:var(--lh-champagne)]">Product</h4>
            <div className="flex flex-col gap-3">
              <Link href="/features" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Features</Link>
              <Link href="/pricing" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Pricing</Link>
              <Link href="/integrations" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Integrations</Link>
              <Link href="/security" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Security</Link>
              <Link href="/property-health-index" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Property Health Index</Link>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-[color:var(--lh-champagne)]">Resources</h4>
            <div className="flex flex-col gap-3">
              <Link href="/help" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Help Centre</Link>
              <Link href="/blog" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Blog</Link>
              <Link href="/demo" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">View Demo</Link>
              <Link href="/book-demo" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Book a Demo</Link>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-[color:var(--lh-champagne)]">Company</h4>
            <div className="flex flex-col gap-3">
              <Link href="/about" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">About</Link>
              <Link href="/partners" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Partners</Link>
              <Link href="/careers" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Careers</Link>
              <Link href="/press" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Press</Link>
              <Link href="/contact" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Contact</Link>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-[color:var(--lh-champagne)]">Portals</h4>
            <div className="flex flex-col gap-3">
              <Link href="/login" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Agency Sign In</Link>
              <Link href="/tenant/login" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Tenant Portal</Link>
              <Link href="/owner/login" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Owner Portal</Link>
              <Link href="/contractor/login" className="text-sm text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Contractor Portal</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[color:var(--lh-white-12)] pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[color:var(--lh-white-60)]">
            &copy; {new Date().getFullYear()} LetHub. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link href="/privacy" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Privacy</Link>
            <Link href="/terms" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Terms</Link>
            <Link href="/subscription-terms" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Subscriptions</Link>
            <Link href="/dpa" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Data processing</Link>
            <Link href="/acceptable-use" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Acceptable use</Link>
            <Link href="/cookies" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Cookies</Link>
            <Link href="/gdpr" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">GDPR</Link>
            <Link href="/accessibility" className="text-xs text-[color:var(--lh-white-70)] hover:text-[color:var(--lh-gold)] transition-colors">Accessibility</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}