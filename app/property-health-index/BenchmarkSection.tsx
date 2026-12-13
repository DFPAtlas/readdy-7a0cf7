"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"

type TierKey = "excellent" | "good" | "attention_needed" | "high_risk"
type DimensionKey = "compliance" | "maintenance" | "tenancy" | "inspection"

interface BenchmarkRow {
  health_level: string | null
  overall_score: number | null
  compliance_score: number | null
  maintenance_score: number | null
  tenancy_score: number | null
  inspection_score: number | null
}

export interface TierSummary {
  tier: TierKey
  recordCount: number
  averageScore: number
  dimensions: Record<DimensionKey, number | null>
}

export interface BenchmarkSummary {
  recordCount: number
  highestTierAverage: number | null
  tiers: TierSummary[]
}

const TIERS: TierKey[] = ["excellent", "good", "attention_needed", "high_risk"]

const DIMENSIONS: { key: DimensionKey; label: string; color: string }[] = [
  { key: "compliance", label: "Compliance", color: "#10B981" },
  { key: "maintenance", label: "Maintenance", color: "#3B82F6" },
  { key: "tenancy", label: "Tenancy", color: "#8B5CF6" },
  { key: "inspection", label: "Inspection", color: "#F59E0B" },
]

const TIER_FIELDS: Record<DimensionKey, keyof BenchmarkRow> = {
  compliance: "compliance_score",
  maintenance: "maintenance_score",
  tenancy: "tenancy_score",
  inspection: "inspection_score",
}

const LEVEL_COLORS: Record<TierKey, string> = {
  excellent: "#10B981",
  good: "#3B82F6",
  attention_needed: "#F59E0B",
  high_risk: "#EF4444",
}

const LEVEL_LABELS: Record<TierKey, string> = {
  excellent: "Excellent (85–100)",
  good: "Good (70–84)",
  attention_needed: "Needs Attention (50–69)",
  high_risk: "High Risk (0–49)",
}

const LEVEL_ICONS: Record<TierKey, string> = {
  excellent: "ri-star-fill",
  good: "ri-thumb-up-fill",
  attention_needed: "ri-error-warning-fill",
  high_risk: "ri-alert-fill",
}

const isUsableScore = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100

const isTier = (value: unknown): value is TierKey =>
  typeof value === "string" && TIERS.includes(value as TierKey)

const mean = (values: number[]): number | null =>
  values.length === 0
    ? null
    : Math.round(values.reduce((total, value) => total + value, 0) / values.length)

export function summariseBenchmarks(rows: BenchmarkRow[] | null | undefined): BenchmarkSummary {
  const buckets = new Map<TierKey, { scores: number[]; dimensionValues: Record<DimensionKey, number[]> }>()

  const list = Array.isArray(rows) ? rows : []
  list.forEach((row) => {
    if (!row || !isTier(row.health_level) || !isUsableScore(row.overall_score)) return
    const tier = row.health_level
    const bucket =
      buckets.get(tier) ??
      {
        scores: [],
        dimensionValues: { compliance: [], maintenance: [], tenancy: [], inspection: [] },
      }
    if (!buckets.has(tier)) buckets.set(tier, bucket)
    bucket.scores.push(row.overall_score)
    DIMENSIONS.forEach((dimension) => {
      const value = row[TIER_FIELDS[dimension.key]]
      if (isUsableScore(value)) bucket.dimensionValues[dimension.key].push(value)
    })
  })

  const tiers: TierSummary[] = []
  buckets.forEach((bucket, tier) => {
    const averageScore = mean(bucket.scores)
    if (averageScore === null) return
    tiers.push({
      tier,
      recordCount: bucket.scores.length,
      averageScore,
      dimensions: {
        compliance: mean(bucket.dimensionValues.compliance),
        maintenance: mean(bucket.dimensionValues.maintenance),
        tenancy: mean(bucket.dimensionValues.tenancy),
        inspection: mean(bucket.dimensionValues.inspection),
      },
    })
  })

  tiers.sort((a, b) => b.averageScore - a.averageScore)

  return {
    recordCount: tiers.reduce((total, tier) => total + tier.recordCount, 0),
    highestTierAverage: tiers.length > 0 ? Math.max(...tiers.map((tier) => tier.averageScore)) : null,
    tiers,
  }
}

type Status = "loading" | "error" | "ready"

export default function BenchmarkSection() {
  const [status, setStatus] = useState<Status>("loading")
  const [summary, setSummary] = useState<BenchmarkSummary | null>(null)

  useEffect(() => {
    let active = true

    const loadBenchmarks = async () => {
      try {
        const { data, error } = await supabase
          .from("property_health_scores")
          .select("health_level, overall_score, compliance_score, maintenance_score, tenancy_score, inspection_score")

        if (!active) return
        if (error) {
          setSummary(null)
          setStatus("error")
          return
        }
        setSummary(summariseBenchmarks((data ?? []) as BenchmarkRow[]))
        setStatus("ready")
      } catch {
        if (!active) return
        setSummary(null)
        setStatus("error")
      }
    }

    void loadBenchmarks()

    return () => {
      active = false
    }
  }, [])

  const hasResults = status === "ready" && summary !== null && summary.recordCount > 0

  return (
    <section className="w-full bg-white py-20 lg:py-28">
      <div className="max-w-6xl mx-auto px-6 lg:px-12">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-full px-4 py-1.5 mb-4">
            <i className="ri-bar-chart-grouped-line text-[#687068] text-sm w-4 h-4 flex items-center justify-center"></i>
            <span className="text-xs font-medium text-[#687068]">Benchmarking</span>
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold text-[#3A3F3A] tracking-tight">
            How Does Your Portfolio Compare?
          </h2>
          <p className="text-[#687068] text-lg mt-3 max-w-2xl mx-auto">
            Tier averages appear only when usable recorded scores are available. Each tier is broken down across the four
            breakdown dimensions below.
          </p>
        </div>

        {status === "loading" && (
          <div className="bg-[#FAFBFC] border border-[#E2E8F0] rounded-2xl py-16 text-center">
            <div className="w-8 h-8 border-4 border-[#C28A78] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-sm text-[#687068]">Loading benchmarks…</p>
          </div>
        )}

        {status === "error" && (
          <div className="bg-[#FAFBFC] border border-[#E2E8F0] rounded-2xl py-16 text-center px-6">
            <i className="ri-cloud-off-line text-2xl text-[#94A3B8] w-7 h-7 flex items-center justify-center mx-auto mb-3"></i>
            <p className="text-sm text-[#687068]">Benchmarks couldn’t be loaded</p>
          </div>
        )}

        {status === "ready" && !hasResults && (
          <div className="bg-[#FAFBFC] border border-[#E2E8F0] rounded-2xl py-16 text-center px-6">
            <i className="ri-bar-chart-line text-2xl text-[#94A3B8] w-7 h-7 flex items-center justify-center mx-auto mb-3"></i>
            <p className="text-sm text-[#687068]">No benchmark scores are available yet</p>
          </div>
        )}

        {hasResults && summary && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {summary.tiers.map((row) => {
                const color = LEVEL_COLORS[row.tier]
                return (
                  <div key={row.tier} className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:shadow-lg transition-all">
                    <div className="p-5" style={{ borderTop: `3px solid ${color}` }}>
                      <div className="flex items-center justify-between mb-4 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: color + "15" }}>
                            <i className={`${LEVEL_ICONS[row.tier]} text-sm`} style={{ color }}></i>
                          </div>
                          <span className="text-xs font-semibold" style={{ color }}>{LEVEL_LABELS[row.tier]}</span>
                        </div>
                      </div>
                      <div className="text-center mb-4">
                        <p className="text-4xl font-bold text-[#3A3F3A]">{row.averageScore}</p>
                        <p className="text-xs text-[#94A3B8]">Tier average score</p>
                        <p className="text-[10px] text-[#94A3B8] mt-1">
                          {row.recordCount} scored {row.recordCount === 1 ? "record" : "records"}
                        </p>
                      </div>
                      <div className="space-y-2">
                        {DIMENSIONS.map((dimension) => {
                          const value = row.dimensions[dimension.key]
                          return (
                            <div key={dimension.key} className="flex items-center gap-2">
                              <span className="text-[10px] text-[#94A3B8] w-20 text-right">{dimension.label}</span>
                              <div className="flex-1 h-1 bg-[#F1F5F9] rounded-full overflow-hidden">
                                {value !== null && (
                                  <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: dimension.color }}></div>
                                )}
                              </div>
                              <span className="text-[10px] font-semibold text-[#3A3F3A] w-6">
                                {value !== null ? value : "—"}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <p className="text-xs text-[#94A3B8] mt-5 text-center">
              Scores are averaged per tier from the records returned by this read. Missing or out-of-range values are not
              counted.
            </p>

            <div className="mt-8 bg-gradient-to-r from-[#C28A78] to-[#143728] rounded-2xl p-8 lg:p-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-[#10B981]/5 blur-3xl"></div>
              <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div>
                  <p className="text-3xl font-bold text-white">{summary.recordCount}</p>
                  <p className="text-sm text-white/50 mt-1">Scored records returned</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-[#10B981]">{summary.highestTierAverage}</p>
                  <p className="text-sm text-white/50 mt-1">Highest tier average</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">4</p>
                  <p className="text-sm text-white/50 mt-1">Breakdown dimensions</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}