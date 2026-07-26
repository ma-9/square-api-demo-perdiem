interface SectionHeaderProps {
  id: string;
  title: string;
  count: number;
}

export function SectionHeader({ id, title, count }: SectionHeaderProps) {
  return (
    <div className="wow animate__fadeInUp mb-4 flex items-baseline gap-2 border-b border-line pb-3">
      <h2 id={id} className="m-0 text-[clamp(1.4rem,3.5vw,1.9rem)] font-[850] tracking-[-0.02em]">
        {title}
      </h2>
      <span className="text-[0.9rem] font-semibold text-muted">
        <span aria-hidden="true" className="mr-1.5 text-line-strong">
          •
        </span>
        {count} {count === 1 ? 'item' : 'items'}
      </span>
    </div>
  );
}
