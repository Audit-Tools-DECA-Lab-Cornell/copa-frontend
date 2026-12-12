import type { jsPDF } from "jspdf";

import { type ConstructSelection, resolveDomainConstructSelection } from "@/lib/audit/report-filter";
import { type ReportScoreProjection, roundedPercentOfMax } from "@/lib/audit/report-helpers";
import {
	BAR_COLORS,
	BAR_THRESHOLDS,
	type MetricDef,
	resolveConstructMetrics,
	resolveSociabilityMetrics,
	SCALE_METRICS
} from "@/lib/audit/report-score-metrics";
import { GENERATED_PALETTES } from "@/lib/design-system.generated";
import type { AuditScoreTotals } from "@/types/audit";

import messages from "../../../../messages/en.json";

const labels = messages.shared.reportView;
const palette = GENERATED_PALETTES.light.standard;
const MARGIN = 14;
const CHART_HEIGHT = 36;
const FIGURE_HEIGHT = 66;
const AXIS_WIDTH = 10;
const TRACK_WIDTH = 9;

function drawScoreFigure(doc: jsPDF, scores: AuditScoreTotals | null, selection: ConstructSelection, y: number): void {
	const constructMetrics = resolveConstructMetrics(selection);
	const groups: readonly { heading: string; metrics: readonly MetricDef[]; columns: number }[] = [
		{ heading: labels.scaleScores, metrics: SCALE_METRICS, columns: 3 },
		{ heading: labels.sociabilityScores, metrics: resolveSociabilityMetrics(scores), columns: 3 },
		...(constructMetrics.length > 0
			? [
					{
						heading: constructMetrics.length === 2 ? labels.playValueUsability : "",
						metrics: constructMetrics,
						columns: constructMetrics.length
					}
				]
			: [])
	];

	const totalWidth = doc.internal.pageSize.getWidth() - MARGIN * 2;
	const gap = 4;
	const columns = groups.reduce((sum, group) => sum + group.columns, 0);
	const columnWidth = (totalWidth - gap * (groups.length - 1) - AXIS_WIDTH) / columns;
	const chartTop = y + 13;
	const chartBottom = chartTop + CHART_HEIGHT;
	let x = MARGIN + AXIS_WIDTH;

	for (const { heading, metrics, columns: groupColumns } of groups) {
		const groupWidth = groupColumns * columnWidth;
		const metricWidth = groupWidth / metrics.length;
		doc.setTextColor(palette.textPrimary).setFont("helvetica", "bold").setFontSize(9);
		if (heading.length > 0) doc.text(heading, x + groupWidth / 2, y + 3, { align: "center" });

		metrics.forEach((metric, index) => {
			const center = x + (index + 0.5) * metricWidth;
			const value = scores === null ? 0 : metric.getValue(scores);
			const max = scores === null ? 0 : metric.getMax(scores);
			const percent = roundedPercentOfMax(value, max);
			doc.setFillColor(percent === null ? palette.canvas : palette.surfaceSunken);
			doc.rect(center - TRACK_WIDTH / 2, chartTop, TRACK_WIDTH, CHART_HEIGHT, "F");
			const height = max > 0 ? Math.min(1, Math.max(0, value / max)) * CHART_HEIGHT : 0;
			if (height > 0) {
				doc.setFillColor(BAR_COLORS[metric.key]);
				doc.rect(center - TRACK_WIDTH / 2, chartBottom - height, TRACK_WIDTH, height, "F");
			}
			doc.setFont("helvetica", "bold").setFontSize(8);
			doc.text(percent === null ? labels.na : `${percent}%`, center, chartTop - 2, { align: "center" });
			doc.setFont("helvetica", "normal");
			doc.text(labels[metric.labelKey], center, chartBottom + 5, {
				align: "center",
				maxWidth: metricWidth - 1
			});
		});

		doc.setDrawColor(palette.textMuted).setLineWidth(0.18).setLineDashPattern([0.7, 0.7], 0);
		for (const threshold of BAR_THRESHOLDS) {
			const lineY = chartBottom - (threshold / 100) * CHART_HEIGHT;
			doc.line(x, lineY, x + groupWidth, lineY);
			if (x === MARGIN + AXIS_WIDTH) {
				doc.setTextColor(palette.textSecondary).setFontSize(7);
				doc.text(`${threshold}%`, x - 1, lineY + 0.8, { align: "right" });
			}
		}
		doc.setLineDashPattern([], 0);
		x += groupWidth + gap;
	}
}

/** Print score charts as vectors, with each figure kept on one page. */
export function appendReportScoreFigures(
	doc: jsPDF,
	auditCode: string,
	projection: ReportScoreProjection,
	startY: number
): void {
	const domainFigures = projection.domainRows
		.filter(row => !projection.isFiltered || row.itemCount > 0)
		.map(row => ({
			title: row.domainTitle,
			scores: row.scoreTotals,
			selection: resolveDomainConstructSelection(projection.filter, row.domainKey)
		}));
	const figures = [
		{ title: labels.overallScores, scores: projection.overall, selection: projection.visibleConstructs },
		...domainFigures
	];

	let y = startY;
	let showingDomains = false;
	for (const [index, figure] of figures.entries()) {
		doc.setFont("helvetica", "bold").setFontSize(12);
		const title = doc.splitTextToSize(figure.title, doc.internal.pageSize.getWidth() - MARGIN * 2);
		const titleHeight = title.length * 5;
		const headingHeight = index > 0 && !showingDomains ? 8 : 0;

		if (y + titleHeight + FIGURE_HEIGHT + headingHeight > doc.internal.pageSize.getHeight() - MARGIN) {
			doc.addPage("a4", "portrait");
			doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(palette.textSecondary);
			doc.text(auditCode, MARGIN, MARGIN, { maxWidth: doc.internal.pageSize.getWidth() - MARGIN * 2 });
			y = MARGIN + 9;
			showingDomains = false;
		}
		if (index > 0 && !showingDomains) {
			doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(palette.textSecondary);
			doc.text(labels.domainBreakdown, MARGIN, y);
			y += 8;
			showingDomains = true;
		}

		doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(palette.textPrimary);
		doc.text(title, MARGIN, y);
		drawScoreFigure(doc, figure.scores, figure.selection, y + titleHeight);
		y += titleHeight + FIGURE_HEIGHT;
	}
}
