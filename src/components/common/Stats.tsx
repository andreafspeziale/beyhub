import { cn } from '@/lib/utils';
import type { Beyblade, TotalStats } from '@/types/beyblade';

const fields = [
  { key: 'attack', label: 'Attack', short: 'ATK' },
  { key: 'defense', label: 'Defense', short: 'DEF' },
  { key: 'stamina', label: 'Stamina', short: 'STA' },
  { key: 'height', label: 'Height', short: 'HGT' },
  { key: 'dash', label: 'Dash', short: 'DSH' },
  { key: 'burst', label: 'Burst', short: 'BST' },
] as const;

type Stats = TotalStats & Partial<Beyblade['ratchet'] & Beyblade['bit']>;

interface StatBarsProps {
  stats: Stats;
  comparison?: Stats;
  maxValue?: number;
}

export function StatBars({ stats, comparison, maxValue = 100 }: StatBarsProps) {
  return (
    <div className="space-y-2">
      {fields.map(({ key, label }) => {
        const value = stats[key];
        return (
          value !== undefined && (
            <StatBar
              key={key}
              label={label}
              value={value}
              maxValue={maxValue}
              comparisonValue={comparison?.[key]}
            />
          )
        );
      })}
    </div>
  );
}

export function StatGrid({ stats }: { stats: Stats }) {
  return (
    <dl className="grid grid-flow-col auto-cols-fr gap-1 text-xs">
      {fields.map(
        ({ key, label, short }) =>
          stats[key] !== undefined && (
            <div key={key} className="text-center">
              <dt className="text-muted-foreground">
                <abbr className="no-underline" title={label}>
                  {short}
                </abbr>
              </dt>
              <dd className="font-semibold">{stats[key]}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

interface StatBarProps {
  label: string;
  value: number;
  maxValue: number;
  comparisonValue?: number;
}

function StatBar({ label, value, maxValue, comparisonValue }: StatBarProps) {
  const percentage = Math.min((value / maxValue) * 100, 100);

  const isHigher = comparisonValue !== undefined && value > comparisonValue;
  const isLower = comparisonValue !== undefined && value < comparisonValue;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span
          className={cn('font-medium tabular-nums', {
            'text-mellow-green': isHigher,
            'text-mellow-red': isLower,
          })}
        >
          {value}
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', {
            'bg-mellow-green': isHigher,
            'bg-mellow-red': isLower,
            'bg-mellow-blue': !isHigher && !isLower,
          })}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
