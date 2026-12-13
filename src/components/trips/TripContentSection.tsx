import { Icon, type IconName } from '@/components/ui/Icon';

/** A titled block on the trip page, marked with a warm medallion pictogram. */
export function TripContentSection({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-sand pt-8">
      <h2 className="mb-4 flex items-center gap-3 text-h2 font-display font-semibold">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-warm text-primary-dark">
          <Icon name={icon} size={22} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * The included/excluded/notes lists. `variant` swaps the marker: a check for what
 * the price covers, a cross for what it doesn't, a star for everything else.
 */
export function TripList({
  items,
  variant = 'neutral',
}: {
  items: string[];
  variant?: 'included' | 'excluded' | 'neutral';
}) {
  const markers = {
    included: { icon: 'check' as IconName, className: 'text-success' },
    excluded: { icon: 'cross' as IconName, className: 'text-danger' },
    neutral: { icon: 'star' as IconName, className: 'text-primary-dark' },
  } as const;

  const marker = markers[variant];

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-3 text-body text-ink">
          <Icon name={marker.icon} size={22} className={`mt-0.5 shrink-0 ${marker.className}`} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Renders admin-entered prose. Line breaks are preserved; no HTML is interpreted. */
export function TripProse({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-body text-ink">
      {text
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
    </div>
  );
}
