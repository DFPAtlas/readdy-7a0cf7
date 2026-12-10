import { supabase } from "@/lib/supabaseClient";
import { isExpired, isExpiringSoon } from "@/lib/contractorSystem";
import { marketplaceContractors, type MarketplaceContractor } from "../ContractorMarketplaceData";

export interface ContractorCertification {
  name: string;
  issuer: string;
  expiry: string;
  status: string;
}

export interface ContractorInsurance {
  type: string;
  provider: string;
  coverAmount: string;
  expiry: string;
  status: string;
}

export interface ContractorReview {
  name: string;
  date: string;
  rating: number;
  text: string;
  property: string;
  jobType: string;
}

export interface ContractorQuoteLine {
  jobTitle: string;
  property: string;
  total: number;
  date: string;
  status: string;
}

export interface ContractorRevenuePoint {
  month: string;
  revenue: number;
}

export interface ContractorDetailModel {
  id: string;
  name: string;
  trade: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  bio: string;
  notes: string;
  statusKey: string;
  rating: number | null;
  totalJobs: number;
  completedJobs: number;
  activeJobs: number;
  onTimeRate: number | null;
  responseTimeHours: number | null;
  avgQuoteAmount: number | null;
  insuranceExpiry: string | null;
  publicLiability: string | null;
  gasSafe: string | null;
  niceic: string | null;
  memberSince: string | null;
  serviceAreas: string[];
  categories: string[];
  certifications: ContractorCertification[];
  insurance: ContractorInsurance[];
  reviews: ContractorReview[];
  quotes: ContractorQuoteLine[];
  revenue: ContractorRevenuePoint[];
  source: "demo" | "live";
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatMonth(value?: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function insuranceStatus(expiry: string | null): string {
  if (!expiry || expiry === "—") return "On file";
  if (isExpired(expiry)) return "Expired";
  if (isExpiringSoon(expiry)) return "Expiring Soon";
  return "Valid";
}

export function findDemoContractor(id: string): MarketplaceContractor | undefined {
  return marketplaceContractors.find((c) => c.id === id);
}

function demoModel(contractor: MarketplaceContractor): ContractorDetailModel {
  const totalJobs = contractor.totalJobs;
  const completedJobs = contractor.completedJobs;
  const primaryInsurance = contractor.insurance[0];

  return {
    id: contractor.id,
    name: contractor.name,
    trade: contractor.trade,
    contactName: contractor.name,
    email: contractor.email,
    phone: contractor.phone,
    address: "",
    bio: contractor.bio,
    notes: "",
    statusKey:
      contractor.status === "Active" ? "active" : contractor.status === "Inactive" ? "suspended" : "under_review",
    rating: contractor.rating,
    totalJobs,
    completedJobs,
    activeJobs: Math.max(0, totalJobs - completedJobs),
    onTimeRate: contractor.onTimeRate,
    responseTimeHours: contractor.responseTimeHours,
    avgQuoteAmount: contractor.avgQuoteAmount,
    insuranceExpiry: primaryInsurance?.expiry ?? null,
    publicLiability: primaryInsurance?.coverAmount ?? null,
    gasSafe: null,
    niceic: null,
    memberSince: contractor.memberSince,
    serviceAreas: contractor.serviceAreas,
    categories: contractor.categories,
    certifications: contractor.certifications.map((cert) => ({
      name: cert.name,
      issuer: cert.issuer,
      expiry: cert.expiry,
      status: cert.status,
    })),
    insurance: contractor.insurance.map((policy) => ({
      type: policy.type,
      provider: policy.provider,
      coverAmount: policy.coverAmount,
      expiry: policy.expiry,
      status: policy.status,
    })),
    reviews: contractor.reviews,
    quotes: contractor.recentQuotes.map((quote) => ({
      jobTitle: quote.jobTitle,
      property: quote.property,
      total: quote.total,
      date: quote.date,
      status: quote.status,
    })),
    revenue: contractor.monthlyRevenue.map((point) => ({ month: point.month, revenue: point.revenue })),
    source: "demo",
  };
}

interface LiveProfileRow {
  id: string;
  business_name: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  trade: string | null;
  status: string | null;
  insurance_expiry: string | null;
  gas_safe_reg_number: string | null;
  niceic_reg_number: string | null;
  napit_reg_number: string | null;
  rating: number | null;
  completed_jobs: number | null;
  address: string | null;
  public_liability_amount: string | null;
  notes: string | null;
  created_at: string | null;
}

interface LivePerformanceRow {
  id: string;
  contractor_id: string | null;
  business_name: string | null;
  trade: string | null;
  jobs_completed: number | null;
  total_jobs: number | null;
  rating: number | null;
  on_time_rate: number | null;
  average_response_hours: number | null;
  review_count: number | null;
}

function liveStatusKey(status: string | null | undefined): string {
  const value = (status || "").toLowerCase();
  if (value === "active") return "active";
  if (value === "inactive" || value === "suspended") return "suspended";
  return "under_review";
}

function liveModel(profile: LiveProfileRow | null, performance: LivePerformanceRow | null): ContractorDetailModel {
  const totalJobs = toNumber(performance?.total_jobs) ?? 0;
  const completedJobs = toNumber(performance?.jobs_completed) ?? toNumber(profile?.completed_jobs) ?? 0;
  const insuranceExpiry = formatDate(profile?.insurance_expiry);
  const certifications: ContractorCertification[] = [];
  const insurance: ContractorInsurance[] = [];

  if (profile?.gas_safe_reg_number) {
    certifications.push({
      name: "Gas Safe Register",
      issuer: `Registration ${profile.gas_safe_reg_number}`,
      expiry: "—",
      status: "On file",
    });
  }
  if (profile?.niceic_reg_number) {
    certifications.push({
      name: "NICEIC Registration",
      issuer: `Registration ${profile.niceic_reg_number}`,
      expiry: "—",
      status: "On file",
    });
  }
  if (profile?.napit_reg_number) {
    certifications.push({
      name: "NAPIT Registration",
      issuer: `Registration ${profile.napit_reg_number}`,
      expiry: "—",
      status: "On file",
    });
  }
  if (profile?.public_liability_amount || insuranceExpiry) {
    insurance.push({
      type: "Public Liability",
      provider: "Recorded on file",
      coverAmount: profile?.public_liability_amount || "—",
      expiry: insuranceExpiry || "—",
      status: insuranceStatus(insuranceExpiry),
    });
  }

  const trade = profile?.trade || performance?.trade || "General";

  return {
    id: profile?.id || performance?.contractor_id || performance?.id || "",
    name: profile?.business_name || performance?.business_name || "Contractor",
    trade,
    contactName: profile?.contact_name || "—",
    email: profile?.email || "—",
    phone: profile?.phone || "—",
    address: profile?.address || "",
    bio: "",
    notes: profile?.notes || "",
    statusKey: liveStatusKey(profile?.status),
    rating: toNumber(performance?.rating) ?? toNumber(profile?.rating),
    totalJobs,
    completedJobs,
    activeJobs: Math.max(0, totalJobs - completedJobs),
    onTimeRate: toNumber(performance?.on_time_rate),
    responseTimeHours: toNumber(performance?.average_response_hours),
    avgQuoteAmount: null,
    insuranceExpiry,
    publicLiability: profile?.public_liability_amount || null,
    gasSafe: profile?.gas_safe_reg_number || null,
    niceic: profile?.niceic_reg_number || profile?.napit_reg_number || null,
    memberSince: formatMonth(profile?.created_at),
    serviceAreas: [],
    categories: [trade],
    certifications,
    insurance,
    reviews: [],
    quotes: [],
    revenue: [],
    source: "live",
  };
}

async function loadLiveProfile(profileId: string): Promise<LiveProfileRow | null> {
  const { data } = await supabase.from("contractor_profiles").select("*").eq("id", profileId).maybeSingle();
  return (data as LiveProfileRow | null) || null;
}

async function loadPerformanceForContractor(contractorId: string): Promise<LivePerformanceRow | null> {
  const { data } = await supabase
    .from("contractor_performance")
    .select("*")
    .eq("contractor_id", contractorId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as LivePerformanceRow | null) || null;
}

async function loadPerformanceById(performanceId: string): Promise<LivePerformanceRow | null> {
  const { data } = await supabase
    .from("contractor_performance")
    .select("*")
    .eq("id", performanceId)
    .maybeSingle();
  return (data as LivePerformanceRow | null) || null;
}

export async function loadContractorDetail(
  id: string,
  isDemo: boolean
): Promise<ContractorDetailModel | null> {
  if (isDemo) {
    const demo = findDemoContractor(id);
    return demo ? demoModel(demo) : null;
  }

  if (!UUID_PATTERN.test(id)) return null;

  const directProfile = await loadLiveProfile(id);
  if (directProfile) {
    const performance = await loadPerformanceForContractor(directProfile.id);
    return liveModel(directProfile, performance);
  }

  const performanceById = await loadPerformanceById(id);
  if (!performanceById) return null;

  const linkedProfile = performanceById.contractor_id
    ? await loadLiveProfile(performanceById.contractor_id)
    : null;

  return liveModel(linkedProfile, performanceById);
}