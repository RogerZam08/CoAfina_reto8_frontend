interface FieldComparisonProps {
  headingId: string;
  regionLabel: string;
  fieldLabel: string;
  columns: string[];
  rows: { field: string; values: string[] }[];
}

export function FieldComparison({ headingId, regionLabel, fieldLabel, columns, rows }: FieldComparisonProps) {
  return <>
    <div data-fields className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] xl:hidden">
      {rows.map(({ field, values }) => (
        <div key={field} className="space-y-4 py-5 [overflow-wrap:anywhere]">
          <h3 className="font-display text-xl font-medium">{field}</h3>
          <dl className="space-y-3">
            {columns.map((name, index) => (
              <div key={name}>
                <dt className="text-sm font-semibold">{name}</dt>
                <dd className="text-base leading-relaxed text-[var(--color-ink-secondary)]">{values[index]}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
    <div role="region" tabIndex={0} aria-label={regionLabel}
      className="hidden overflow-x-auto rounded-[8px] border border-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] xl:block">
      <table aria-labelledby={headingId} className="w-full border-collapse text-start text-[13px] [overflow-wrap:break-word]">
        <thead className="bg-[var(--color-surface)]">
          <tr>{[fieldLabel, ...columns].map(name => (
            <th scope="col" key={name} className="min-w-28 px-3 py-3 text-start align-bottom">{name}</th>
          ))}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {rows.map(({ field, values }) => (
            <tr key={field}>
              <th scope="row" className="min-w-32 px-3 py-3 text-start align-top font-mono text-xs">{field}</th>
              {columns.map((name, index) => (
                <td key={name} className="px-2.5 py-3 align-top leading-relaxed">{values[index]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>;
}
