export function Logo() {
  return (
    <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center shadow-md">
      <svg 
        className="w-10 h-10 text-primary-foreground"
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      >
        <path d="M20.7 14.3L5.7 20.7c-2.1.8-4.3-.4-5-2.4s.4-4.3 2.4-5l10-3.9M10.3 7.7L15 5.3c2.1-.8 4.3.4 5 2.4s-.4 4.3-2.4 5l-2.4 1M14 8L8 14"></path>
      </svg>
    </div>
  );
}
