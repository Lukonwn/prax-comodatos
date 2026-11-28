/** Gráficos leves em SVG/CSS (sem biblioteca). Recebem apenas dados reais. */

export interface Slice { label: string; value: number; color: string }

export function DonutChart({ slices, centerLabel }: { slices: Slice[]; centerLabel: string }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const R = 52, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row" data-testid="donut">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label={`Distribuição por status: ${slices.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#E8E4DC" strokeWidth="16" />
        {total > 0 && slices.filter((s) => s.value > 0).map((s) => {
          const len = (s.value / total) * C;
          const el = <circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} />;
          offset += len;
          return el;
        })}
        <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}>
          <text x="70" y="68" textAnchor="middle" className="fill-petroleo font-display text-[26px] font-extrabold">{total}</text>
          <text x="70" y="86" textAnchor="middle" className="fill-petroleo/60 text-[9px] font-bold uppercase tracking-wider">{centerLabel}</text>
        </g>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{s.label}</span>
            <span className="tabular-nums text-petroleo/70">{s.value}{total > 0 && <span className="ml-1.5 text-xs">({Math.round((s.value / total) * 100)}%)</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DailyBars({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const W = 560, H = 160, pad = 6, bw = (W - pad * 2) / data.length;
  const fmt = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  return (
    <figure data-testid="daily-bars">
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label={`Cadastros por dia nos últimos ${data.length} dias`}>
        {[0, 0.5, 1].map((t) => <line key={t} x1="0" x2={W} y1={H - t * (H - 14)} y2={H - t * (H - 14)} stroke="#142C38" strokeOpacity=".08" />)}
        {data.map((d, i) => {
          const h = d.count === 0 ? 2 : Math.max(6, (d.count / max) * (H - 18));
          const x = pad + i * bw;
          return (
            <g key={d.day}>
              <rect x={x + bw * 0.18} y={H - h} width={bw * 0.64} height={h} rx="4" fill={d.count ? '#C58B55' : '#142C38'} fillOpacity={d.count ? 1 : 0.12}><title>{`${fmt(d.day)}: ${d.count}`}</title></rect>
              {d.count > 0 && <text x={x + bw / 2} y={H - h - 4} textAnchor="middle" className="fill-petroleo text-[10px] font-bold">{d.count}</text>}
              {(i % 2 === 0 || data.length < 8) && <text x={x + bw / 2} y={H + 16} textAnchor="middle" className="fill-petroleo/55 text-[9px]">{fmt(d.day)}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function HBars({ rows }: { rows: { id: number | string; label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5" data-testid="hbars">
      {rows.map((r, i) => (
        <li key={r.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm">
          <span className="font-display text-xs font-extrabold text-cobre">{String(i + 1).padStart(2, '0')}</span>
          <span className="truncate font-semibold">{r.label}</span><span className="font-bold tabular-nums">{r.value}</span>
          <span className="col-start-2 col-end-4 h-2.5 overflow-hidden rounded-full bg-areia"><span className="block h-full rounded-full bg-gradient-to-r from-cobre to-[#dba673] transition-[width] duration-700" style={{ width: `${(r.value / max) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}
