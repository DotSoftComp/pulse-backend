import fp from 'fastify-plugin';
import Stripe from 'stripe';

export default fp(async (fastify) => {
    
const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  throw new Error('STRIPE_SECRET_KEY is missing');
}
  const stripe = new Stripe(key, {
    apiVersion: '2025-12-15.clover',
  })

  fastify.decorate('stripe', stripe)
})


