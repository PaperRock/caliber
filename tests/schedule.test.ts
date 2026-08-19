import { describe, it, expect } from "vitest";
import { parseISO, startOfWeek } from "date-fns";
import {
  computeWeekCapacity,
  computeEstimateDrift,
  prorateAssignment,
} from "@/lib/schedule";

const weekStart = startOfWeek(parseISO("2026-08-17"), { weekStartsOn: 1 });

describe("prorateAssignment", () => {
  it("splits minutes evenly across working days", () => {
    const days = prorateAssignment({
      startDate: "2026-08-17", // Mon
      endDate: "2026-08-21", // Fri
      durationMinutes: 1500,
    });
    expect(days).toHaveLength(5);
    expect(days.every((d) => d.minutes === 300)).toBe(true);
  });

  it("gives the remainder to the earliest days", () => {
    const days = prorateAssignment({
      startDate: "2026-08-17",
      endDate: "2026-08-21",
      durationMinutes: 1502,
    });
    expect(days[0].minutes).toBe(301);
    expect(days[1].minutes).toBe(301);
    expect(days.slice(2).every((d) => d.minutes === 300)).toBe(true);
  });

  it("skips weekends in the range", () => {
    const days = prorateAssignment({
      startDate: "2026-08-15", // Sat
      endDate: "2026-08-23", // Sun
      durationMinutes: 800,
    });
    expect(days).toHaveLength(5); // Mon-Fri only
  });

  it("returns empty for zero minutes, reversed ranges, or weekend-only ranges", () => {
    expect(
      prorateAssignment({
        startDate: "2026-08-17",
        endDate: "2026-08-21",
        durationMinutes: 0,
      }),
    ).toEqual([]);
    expect(
      prorateAssignment({
        startDate: "2026-08-21",
        endDate: "2026-08-17",
        durationMinutes: 400,
      }),
    ).toEqual([]);
    expect(
      prorateAssignment({
        startDate: "2026-08-15",
        endDate: "2026-08-16",
        durationMinutes: 480,
      }),
    ).toEqual([]);
  });
});

describe("computeWeekCapacity", () => {
  it("gives a full five-day capacity with nothing scheduled or off", () => {
    const result = computeWeekCapacity(
      { weekStart },
      { assignments: [], timeOff: [] },
    );
    expect(result.totalCapacity).toBe(2400);
    expect(result.totalScheduled).toBe(0);
    expect(result.utilization).toBe(0);
    expect(result.timeOffDays).toBe(0);
  });

  it("removes a day when time off covers it", () => {
    const result = computeWeekCapacity(
      { weekStart },
      {
        assignments: [],
        timeOff: [{ startDate: "2026-08-18", endDate: "2026-08-18" }], // Tue
      },
    );
    expect(result.totalCapacity).toBe(1920);
    expect(result.timeOffDays).toBe(1);
    expect(result.days[1].off).toBe(true);
    expect(result.days[1].capacity).toBe(0);
  });

  it("counts scheduled minutes from a prorated range assignment", () => {
    const result = computeWeekCapacity(
      { weekStart },
      {
        assignments: [
          {
            startDate: "2026-08-17",
            endDate: "2026-08-21",
            durationMinutes: 1500,
          },
        ],
        timeOff: [],
      },
    );
    expect(result.totalScheduled).toBe(1500);
    // 25h over a 40h week
    expect(result.utilization).toBeCloseTo(62.5);
    expect(result.days[0].scheduled).toBe(300);
  });

  it("flags a day as over-allocated when scheduled exceeds capacity", () => {
    const result = computeWeekCapacity(
      { weekStart },
      {
        assignments: [
          {
            startDate: "2026-08-17",
            endDate: "2026-08-17",
            durationMinutes: 380,
          },
          {
            startDate: "2026-08-17",
            endDate: "2026-08-17",
            durationMinutes: 200,
          },
        ],
        timeOff: [],
      },
    );
    expect(result.days[0].scheduled).toBe(580);
    expect(result.days[0].overAllocated).toBe(true);
    expect(result.days[0].available).toBe(0);
    expect(result.days[1].overAllocated).toBe(false);
  });
});

describe("computeEstimateDrift", () => {
  it("returns nulls when no estimate exists", () => {
    expect(computeEstimateDrift({ estimatedHours: null, loggedMinutes: 120 })).toEqual({
      remainingHours: null,
      driftPct: null,
      status: null,
    });
  });

  it("is ON_TRACK well under the estimate", () => {
    const drift = computeEstimateDrift({ estimatedHours: 10, loggedMinutes: 120 }); // 2h logged
    expect(drift.status).toBe("ON_TRACK");
    expect(drift.remainingHours).toBe(8);
  });

  it("is AT_RISK inside the last 10% runway", () => {
    const drift = computeEstimateDrift({ estimatedHours: 10, loggedMinutes: 570 }); // 9.5h
    expect(drift.status).toBe("AT_RISK");
  });

  it("is OVER once logged exceeds the estimate", () => {
    const drift = computeEstimateDrift({ estimatedHours: 10, loggedMinutes: 660 }); // 11h
    expect(drift.status).toBe("OVER");
    expect(drift.remainingHours).toBe(-1);
    expect(drift.driftPct).toBeCloseTo(110);
  });
});