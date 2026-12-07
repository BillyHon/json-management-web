// Brand mark shared by the header bars and auth pages.
export function BrandLogo({
  boxClass = "w-8 h-8 bg-primary-600 rounded-lg",
  iconSize = 18,
  text = "JSON Manager",
  textClass = "text-lg font-bold text-surface-900 tracking-tight",
}) {
  return (
    <>
      <div className={`${boxClass} flex items-center justify-center`}>
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="4 17 10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
      </div>
      {text && <span className={textClass}>{text}</span>}
    </>
  );
}
