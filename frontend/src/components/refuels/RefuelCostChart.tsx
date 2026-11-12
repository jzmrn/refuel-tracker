import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Panel from "../common/Panel";
import { MobileChartCard } from "../common/MobileChartCard";
import {
  useTranslation,
  useLocalization,
} from "../../lib/i18n/LanguageContext";
import { useChartTheme } from "../../lib/theme";
import { axisConfig, useChartKey, useGridConfig } from "../../lib/chartConfig";
import { useIsMobile } from "../../lib/hooks/useIsMobile";
import { RefuelMetric } from "../../lib/api";

interface RefuelCostChartProps {
  refuelData: RefuelMetric[];
  startDate?: string;
  endDate?: string;
}

interface DailyCost {
  date: string;
  timestampMs: number;
  entries: RefuelMetric[];
  costs: number[];
  totalCost: number;
}

const getDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;

const getDayTimestamp = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12).getTime();
};

export default function RefuelCostChart({
  refuelData,
  startDate,
  endDate,
}: RefuelCostChartProps) {
  const { t } = useTranslation();
  const { formatDate } = useLocalization();
  const chartTheme = useChartTheme();
  const gridConfig = useGridConfig();
  const chartKey = useChartKey(refuelData);
  const isMobile = useIsMobile();
  const [selectedPoint, setSelectedPoint] = useState<DailyCost | null>(null);

  const chartData = useMemo(() => {
    const grouped = new Map<string, RefuelMetric[]>();

    refuelData.forEach((entry) => {
      const dateKey = getDateKey(new Date(entry.timestamp));
      const entries = grouped.get(dateKey) ?? [];
      entries.push(entry);
      entries.sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      );
      grouped.set(dateKey, entries);
    });

    const start = startDate
      ? new Date(`${startDate}T12:00:00`)
      : new Date(
          Math.min(
            ...refuelData.map((entry) => new Date(entry.timestamp).getTime()),
          ),
        );
    const end = endDate ? new Date(`${endDate}T12:00:00`) : new Date();
    const days: DailyCost[] = [];
    const current = new Date(start);

    while (current <= end) {
      const date = getDateKey(current);
      const entries = grouped.get(date) ?? [];
      const costs = entries.map((entry) => entry.price * entry.amount);
      days.push({
        date,
        timestampMs: getDayTimestamp(date),
        entries,
        costs,
        totalCost: costs.reduce((sum, cost) => sum + cost, 0),
      });
      current.setDate(current.getDate() + 1);
    }

    return days;
  }, [endDate, refuelData, startDate]);

  const maxEntries = Math.max(0, ...chartData.map((day) => day.entries.length));

  if (!refuelData.length || !maxEntries) {
    return (
      <Panel title={t.refuels.costOverTime}>
        <div className="empty-state">
          <p>{t.refuels.noCostOverTimeData}</p>
          <p className="text-sm mt-1">{t.refuels.addMoreRefuelEntries}</p>
        </div>
      </Panel>
    );
  }

  const formatDay = (value: number, options: Intl.DateTimeFormatOptions = {}) =>
    formatDate(new Date(value), {
      month: "short",
      day: "numeric",
      ...options,
    });

  const renderTooltipContent = (data: DailyCost) => (
    <>
      <p className="font-medium text-primary mb-2">
        {formatDate(new Date(data.timestampMs), {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}
      </p>
      <div className="space-y-1 text-sm">
        {data.entries.map((entry, index) => (
          <p className="flex justify-between gap-4" key={entry.timestamp}>
            <span className="text-gray-400">
              {data.entries.length > 1
                ? `${t.refuels.refuelEntries} ${index + 1}:`
                : `${t.refuels.totalCost}:`}
            </span>
            <span className="text-secondary font-semibold">
              {data.costs[index].toFixed(2)} €
            </span>
          </p>
        ))}
        {data.entries.length === 0 && (
          <p className="flex justify-between gap-4">
            <span className="text-gray-400">{t.refuels.totalCost}:</span>
            <span className="text-secondary font-semibold">0.00 €</span>
          </p>
        )}
        {data.entries.length > 1 && (
          <p className="flex justify-between gap-4 border-t pt-2 mt-2">
            <span className="text-gray-400">{t.refuels.totalCost}:</span>
            <span className="text-secondary font-semibold">
              {data.totalCost.toFixed(2)} €
            </span>
          </p>
        )}
      </div>
    </>
  );

  const CustomTooltip = ({ active, payload }: any) => {
    if (isMobile || !active || !payload?.length) return null;
    return (
      <div className="panel">{renderTooltipContent(payload[0].payload)}</div>
    );
  };

  return (
    <Panel title={t.refuels.costOverTime}>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart
          key={chartKey}
          data={chartData}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          onMouseMove={(state: any) => {
            if (isMobile && state.activePayload?.[0]?.payload) {
              setSelectedPoint(state.activePayload[0].payload);
            }
          }}
          onClick={(state: any) => {
            if (isMobile && state?.activePayload?.[0]?.payload) {
              setSelectedPoint(state.activePayload[0].payload);
            }
          }}
        >
          <CartesianGrid {...gridConfig} />
          <XAxis
            type="number"
            dataKey="timestampMs"
            scale="time"
            domain={["dataMin", "dataMax"]}
            stroke={chartTheme.axis}
            tickFormatter={(value) => formatDay(value)}
            {...axisConfig.xAxis}
          />
          <YAxis
            stroke={chartTheme.axis}
            tickFormatter={(value) => `${value.toFixed(2)} €`}
            {...axisConfig.yAxis}
          />
          <Tooltip content={<CustomTooltip />} />
          {Array.from({ length: maxEntries }, (_, index) => (
            <Bar
              key={`cost-${index}`}
              dataKey={(day: DailyCost) => day.costs[index] ?? 0}
              stackId="daily-cost"
              name={`${t.refuels.refuelEntries} ${index + 1}`}
              fill={chartTheme.primaryLine}
              radius={index === maxEntries - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            >
              {chartData.map((day) => (
                <Cell
                  key={`${day.date}-${index}`}
                  fill={
                    index % 2 === 0
                      ? chartTheme.primaryLine
                      : chartTheme.primaryDot
                  }
                />
              ))}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>

      {isMobile && (
        <MobileChartCard>
          {renderTooltipContent(
            selectedPoint ?? chartData.find((day) => day.entries.length > 0)!,
          )}
        </MobileChartCard>
      )}
    </Panel>
  );
}
