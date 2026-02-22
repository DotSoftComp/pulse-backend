// src/API/auth/register.ts
import { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from '../../lib/prisma';
import { HasApplicationAccess } from './shiftflow/Utilities/Utils';

export async function ApplicationsDataRoutes(app: FastifyInstance) {
    app.get('/all', { preHandler: [app.authenticate] }, async (request: any) => {
        const apps = await prisma.application.findMany();
        const enrichedApps = await Promise.all(
            apps.map(async (element) => {
                const hasAccess = await HasApplicationAccess(
                    app,
                    request.user,
                    element.productId,
                    element.productPrice
                );

                return {
                    ...element,
                    isSub: hasAccess,
                };
            })
        );

        return enrichedApps;
    });
}

