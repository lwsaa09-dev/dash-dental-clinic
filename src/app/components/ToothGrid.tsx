"use client";

const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

function ToothIcon({ on, flip }: { on: boolean; flip: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-full w-full ${flip ? "rotate-180" : ""}`}
      fill={on ? "#2dd4bf" : "#ffffff"}
      stroke={on ? "#0f9d8a" : "#c9c1b5"}
      strokeWidth={1.4}
      strokeLinejoin="round"
    >
      <path d="M7 3c-2.5 0-4 2-4 4.5 0 2.2.8 3.6 1.4 5.5.6 2 .6 4 1.3 6.2.4 1.2 1.2 2.3 2.1 2.3 1.3 0 1.4-3.2 2.2-5 .3-.7.7-1 1-1s.7.3 1 1c.8 1.8.9 5 2.2 5 .9 0 1.7-1.1 2.1-2.3.7-2.2.7-4.2 1.3-6.2.6-1.9 1.4-3.3 1.4-5.5C21 5 19.5 3 17 3c-2 0-3 .9-5 .9S9 3 7 3z" />
    </svg>
  );
}

export default function ToothGrid({
  marked,
  onToggle,
  compact = false,
}: {
  marked: number[];
  onToggle: (tooth: number) => void;
  compact?: boolean;
}) {
  const size = compact ? "w-[22px] sm:w-7" : "w-[26px] sm:w-9";
  const iconH = compact ? "h-6 sm:h-7" : "h-7 sm:h-9";

  const row = (nums: number[], upper: boolean) => (
    <div className="flex justify-center gap-[3px] sm:gap-1.5">
      {nums.map((n, i) => {
        const on = marked.includes(n);
        return (
          <div key={n} className={`flex ${i === 8 ? "ms-2 sm:ms-4" : ""}`}>
            <button
              type="button"
              onClick={() => onToggle(n)}
              aria-pressed={on}
              aria-label={`Tooth ${n}`}
              className={`${size} flex ${upper ? "flex-col" : "flex-col-reverse"} items-center gap-0.5 rounded-lg p-0.5 transition-transform hover:-translate-y-0.5 ${
                on ? "bg-[#d9f7f0]" : "hover:bg-[#f3efe8]"
              }`}
            >
              <span className={`block w-full ${iconH}`}>
                <ToothIcon on={on} flip={upper} />
              </span>
              <span className={`text-[9px] font-bold sm:text-[10px] ${on ? "text-[#0d7a6b]" : "text-[#9a9083]"}`}>{n}</span>
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div dir="ltr" className="overflow-x-auto rounded-2xl bg-[#f8f5f0] p-3 sm:p-4">
      <div className="mx-auto w-fit space-y-3">
        {row(UPPER, true)}
        <div className="h-px bg-[#e4ddd2]" />
        {row(LOWER, false)}
      </div>
    </div>
  );
}
