import { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from '../../../lib/prisma';
import { HasApplicationAccess } from '../shiftflow/Utilities/Utils';


export default async function StripeRoutes(app: FastifyInstance) {

app.post('/sub/check-shiftflow', { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const userId = request.user.id;
    const userEmail = request.user.email;
    const hasAccess = await HasApplicationAccess(app, request.user, 'SHIFTFLOW_PRODUCT_ID', 'SHIFTFLOW_PRICE_ID');
    return { hasAccess };
});

app.post('/CreatePortalSession', { preHandler: [app.authenticate] }, async (req: any, res: any) => {
  const { customerId } = req.body;

  const session = await app.stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.FRONTEND_URL}/dashboard`,
  });

  res.send({ url: session.url });
});

app.post('/sub/shiftflow', { preHandler: [app.authenticate] }, async (request: any, reply) => {
    
    const userId = request.user.id;
    const userEmail = request.user.email;
    const hasAccess = await HasApplicationAccess(app, request.user, 'SHIFTFLOW_PRODUCT_ID', 'SHIFTFLOW_PRICE_ID');

    if(hasAccess) {
        return reply.code(400).send({ error: 'User already has ShiftFlow access' })
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return reply.code(401).send({ error: 'Unauthorized' })
    }

    
    const SHIFTFLOW_PRICE_ID = process.env.SHIFTFLOW_PRICE_ID
    if (!SHIFTFLOW_PRICE_ID) {
      throw new Error('SHIFTFLOW_PRICE_ID not set in env')
    }

    let stripeCustomerId = user.stripeCustomerId;

    if (!stripeCustomerId) {
      const customer = await app.stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id,
        },
      });
    
      stripeCustomerId = customer.id;
    
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId },
      });
    }

    
    const session = await app.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: stripeCustomerId,
      line_items: [
        {
          price: SHIFTFLOW_PRICE_ID,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: 14,
      },
      success_url: `${process.env.FRONTEND_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/subscription/cancel`,
    })

    
    return { url: session.url }
  })
};