import React from "react";

interface SeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export const MiniBarChart: React.FC<{
  title: string;
  subtitle?: string;
  points: SeriesPoint[];
  color?: string;
  valuePrefix?: string;
  valueSuffix?: string;
  darkMode?: boolean;
}> = ({
  title,
  subtitle,
  points,
  color = "#F5C518",
  valuePrefix = "",
  valueSuffix = "",
  darkMode = false,
}) => {
  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const totalVal = points.reduce((s, p) => s + p.value, 0);

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-4"
      style={{
        background: darkMode ? "#1B1F26" : "#FFFFFF",
        border: `1px solid ${darkMode ? "#2E333C" : "#E5E7EB"}`,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold m-0" style={{ color: darkMode ? "#F4F4F5" : "#171A1F" }}>
            {title}
          </h4>
          {subtitle && (
            <p className="text-xs m-0 mt-0.5" style={{ color: darkMode ? "#9CA3AF" : "#59616D" }}>
              {subtitle}
            </p>
          )}
        </div>
        <span
          className="text-sm font-extrabold font-mono"
          style={{ color: darkMode ? "#F5C518" : "#8A6500" }}
        >
          {valuePrefix}{totalVal.toLocaleString("en-IN")}{valueSuffix}
        </span>
      </div>

      {points.length === 0 ? (
        <div className="h-32 flex items-center justify-center text-xs text-gray-400">
          No data recorded in selected range.
        </div>
      ) : (
        <div className="h-32 flex items-end gap-1 pt-2">
          {points.map((p, idx) => {
            const pct = Math.max(4, Math.round((p.value / maxVal) * 100));
            return (
              <div
                key={`${p.label}-${idx}`}
                className="flex-1 flex flex-col items-center justify-end h-full group relative"
                title={`${p.label}: ${valuePrefix}${p.value.toLocaleString("en-IN")}${valueSuffix}`}
              >
                <div
                  className="w-full rounded-t transition-all duration-200 group-hover:opacity-80"
                  style={{
                    height: `${p.value === 0 ? 4 : pct}%`,
                    background: p.value === 0 ? (darkMode ? "#2E333C" : "#E5E7EB") : color,
                    minHeight: "3px",
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      {points.length > 0 && (
        <div
          className="flex items-center justify-between text-[11px] pt-1 border-t"
          style={{
            borderColor: darkMode ? "#2E333C" : "#F3F4F6",
            color: darkMode ? "#9CA3AF" : "#59616D",
          }}
        >
          <span>{points[0]?.label}</span>
          <span>{points[points.length - 1]?.label}</span>
        </div>
      )}
    </div>
  );
};

export const RatioBarCard: React.FC<{
  title: string;
  items: Array<{ label: string; value: number; color: string }>;
  darkMode?: boolean;
}> = ({ title, items, darkMode = false }) => {
  const total = Math.max(1, items.reduce((s, i) => s + i.value, 0));

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3"
      style={{
        background: darkMode ? "#1B1F26" : "#FFFFFF",
        border: `1px solid ${darkMode ? "#2E333C" : "#E5E7EB"}`,
      }}
    >
      <h4 className="text-sm font-bold m-0" style={{ color: darkMode ? "#F4F4F5" : "#171A1F" }}>
        {title}
      </h4>
      <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-gray-200 dark:bg-gray-800">
        {items.map((item) => (
          <div
            key={item.label}
            style={{
              width: `${(item.value / total) * 100}%`,
              background: item.color,
            }}
            title={`${item.label}: ${item.value}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-4 pt-1">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
            <span style={{ color: darkMode ? "#D1D5DB" : "#59616D" }}>
              {item.label}:{" "}
              <strong style={{ color: darkMode ? "#FFFFFF" : "#171A1F" }}>
                {item.value.toLocaleString("en-IN")}
              </strong>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
