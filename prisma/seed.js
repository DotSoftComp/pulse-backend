const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./generated/prisma/client.js');

const connectionString = "postgresql://postgres:Michel!06112019@localhost:5432/PulseDB"

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Seeding database...");

  // Clean previous data
  await prisma.task.deleteMany();
  await prisma.projectCost.deleteMany();
  await prisma.projectRevenue.deleteMany();
  await prisma.userProject.deleteMany();
  await prisma.project.deleteMany();

  /* ───────────────────────────────────────
     USERS
  ─────────────────────────────────────── */
//   const users = await prisma.user.createMany({
//     data: [
//       { id: 1, email: "founder@agency.com", name: "Alex Martin", password: "hashed_pw" },
//       { id: 2, email: "lead.dev@agency.com", name: "Lead Developer", password: "hashed_pw" },
//       { id: 3, email: "backend@agency.com", name: "Backend Dev", password: "hashed_pw" },
//       { id: 4, email: "designer@agency.com", name: "Product Designer", password: "hashed_pw" },
//       { id: 5, email: "pm@agency.com", name: "Project Manager", password: "hashed_pw" }
//     ]
//   });

  /* ───────────────────────────────────────
     PROJECT
  ─────────────────────────────────────── */
  const today = new Date();
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(today.getMonth() - 3);

  const project = await prisma.project.create({
    data: {
      id: 1,
      name: "Pulse SaaS Platform",
      icon: "🚀",
      createdAt: threeMonthsAgo,
      creatorId: 1,
      initialBudget: 54000,
      projectedMargin: 18000,
      estimatedRemainingTask: 12,
      estimatedRemainingHours: 180,
      revenueModel: "recurring"
    }
  });

  /* ───────────────────────────────────────
     USER PROJECT ROLES
  ─────────────────────────────────────── */
  await prisma.userProject.createMany({
    data: [
      { userId: 1, projectId: 1, role: "Founder", hourlyRate: 0 },
      { userId: 2, projectId: 1, role: "Lead Dev", hourlyRate: 65 },
      { userId: 3, projectId: 1, role: "Backend Dev", hourlyRate: 55 },
      { userId: 4, projectId: 1, role: "Designer", hourlyRate: 50 },
      { userId: 5, projectId: 1, role: "Project Manager", hourlyRate: 60 }
    ]
  });

  /* ───────────────────────────────────────
     REVENUES (recurring monthly)
  ─────────────────────────────────────── */
  const revenues = [];
  for (let i = 0; i < 3; i++) {
    const revenueDate = new Date(threeMonthsAgo);
    revenueDate.setMonth(revenueDate.getMonth() + i);
    revenueDate.setDate(20); // vers le 20 de chaque mois
    revenues.push({
      projectId: 1,
      description: `Abonnements clients - Mois ${i+1}`,
      amount: 4500,
      createdAt: revenueDate
    });
  }
  await prisma.projectRevenue.createMany({ data: revenues });

  /* ───────────────────────────────────────
     COSTS (répartis sur 3 mois)
  ─────────────────────────────────────── */
  const costs = [
    { description: "AWS Hosting", amount: 300 },
    { description: "Vercel Pro", amount: 80 },
    { description: "Figma + SaaS tools", amount: 100 },
    { description: "Marketing ads tests", amount: 266.67 }
  ];
  const projectCosts = [];
  for (let month = 0; month < 3; month++) {
    const costDate = new Date(threeMonthsAgo);
    costDate.setMonth(costDate.getMonth() + month);
    costs.forEach(c => {
      projectCosts.push({
        projectId: 1,
        description: `${c.description} - Mois ${month+1}`,
        amount: c.amount,
        createdAt: costDate
      });
    });
  }
  await prisma.projectCost.createMany({ data: projectCosts });

  /* ───────────────────────────────────────
     TASKS (avec horaires précis)
  ─────────────────────────────────────── */
  const tasks = [];
  function addTask(userId, startHour, durationHours, status, offsetDays) {
    const start = new Date(threeMonthsAgo);
    start.setDate(start.getDate() + offsetDays);
    start.setHours(startHour, 0, 0, 0);
    const end = new Date(start);
    end.setHours(end.getHours() + durationHours);

    tasks.push({
      projectId: 1,
      userId,
      startTime: start,
      endTime: end,
      status
    });
  }

  // Completed tasks (~3 mois)
  for (let i = 0; i < 15; i++) addTask(3, 9, 6, "completed", i * 2); // Backend Dev
  for (let i = 0; i < 12; i++) addTask(2, 10, 5, "completed", i * 3); // Lead Dev
  for (let i = 0; i < 8; i++) addTask(4, 11, 5, "completed", i * 4); // Designer
  for (let i = 0; i < 7; i++) addTask(5, 8, 4, "completed", i * 5);  // PM

  // In-progress
  for (let i = 0; i < 8; i++) addTask(3, 9, 4, "in_progress", 80 + i);

  // Pending
  for (let i = 0; i < 10; i++) addTask(2, 10, 3, "pending", 100 + i);

  await prisma.task.createMany({ data: tasks });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
