import 'fastify';
import Stripe from 'stripe'

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: any;
    stripe: Stripe;
  }
}

export {};