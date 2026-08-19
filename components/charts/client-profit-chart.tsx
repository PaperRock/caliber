"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";

const chartConfig = {
  billed: {
    label: "Billed",
    color: "var(--chart-1)",
  },
  cost: {
    label: "Cost",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

export function ClientProfitChart({
  data,
}: {
  data: Array<{ name: string; billed: number; cost: number }>;
}) {
  return (
    <ChartContainer config={chartConfig} className="h-56 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: string) => value.slice(0, 10)}
        />
        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatMoney(Number(value)).replace(/\.\d+$/, "")} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value) => formatMoney(Number(value))}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="billed" fill="var(--color-billed)" radius={4} />
        <Bar dataKey="cost" fill="var(--color-cost)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}