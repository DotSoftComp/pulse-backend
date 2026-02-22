
import { FastifyInstance } from 'fastify';
import { prisma } from '../../../../lib/prisma';

export async function isUserAdmin(
    userId: number,
    companyId: number
): Promise<boolean> {

    // const company = await prisma.project.findUnique({
    //     where: { id: companyId },
    //     select: { creatorId: true }
    // });

    // if (!company) return false;

    return true;
}


export async function HasApplicationAccess(
  app: FastifyInstance,
  user: {
    id: number
    stripeCustomerId: string | null
  },
  productEnv: string,
  priceEnv: string
): Promise<boolean> {

  if (!user.stripeCustomerId) return false

  const ACCESS_TTL = 1 * 24 * 60 * 60 * 1000
  const validUntil = new Date(Date.now() + ACCESS_TTL)
  const now = Date.now()

  const access = await prisma.activeSubscription.findUnique({
    where: {
        userId: user.id,
        productKey: process.env[productEnv]!
      
    }
  })

  // ---------- 1. Accès local valide ----------
  if (access && now - access.updatedAt.getTime() < ACCESS_TTL && access.validUntil > new Date()) {
    return true
  }

  // ---------- 2. Refresh depuis Stripe ----------
  try {
  const activeSubs = await app.stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: 'active',
    limit: 50
  })

  const trialingSubs = await app.stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: 'trialing',
    limit: 50
  })

  const allSubs = [...activeSubs.data, ...trialingSubs.data]

  const hasAccess = allSubs.some(sub =>
    sub.items.data.some(item =>
      item.price.id === process.env[priceEnv]
    )
  )


    if (!hasAccess) return false

    // ---------- 3. Persist droit métier ----------
    await prisma.activeSubscription.upsert({
      where: {
          userId: user.id,
          productKey: process.env[productEnv]!
        
      },
      update: {
        updatedAt: new Date()
      },
      create: {
        userId: user.id,
        productKey: process.env[productEnv]!,
        priceKey: process.env[priceEnv]!,
        updatedAt: new Date(),
        validUntil: validUntil
      }
    })

    return true

  } catch (err) {
    console.error('[Stripe] entitlement refresh failed', err)
    return false
  }
}


