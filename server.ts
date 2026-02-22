import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { prisma } from './lib/prisma';
import { authRegisterRoutes } from './src/API/auth/Register';
import { ApplicationsDataRoutes } from './src/API/Application';
import stripe from "./lib/stripe";
import StripeRoutes from './src/API/payment/payment';
import { ProjectRoutes } from './src/API/shiftflow/project/project';
import { TasksRoutes } from './src/API/shiftflow/tasks/tasks';
import { EmployeeRoutes } from './src/API/shiftflow/employee/employee';


const app = Fastify({ logger: true });
app.register(cors, { origin: ['*', "http://shiftflow.localhost:3001"] });

app.register(jwt, {
  secret: process.env.JWT_SECRET || 'supersecret',
});
app.register(stripe);


app.decorate(
  'authenticate',
  async (request: any, reply: any) => {
    try {
      await request.jwtVerify();

      const { id, email } = request.user as {
        id: number;
        email: string;
      };

      const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, email: true, name: true, stripeCustomerId: true },
      });

      if (!user || user.email !== email) {
        reply.code(401).send({ error: 'Invalid token' });
        return;
      }

      // contexte clean
      request.user = user;
    } catch {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  }
);


// Routes
app.get('/users', async () => prisma.user.findMany());

app.get('/me', { preHandler: [app.authenticate] }, async (request: any) => {
  return prisma.user.findUnique({
    where: { id: request.user.id },
    select: { id: true, email: true, name: true },
  });
});

app.get('/ping', async () => ({ result: 'pong' }));

app.register(authRegisterRoutes, { prefix: '/API/auth' });
app.register(ApplicationsDataRoutes, { prefix: '/applications' });
app.register(ProjectRoutes, { prefix: '/projects' });
app.register(TasksRoutes, { prefix: '/tasks' });
app.register(EmployeeRoutes, { prefix: '/employees' });
app.register(StripeRoutes, { prefix: '/payments' });


fastify.listen({
  port: Number(process.env.PORT) || 3000,
  host: '0.0.0.0',
});