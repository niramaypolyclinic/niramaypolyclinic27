"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const CHART_COLORS = ["#0B6BBF", "#2E8B3C", "#0D2B59", "#F37B20", "#E23E78", "#38A3E0"];

export interface AdminChartsData {
  appointmentTrends: { date: string; appointments: number }[];
  departmentBookings: { department: string; bookings: number }[];
  pharmacySalesTrend: { date: string; revenue: number }[];
  orderStatusDistribution: { status: string; count: number }[];
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border/80 bg-clinic-bg/50 px-4 text-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}

const tooltipStyle = {
  borderRadius: "12px",
  border: "1px solid #d5e2ee",
  boxShadow: "0 10px 25px -5px rgb(13 43 89 / 0.08)",
  fontSize: "12px",
};

export function AdminAnalyticsCharts({ charts }: { charts: AdminChartsData }) {
  const totalOrders = charts.orderStatusDistribution.reduce(
    (sum, item) => sum + item.count,
    0
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* 1. Appointment Trends */}
      <Card size="sm" className="rounded-xl border border-border/80 ring-0 bg-white shadow-xs">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm font-bold text-clinic-navy">
            Appointment Trends
          </CardTitle>
          <CardDescription className="text-xs">
            Daily scheduled consultations across all OPD departments
          </CardDescription>
        </CardHeader>
        <CardContent className="h-56 pt-1">
          {charts.appointmentTrends.length === 0 ? (
            <EmptyChartState message="No appointment trend data recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={charts.appointmentTrends}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="aptTealFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B6BBF" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0B6BBF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9f0f4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="appointments"
                  name="Appointments"
                  stroke="#0B6BBF"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#aptTealFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 2. Department-wise Bookings */}
      <Card size="sm" className="rounded-xl border border-border/80 ring-0 bg-white shadow-xs">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm font-bold text-clinic-navy">
            Department-Wise Bookings
          </CardTitle>
          <CardDescription className="text-xs">
            Consultation volume distributed by medical specialty
          </CardDescription>
        </CardHeader>
        <CardContent className="h-56 pt-1">
          {charts.departmentBookings.length === 0 ? (
            <EmptyChartState message="No department booking breakdown yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.departmentBookings}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e9f0f4" vertical={false} />
                <XAxis
                  dataKey="department"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f1f6f9" }} />
                <Bar
                  dataKey="bookings"
                  name="Bookings"
                  fill="#0D2B59"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={56}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 3. Pharmacy COD Sales */}
      <Card size="sm" className="rounded-xl border border-border/80 ring-0 bg-white shadow-xs">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm font-bold text-clinic-navy">
            Pharmacy COD Sales (INR)
          </CardTitle>
          <CardDescription className="text-xs">
            Daily order revenue from active Cash on Delivery orders
          </CardDescription>
        </CardHeader>
        <CardContent className="h-56 pt-1">
          {charts.pharmacySalesTrend.length === 0 ? (
            <EmptyChartState message="No pharmacy COD orders placed yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={charts.pharmacySalesTrend}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="salesEmeraldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2E8B3C" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2E8B3C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9f0f4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2E8B3C"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesEmeraldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 4. Order Status Distribution */}
      <Card size="sm" className="rounded-xl border border-border/80 ring-0 bg-white shadow-xs">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm font-bold text-clinic-navy">
            Order Status Distribution
          </CardTitle>
          <CardDescription className="text-xs">
            Fulfillment breakdown across {totalOrders} total pharmacy orders
          </CardDescription>
        </CardHeader>
        <CardContent className="h-56 pt-1">
          {charts.orderStatusDistribution.length === 0 ? (
            <EmptyChartState message="No pharmacy orders yet to break down by status." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.orderStatusDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="45%"
                  innerRadius={44}
                  outerRadius={70}
                  paddingAngle={4}
                >
                  {charts.orderStatusDistribution.map((entry, idx) => (
                    <Cell
                      key={entry.status}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
