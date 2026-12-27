"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AnalyticsCharts({
  weeklyHours,
  dsaByDifficulty,
  techAccuracy,
}: {
  weeklyHours: Array<{ day: string; planned: number; actual: number }>;
  dsaByDifficulty: Array<{ name: string; value: number; color: string }>;
  techAccuracy: Array<{ tech: string; accuracy: number }>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Last 7 Days: Planned vs Actual (Hours)</CardTitle>
          <CardDescription>Derived from your real study tasks and focus sessions.</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyHours}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  background: "#11192e",
                  border: "1px solid #1e2a45",
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="planned" fill="#334155" radius={[4, 4, 0, 0]} name="Planned (h)" />
              <Bar dataKey="actual" fill="#6366f1" radius={[4, 4, 0, 0]} name="Actual (h)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>DSA Solved by Difficulty</CardTitle>
          <CardDescription>Distribution of unique problems marked solved.</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {dsaByDifficulty.every((d) => d.value === 0) ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--fg-subtle)]">
              No solved DSA problems logged yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dsaByDifficulty}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={4}
                >
                  {dsaByDifficulty.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "#11192e",
                    border: "1px solid #1e2a45",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Technology Accuracy (From Submitted Assessments)</CardTitle>
          <CardDescription>Average accuracy per technology across scored tests.</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {techAccuracy.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--fg-subtle)]">
              Submit a Knowledge Test to unlock technology-wise accuracy trends.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={techAccuracy}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                <XAxis dataKey="tech" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "#11192e",
                    border: "1px solid #1e2a45",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="accuracy" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Accuracy %" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
