// src/API/auth/register.ts
import { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from '../../../../lib/prisma';
import { HasApplicationAccess } from '../Utilities/Utils';

interface NewProjectBody {
  name: string;
  icon?: string;
}


export async function ProjectRoutes(app: FastifyInstance) {
  app.get("/MyProjects", { preHandler: [app.authenticate] }, async (request: any) => {
    const projects = await prisma.project.findMany({
      where: { creatorId: request.user.id },
      include: {
        users: {
          include: { user: true }
        },
        tasks: true,
        costs: true,
        revenues: true
      }
    });

    return projects;
  });
  app.post("/ModifySettings", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const {projectId, values} = request.body as {projectId: number, values: {
      initialBudget: number;
      projectedMargin: number;
      estimatedRemainingTask: number;
      estimatedRemainingHours: number;
      revenueModel: string;
    }};
    
    const project = await prisma.project.findFirst({where: {id: projectId}});
    if(!project) return reply.status(404).send({error: "not found"});
    if(project?.creatorId != request.user.id) return reply.status(401).send("unauthorized");

    await prisma.project.update({
      where: {id: projectId}, 
      data: {
        initialBudget: values.initialBudget,
        projectedMargin: values.projectedMargin,
        estimatedRemainingHours: values.estimatedRemainingHours,
        estimatedRemainingTask: values.estimatedRemainingTask,
        revenueModel: values.revenueModel
      }})
  });

  // Créer un nouveau projet
  app.post<{ Body: NewProjectBody }>("/NewProject", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { name, icon } = request.body;

    if (!name) {
      return reply.status(400).send({ error: "Le nom du projet est obligatoire" });
    }

    const newProject = await prisma.project.create({
      data: {
        name,
        icon,
        creator: { connect: { id: request.user.id } }
      }
    });

    return newProject;
  });

  app.post("/AddFinance", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { data, projectId } = request.body as { data: any, projectId: number };

    const project = await prisma.project.findFirst({ where: { id: projectId } });

    if (!project) return reply.status(404).send({ error: "Project not found" });
    if (project.creatorId != request.user.id) return reply.status(401).send({ error: "Unauthorized" });

    if (data.type === "cost") {
      await prisma.projectCost.create({
        data: {
          projectId: projectId,
          description: data.description,
          amount: data.amount
        }
      })
    }
    else {
      await prisma.projectRevenue.create({
        data: {
          projectId: projectId,
          description: data.description,
          amount: data.amount
        }
      })
    }

  });

  app.post("/modifyUserData", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { form, userId, projectId } = request.body as { form: { hourlyRate: number, role: string }, userId: number, projectId: number };

    const project = await prisma.project.findFirst({ where: { id: projectId } });
    const userProject = await prisma.userProject.findFirst({ where: { userId: userId, projectId: projectId } });

    if (request.user.id !== project?.creatorId) return reply.status(401).send({ error: "user is not admin of project" });

    await prisma.userProject.update({
      where: {
        userId_projectId: {
          userId,
          projectId
        }
      },
      data: {
        hourlyRate: form.hourlyRate,
        role: form.role
      }
    });

    return reply.status(200).send({message: "ok"});

  })
}
