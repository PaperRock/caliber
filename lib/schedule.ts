import {
  addDays,
  eachDayOfInterval,
  isWeekend,
  isWithinInterval,
  startOfDay,
} from "date-fns";

export const DAILY_HOURS = 8;
export const DAILY_MINUTES = DAILY_HOURS * 60;

export type AssignmentInput = {
  startDate: Date | string;
  endDate: Date | string;
  durationMinutes: number;
};

export type TimeOffInput = {
  startDate: Date | string;
  endDate: Date | string;
};

export type DaySchedule = {
  date: Date;
  isWorkday: boolean;
  off: boolean;
  capacity: number;
  scheduled: number;
  available: number;
  overAllocated: boolean;
};

export type WeekCapacity = {
  days: DaySchedule[];
  totalCapacity: number;
  totalScheduled: number;
  utilization: number;
  timeOffDays: number;
};

function toDate(value: Date | string): Date {
  return typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
}

function isTimeOffDay(timeOff: TimeOffInput[], date: Date): boolean {
  return timeOff.some((entry) =>
    isWithinInterval(date, {
      start: startOfDay(toDate(entry.startDate)),
      end: startOfDay(toDate(entry.endDate)),
    }),
  );
}

/**
 * Spreads a range assignment's total minutes across working days,
 * dividing evenly and giving the remainder to the earliest days.
 */
export function prorateAssignment(input: AssignmentInput) {
  const start = startOfDay(toDate(input.startDate));
  const end = startOfDay(toDate(input.endDate));

  if (input.durationMinutes <= 0 || end < start) return [];

  const workdays = eachDayOfInterval({ start, end }).filter((day) => !isWeekend(day));
  if (workdays.length === 0) return [];

  const base = Math.floor(input.durationMinutes / workdays.length);
  const remainder = input.durationMinutes % workdays.length;

  return workdays.map((day, index) => ({
    date: day,
    minutes: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Builds a per-day schedule and weekly totals for one person for the week
 * starting on the Monday of `weekStart`. Time off removes the whole day.
 */
export function computeWeekCapacity(
  inputs: {
    weekStart: Date;
    dailyHours?: number;
  },
  data: {
    assignments: AssignmentInput[];
    timeOff: TimeOffInput[];
  },
): WeekCapacity {
  const { weekStart, dailyHours = DAILY_HOURS } = inputs;
  const dailyMinutes = dailyHours * 60;
  const monday = startOfDay(weekStart);

  const days: DaySchedule[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(monday, offset);
    const workday = !isWeekend(date);
    const off = workday && isTimeOffDay(data.timeOff, date);

    let scheduled = 0;
    if (workday && !off) {
      for (const assignment of data.assignments) {
        const prorated = prorateAssignment(assignment);
        const match = prorated.find(
          (day) => startOfDay(day.date).getTime() === date.getTime(),
        );
        if (match) scheduled += match.minutes;
      }
    }

    const capacity = workday && !off ? dailyMinutes : 0;
    days.push({
      date,
      isWorkday: workday,
      off,
      capacity,
      scheduled,
      available: Math.max(0, capacity - scheduled),
      overAllocated: scheduled > capacity,
    });
  }

  const totalCapacity = days.reduce((sum, day) => sum + day.capacity, 0);
  const totalScheduled = days.reduce((sum, day) => sum + day.scheduled, 0);
  const utilization =
    totalCapacity > 0 ? (totalScheduled / totalCapacity) * 100 : 0;

  return {
    days,
    totalCapacity,
    totalScheduled,
    utilization,
    timeOffDays: days.filter((day) => day.off).length,
  };
}

export type DriftStatus = "ON_TRACK" | "AT_RISK" | "OVER";

export type EstimateDrift = {
  remainingHours: number | null;
  driftPct: number | null;
  status: DriftStatus | null;
};

/**
 * Compares logged minutes against a task estimate. A task is OVER once it
 * exceeds the estimate, AT_RISK in the last 10% runway, otherwise ON_TRACK.
 */
export function computeEstimateDrift(input: {
  estimatedHours: number | null;
  loggedMinutes: number;
}): EstimateDrift {
  if (input.estimatedHours == null || input.estimatedHours <= 0) {
    return { remainingHours: null, driftPct: null, status: null };
  }

  const loggedHours = input.loggedMinutes / 60;
  const remainingHours = input.estimatedHours - loggedHours;
  const driftPct = (loggedHours / input.estimatedHours) * 100;

  let status: DriftStatus;
  if (loggedHours >= input.estimatedHours) {
    status = "OVER";
  } else if (loggedHours >= input.estimatedHours * 0.9) {
    status = "AT_RISK";
  } else {
    status = "ON_TRACK";
  }

  return { remainingHours, driftPct, status };
}