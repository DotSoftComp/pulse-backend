import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../../lib/prisma';

/**
 * JWT authentication middleware
 *
 * - Verifies the JWT from Authorization header
 * - Checks user exists in DB
 * - Injects validated user into request.user
 * - Throws 401 if token is invalid/expired or user not found
 */
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();

    const { id, email } = request.user as { id: number; email: string };

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, stripeCustomerId: true },
    });

    if (!user || user.email !== email) {
      reply.code(401).send({ error: 'Invalid token', email, user });
      return;
    }

    // Inject a clean, validated user object
    request.user = user;
  } catch {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}
