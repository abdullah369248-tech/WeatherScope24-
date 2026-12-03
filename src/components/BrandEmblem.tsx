export function BrandEmblem({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" className="fill-slate-900 dark:fill-slate-100" />
      <circle cx="16" cy="16" r="9.5" className="stroke-sky-400 dark:stroke-sky-600" strokeWidth="1.5" strokeDasharray="3 2.5" />
      <circle cx="16" cy="16" r="4.5" className="stroke-white dark:stroke-slate-900" strokeWidth="1.75" />
      <path d="M16 4V8M16 24V28M4 16H8M24 16H28" className="stroke-amber-400 dark:stroke-amber-600" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
