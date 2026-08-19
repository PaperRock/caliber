"use client";

import { format, parseISO } from "date-fns";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";

const chartConfig = {
  billed: {
    label: "Billed",
    color: "var(--chart-1)",
  },
  collected: {
    label: "Collected",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function RevenueChart({
  data,
}: {
  data: Array<{ month: string; billed: number; collected: number }>;
}) {
  return (
    <ChartContainer config={chartConfig} className="h-56 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: string) => format(parseISO(`${value}-01`), "MMM")}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value) => formatMoney(Number(value))}
            />
          }
        />
        <Bar dataKey="billed" fill="var(--color-billed)" radius={4} />
        <Bar dataKey="collected" fill="var(--color-collected)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}