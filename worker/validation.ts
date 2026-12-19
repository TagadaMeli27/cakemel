import { zValidator } from '@hono/zod-validator'
import type { ValidationTargets } from 'hono'
import type { ZodType } from 'zod'

/** Valide la requête et répond 400 avec le détail des erreurs si elle est incorrecte. */
export const valider = <T extends ZodType, Target extends keyof ValidationTargets>(
  target: Target,
  schema: T,
) =>
  zValidator(target, schema, (result, c) => {
    if (!result.success) {
      return c.json({ error: 'validation', details: result.error.issues }, 400)
    }
  })
