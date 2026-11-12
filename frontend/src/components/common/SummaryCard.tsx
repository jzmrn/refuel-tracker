import React from "react";

export interface ValueUnit {
  value: number | null;
  unit?: string;
  formatter?: (value: number) => React.ReactNode;
}

interface SummaryCardProps {
  title: string;
  value: ValueUnit | ValueUnit[];
  icon: React.ReactNode;
  iconBgColor?:
    | "blue"
    | "green"
    | "purple"
    | "yellow"
    | "red"
    | "indigo"
    | "orange"
    | "gray";
  loading?: boolean;
}

export default function SummaryCard({
  title,
  value,
  icon,
  iconBgColor = "blue",
  loading = false,
}: SummaryCardProps) {
  return (
    <div className="relative min-w-0 w-full">
      <div
        className={`icon-xl rounded-lg flex-center justify-center flex-shrink-0 icon-bg-${iconBgColor}`}
        style={{
          position: "absolute",
          left: 0,
          top: "50%",
          transform: "translateY(-50%)",
        }}
      >
        {icon}
      </div>
      <div className="flex min-w-0 flex-1 flex-col space-y-1 pl-16">
        <p className="h-5 truncate text-sm font-medium leading-5 text-secondary">
          {title}
        </p>
        <p className="text-value min-w-0 w-full">
          {loading ? (
            "..."
          ) : (
            <span className="flex min-w-0 max-w-full flex-wrap gap-1 break-words">
              {(Array.isArray(value) ? value : [value]).map((item, index) => (
                <span
                  key={index}
                  className="flex min-w-0 max-w-full flex-wrap items-baseline mr-2 break-words"
                >
                  {item.value !== null
                    ? item.formatter
                      ? item.formatter(item.value)
                      : item.value
                    : "-"}
                  {item.unit && (
                    <span className="text-sm font-medium text-secondary ml-1 break-words">
                      {item.unit}
                    </span>
                  )}
                </span>
              ))}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
