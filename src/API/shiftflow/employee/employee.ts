import { FastifyInstance } from "fastify";
import { prisma } from "../../../../lib/prisma";

export async function EmployeeRoutes(app: FastifyInstance) {
  app.post(
    "/AddEmployeeToProject",
    { preHandler: [app.authenticate] },
    async (request: any, reply) => {
      try {
        const { email, role, hourlyRate, projectId } = request.body as {
          email: string;
          role: string;
          hourlyRate: number;
          projectId: number;
        };

        // 1️⃣ Vérifier user
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return reply.status(404).send({ success: false, error: "User not found" });

        // 2️⃣ Vérifier projet
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) return reply.status(404).send({ success: false, error: "Project not found" });

        // 3️⃣ Vérifier permission
        if (project.creatorId !== request.user.id) {
          return reply.status(403).send({ success: false, error: "User not authorized to modify project" });
        }

        // 4️⃣ Ajouter ou mettre à jour l'employé dans le projet
        await prisma.userProject.upsert({
          where: {
            userId_projectId: { userId: user.id, projectId: project.id } // composite unique key
          },
          create: {
            userId: user.id,
            projectId: project.id,
            role,
            hourlyRate
          },
          update: {
            role,
            hourlyRate
          }
        });

        // 5️⃣ Retour succès
        return reply.send({ success: true, message: "Employee added/updated successfully" });
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ success: false, error: "Internal server error" });
      }
    }
  );
}
