import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";
import { minutesForHours } from "../lib/invoice-math";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

async function main() {
  // Users
  const adminPassword = await bcrypt.hash("admin1234", 10);
  const teamPassword = await bcrypt.hash("member1234", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@caliber.dev" },
    update: {},
    create: {
      name: "Avery Admin",
      email: "admin@caliber.dev",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@caliber.dev" },
    update: {},
    create: {
      name: "Riley Team",
      email: "member@caliber.dev",
      passwordHash: teamPassword,
      role: "TEAM",
    },
  });

  // Clients
  async function ensureClient(data: {
    name: string;
    company: string;
    email: string;
    currency: string;
    defaultBillRate: number;
  }) {
    const existing = await prisma.client.findFirst({
      where: { name: data.name },
    });
    if (existing) return existing;
    return prisma.client.create({ data });
  }

  const acme = await ensureClient({
    name: "Acme Corp",
    company: "Acme Corporation",
    email: "billing@acme.example",
    currency: "USD",
    defaultBillRate: 15000,
  });

  const globex = await ensureClient({
    name: "Globex",
    company: "Globex Industries",
    email: "finance@globex.example",
    currency: "USD",
    defaultBillRate: 18000,
  });

  // Projects
  const website = await prisma.project.upsert({
    where: { id: "seed-website" },
    update: {},
    create: {
      id: "seed-website",
      name: "Marketing Website",
      clientId: acme.id,
      description: "Corporate site redesign",
      status: "ACTIVE",
      budgetAmount: 2500000,
      budgetHours: 160,
      billRate: 15000,
      costRate: 6000,
      startDate: new Date("2026-06-01"),
      endDate: new Date("2026-09-30"),
    },
  });

  const platform = await prisma.project.upsert({
    where: { id: "seed-platform" },
    update: {},
    create: {
      id: "seed-platform",
      name: "SaaS Platform",
      clientId: globex.id,
      description: "B2B analytics dashboard",
      status: "ACTIVE",
      budgetAmount: 6000000,
      budgetHours: 400,
      billRate: 18000,
      costRate: 8000,
      startDate: new Date("2026-01-15"),
    },
  });

  await prisma.project.upsert({
    where: { id: "seed-audit" },
    update: {},
    create: {
      id: "seed-audit",
      name: "Accessibility Audit",
      clientId: acme.id,
      description: "Full accessibility pass on the existing storefront",
      status: "COMPLETED",
      budgetAmount: 900000,
      budgetHours: 40,
      billRate: 15000,
      costRate: 7000,
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-04-15"),
    },
  });

  // Tasks
  const tasks = [
    {
      id: "seed-task-homepage",
      title: "Design homepage hero",
      projectId: website.id,
      assigneeId: admin.id,
      status: "DONE" as const,
      estimatedHours: 16,
    },
    {
      id: "seed-task-cms",
      title: "Build CMS integration",
      projectId: website.id,
      assigneeId: member.id,
      status: "INPROGRESS" as const,
      estimatedHours: 40,
    },
    {
      id: "seed-task-nav",
      title: "Implement responsive nav",
      projectId: website.id,
      assigneeId: member.id,
      status: "INPROGRESS" as const,
      estimatedHours: 8,
    },
    {
      id: "seed-task-onboarding",
      title: "Onboarding flow",
      projectId: platform.id,
      assigneeId: member.id,
      status: "INPROGRESS" as const,
      estimatedHours: 32,
    },
    {
      id: "seed-task-api",
      title: "Reporting API endpoints",
      projectId: platform.id,
      assigneeId: admin.id,
      status: "TODO" as const,
      estimatedHours: 24,
    },
    {
      id: "seed-task-charts",
      title: "Dashboard charts",
      projectId: platform.id,
      assigneeId: admin.id,
      status: "REVIEW" as const,
      estimatedHours: 20,
    },
  ];

  for (const task of tasks) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {},
      create: task,
    });
  }

  // Time entries across the last ~8 weeks, mostly billable.
  const today = new Date();
  const seeds: Array<{
    taskId: string;
    userId: string;
    weeksAgo: number;
    weekday: number;
    minutes: number;
    billable: boolean;
  }> = [
    { taskId: "seed-task-homepage", userId: admin.id, weeksAgo: 7, weekday: 1, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-homepage", userId: admin.id, weeksAgo: 7, weekday: 3, minutes: minutesForHours(3), billable: true },
    { taskId: "seed-task-homepage", userId: admin.id, weeksAgo: 6, weekday: 2, minutes: minutesForHours(5), billable: true },
    { taskId: "seed-task-homepage", userId: admin.id, weeksAgo: 6, weekday: 4, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-nav", userId: member.id, weeksAgo: 5, weekday: 1, minutes: minutesForHours(2), billable: true },
    { taskId: "seed-task-nav", userId: member.id, weeksAgo: 5, weekday: 2, minutes: minutesForHours(3), billable: true },
    { taskId: "seed-task-nav", userId: member.id, weeksAgo: 4, weekday: 5, minutes: minutesForHours(2), billable: true },
    { taskId: "seed-task-cms", userId: member.id, weeksAgo: 4, weekday: 1, minutes: minutesForHours(5), billable: true },
    { taskId: "seed-task-cms", userId: member.id, weeksAgo: 3, weekday: 2, minutes: minutesForHours(6), billable: true },
    { taskId: "seed-task-cms", userId: member.id, weeksAgo: 3, weekday: 4, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-cms", userId: member.id, weeksAgo: 2, weekday: 1, minutes: minutesForHours(5), billable: true },
    { taskId: "seed-task-cms", userId: member.id, weeksAgo: 2, weekday: 3, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-charts", userId: admin.id, weeksAgo: 3, weekday: 5, minutes: minutesForHours(6), billable: true },
    { taskId: "seed-task-charts", userId: admin.id, weeksAgo: 2, weekday: 4, minutes: minutesForHours(5), billable: true },
    { taskId: "seed-task-charts", userId: admin.id, weeksAgo: 1, weekday: 2, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-onboarding", userId: member.id, weeksAgo: 2, weekday: 5, minutes: minutesForHours(3), billable: true },
    { taskId: "seed-task-onboarding", userId: member.id, weeksAgo: 1, weekday: 1, minutes: minutesForHours(4), billable: true },
    { taskId: "seed-task-onboarding", userId: member.id, weeksAgo: 0, weekday: 3, minutes: minutesForHours(2), billable: true },
    { taskId: "seed-task-api", userId: admin.id, weeksAgo: 1, weekday: 4, minutes: minutesForHours(2), billable: false },
    { taskId: "seed-task-api", userId: admin.id, weeksAgo: 0, weekday: 1, minutes: minutesForHours(3), billable: true },
    { taskId: "seed-task-api", userId: admin.id, weeksAgo: 0, weekday: 2, minutes: minutesForHours(1.5), billable: true },
  ];

  for (const seed of seeds) {
    const date = new Date(today);
    date.setDate(date.getDate() - seed.weeksAgo * 7 - (6 - seed.weekday));
    await prisma.timeEntry.create({
      data: {
        taskId: seed.taskId,
        userId: seed.userId,
        date,
        durationMinutes: seed.minutes,
        billable: seed.billable,
        notes: null,
      },
    });
  }

  // One draft invoice on the website project from a subset of unbilled time.
  const invoicedEntries = await prisma.timeEntry.findMany({
    where: { task: { projectId: website.id }, billable: true, invoiced: false },
    take: 6,
    orderBy: { date: "asc" },
  });

  if (invoicedEntries.length > 0) {
    const hours = invoicedEntries.reduce((sum, e) => sum + e.durationMinutes, 0) / 60;
    const rate = website.billRate ?? 15000;
    const total = Math.round(hours * rate);

    await prisma.invoice.upsert({
      where: { number: "INV-0001" },
      update: {},
      create: {
        number: "INV-0001",
        clientId: acme.id,
        projectId: website.id,
        status: "DRAFT",
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        currency: "USD",
        totalAmount: total,
        lineItems: {
          create: [
            {
              description: "Marketing Website — unbilled time",
              hours,
              rate,
              amount: total,
              timeEntryIds: invoicedEntries.map((e) => e.id),
              sortOrder: 0,
            },
          ],
        },
      },
    });

    await prisma.timeEntry.updateMany({
      where: { id: { in: invoicedEntries.map((e) => e.id) } },
      data: { invoiced: true },
    });
  }

  await prisma.agency.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "Caliber Studio",
      email: "billing@caliber.studio",
      phone: "+1 (555) 010-2030",
      address: "400 Market Street, Suite 120\nPortland, OR 97201",
      taxId: "US-EIN 12-3456789",
      terms: "Payment due within 30 days of the invoice date.",
    },
  });

  await prisma.assignment.upsert({
    where: { id: "seed-assignment-homepage" },
    update: {},
    create: {
      id: "seed-assignment-homepage",
      taskId: "seed-task-homepage",
      userId: member.id,
      startDate: new Date("2026-08-17"),
      endDate: new Date("2026-08-21"),
      durationMinutes: 1500,
      notes: "Homepage build and content pass.",
    },
  });

  await prisma.assignment.upsert({
    where: { id: "seed-assignment-onboarding" },
    update: {},
    create: {
      id: "seed-assignment-onboarding",
      taskId: "seed-task-onboarding",
      userId: admin.id,
      startDate: new Date("2026-08-17"),
      endDate: new Date("2026-08-21"),
      durationMinutes: 900,
      notes: "Onboarding flow, plus review of homepage copy.",
    },
  });

  await prisma.timeOff.upsert({
    where: { id: "seed-timeoff-member" },
    update: {},
    create: {
      id: "seed-timeoff-member",
      userId: member.id,
      startDate: new Date("2026-08-24"),
      endDate: new Date("2026-08-26"),
      label: "Vacation",
    },
  });

  console.log("Seed complete.");
  console.log("Admin login:  admin@caliber.dev / admin1234");
  console.log("Team login:   member@caliber.dev / member1234");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
