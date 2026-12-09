export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size * 1.6} height={size} viewBox="0 0 40 25" aria-hidden="true">
      <circle cx="6" cy="12.5" r="5" fill="var(--amber)" />
      <circle cx="20" cy="12.5" r="5" fill="var(--amber)" opacity="0.65" />
      <circle cx="34" cy="12.5" r="5" fill="var(--amber)" opacity="0.35" />
    </svg>
  );
}

export function PanelDots({ active = false }: { active?: boolean }) {
  return (
    <span className="inline-flex gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`h-2.5 w-2.5 rounded-full bg-amber ${active ? "pulse-dot" : "opacity-70"}`}
          style={active ? { animationDelay: `${i * 0.18}s` } : undefined}
        />
      ))}
    </span>
  );
}
