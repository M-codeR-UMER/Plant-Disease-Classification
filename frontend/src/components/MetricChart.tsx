interface MetricChartProps {
  title: string;
  trainValues: number[];
  valValues: number[];
  yLabel: string;
  formatAsPercent?: boolean;
}

export function MetricChart({
  title,
  trainValues,
  valValues,
  yLabel,
  formatAsPercent = false,
}: MetricChartProps) {
  if (!trainValues.length || !valValues.length) {
    return null;
  }

  const width = 520;
  const height = 220;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allVals = [...trainValues, ...valValues];
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minVal = formatAsPercent ? Math.max(0, Math.floor(rawMin * 10) / 10) : 0;
  const maxVal = formatAsPercent ? 1.0 : Math.max(rawMax * 1.05, 0.1);
  const range = Math.max(maxVal - minVal, 1e-6);

  const toPoints = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x =
          padLeft +
          (vals.length === 1 ? plotW / 2 : (i / (vals.length - 1)) * plotW);
        const y = padTop + plotH - ((v - minVal) / range) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[#122B1E] sm:text-lg">{title}</h3>
        <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B43]" />
            Train
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            Validation
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={title}
      >
        {ticks.map((t) => {
          const y = padTop + plotH - t * plotH;
          const val = minVal + t * range;
          const label = formatAsPercent
            ? `${(val * 100).toFixed(0)}%`
            : val.toFixed(2);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E5EDE1"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#5E7668] font-mono text-[10px]"
              >
                {label}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#1B6B43"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPoints(trainValues)}
        />
        <polyline
          fill="none"
          stroke="#D97706"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPoints(valValues)}
        />

        <text
          x={padLeft + plotW / 2}
          y={height - 4}
          textAnchor="middle"
          className="fill-[#5E7668] text-[10px]"
        >
          Epoch (1 to {trainValues.length}) · {yLabel}
        </text>
      </svg>
    </div>
  );
}
