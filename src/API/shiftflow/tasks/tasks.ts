import { FastifyInstance } from "fastify";
import { prisma } from "../../../../lib/prisma";

interface NewTaskBody {
  title: string;
  userId: number;
  status: string;
  role: string;
  startTime: Date;
  endTime: Date;
}

export async function TasksRoutes(app: FastifyInstance) {
  app.post("/NewTask", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    try {
      const { projectId, data } = request.body as { projectId: number; data: NewTaskBody };

      // Vérifier que le projet existe
      const project = await prisma.project.findUnique({ where: { id: projectId } });
      if (!project) return reply.status(404).send({ success: false, error: "Project not found" });

      // Vérifier que l'utilisateur appartient au projet
      const userProject = await prisma.userProject.findFirst({
        where: {
          userId: data.userId,
          projectId: projectId
        }
      });
      if (!userProject) return reply.status(403).send({ success: false, error: "User not assigned to this project" });

      // Vérifier que l'utilisateur courant a le droit de créer une tâche
      if (project.creatorId !== request.user.id) {
        return reply.status(403).send({ success: false, error: "Not authorized to add tasks to this project" });
      }

      // Créer la tâche
      const task = await prisma.task.create({
        data: {
          role: data.title,
          startTime: data.startTime,
          endTime: data.endTime,
          status: data.status,
          projectId: project.id,
          userId: userProject.userId
        }
      });

      return reply.send({ success: true, task });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ success: false, error: "Internal server error" });
    }
  });

  app.get("/GetTaskByProjects", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { user } = request as { user: any };

    const tasks = await prisma.task.findMany({ where: { userId: user.id } });

    return tasks;
  });

  app.post("/ModifyTask", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { user } = request as { user: any };
    const { data } = request.body as { data: any };
    console.log(data);

    const task = await prisma.task.findFirst({ where: { id: data.taskId } });

    if (task?.userId != user.id) {
      //verify if its the admin of the company
      const company = await prisma.project.findFirst({ where: { creatorId: user.id, id: task?.projectId } });
      if (!company) {
        return reply.status(401).send({ error: "not authorized" });
      }
    }

    await prisma.task.update({
      where: { id: task?.id },
      data: {
        endTime: data.endTime,
        startTime: data.startTime,
        status: data.status
      }
    })

    return reply.status(200).send({ message: "ok" });

  });

  app.post("/ModifyTaskAdmin", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const { user } = request as { user: any };
    const { data } = request.body as { data: any };
    console.log(data);

    const task = await prisma.task.findFirst({ where: { id: data.taskId } });


    //verify if its the admin of the company
    const company = await prisma.project.findFirst({ where: { creatorId: user.id, id: task?.projectId } });
    if (!company) {
      return reply.status(401).send({ error: "not authorized" });
    }


    await prisma.task.update({
      where: { id: task?.id },
      data: {
        userId: data.userId,
        role: data.title,
        endTime: data.endTime,
        startTime: data.startTime,
        status: data.status
      }
    })

    return reply.status(200).send({ message: "ok" });

  });
}
