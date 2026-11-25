import type { AuditScoreTotals } from "@/types/audit";

import type messages from "../../../messages/en.json";
import type { ConstructSelection } from "./report-filter";
import { CONSTRUCT_ACCENT_COLORS, SCALE_ACCENT_COLORS } from "./scale-colors";

type MetricKey =
	| "provision"
	| "variety"
	| "challenge"
	| "sociability"
	| "sociability_play_alone"
	| "sociability_small_group"
	| "sociability_large_group"
	| "play_value"
	| "usability";

export interface MetricDef {
	readonly key: MetricKey;
	/** Translation key suffix under `shared.reportView`. */
	readonly labelKey: keyof typeof messages.shared.reportView;
	readonly getValue: (t: AuditScoreTotals) => number;
	readonly getMax: (t: AuditScoreTotals) => number;
}

export const SCALE_METRICS: readonly MetricDef[] = [
	{
		key: "provision",
		labelKey: "metricProvision",
		getValue: t => t.provision_total,
		getMax: t => t.provision_total_max
	},
	{
		key: "variety",
		labelKey: "metricVariety",
		getValue: t => t.variety_total,
		getMax: t => t.variety_total_max
	},
	{
		key: "challenge",
		labelKey: "metricChallenge",
		getValue: t => t.challenge_total,
		getMax: t => t.challenge_total_max
	}
];

/**
 * Sociability as three independent opportunities.
 *
 * Order here is storage order, not rank. All three share one colour and one column width so the
 * chart never suggests that larger-group play is worth more than playing alone.
 */
export const SOCIABILITY_DIMENSION_METRICS: readonly MetricDef[] = [
	{
		key: "sociability_play_alone",
		labelKey: "metricSociabilityPlayAlone",
		getValue: t => t.sociability_breakdown?.play_alone.total ?? 0,
		getMax: t => t.sociability_breakdown?.play_alone.max ?? 0
	},
	{
		key: "sociability_small_group",
		labelKey: "metricSociabilitySmallGroup",
		getValue: t => t.sociability_breakdown?.small_group.total ?? 0,
		getMax: t => t.sociability_breakdown?.small_group.max ?? 0
	},
	{
		key: "sociability_large_group",
		labelKey: "metricSociabilityLargeGroup",
		getValue: t => t.sociability_breakdown?.large_group.total ?? 0,
		getMax: t => t.sociability_breakdown?.large_group.max ?? 0
	}
];

/** Sociability as one aggregate, for instruments that never captured the three opportunities. */
const SOCIABILITY_TOTAL_METRICS: readonly MetricDef[] = [
	{
		key: "sociability",
		labelKey: "metricSociability",
		getValue: t => t.sociability_total,
		getMax: t => t.sociability_total_max
	}
];

const CONSTRUCT_METRICS: readonly MetricDef[] = [
	{
		key: "play_value",
		labelKey: "metricPlayValue",
		getValue: t => t.play_value_total,
		getMax: t => t.play_value_total_max
	},
	{
		key: "usability",
		labelKey: "metricUsability",
		getValue: t => t.usability_total,
		getMax: t => t.usability_total_max
	}
];

// Scale and construct bars use their design-system accent colors.

export const BAR_COLORS: Record<MetricKey, string> = {
	provision: SCALE_ACCENT_COLORS.provision,
	variety: SCALE_ACCENT_COLORS.variety,
	challenge: SCALE_ACCENT_COLORS.challenge,
	// One colour for all four Sociability bars: the three opportunities are equal measures, so a
	// per-dimension palette would read as a ranking.
	sociability: SCALE_ACCENT_COLORS.sociability,
	sociability_play_alone: SCALE_ACCENT_COLORS.sociability,
	sociability_small_group: SCALE_ACCENT_COLORS.sociability,
	sociability_large_group: SCALE_ACCENT_COLORS.sociability,
	play_value: CONSTRUCT_ACCENT_COLORS.playValue,
	usability: CONSTRUCT_ACCENT_COLORS.usability
};

// Score tier cutoffs appear as dotted lines across the bars.
export const BAR_THRESHOLDS = [33.3, 66.6] as const;

export function resolveSociabilityMetrics(scores: AuditScoreTotals | null): readonly MetricDef[] {
	return scores?.sociability_breakdown != null ? SOCIABILITY_DIMENSION_METRICS : SOCIABILITY_TOTAL_METRICS;
}

export function resolveConstructMetrics(selection: ConstructSelection): readonly MetricDef[] {
	return CONSTRUCT_METRICS.filter(metric =>
		metric.key === "play_value" ? selection.playValue : selection.usability
	);
}
