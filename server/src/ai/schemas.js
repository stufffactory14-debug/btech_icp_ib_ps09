import { z } from 'zod';

export const PrivateEval = z.object({
  team: z.number().int().min(1).max(10),
  market: z.number().int().min(1).max(10),
  traction: z.number().int().min(1).max(10),
  unitEconomics: z.number().int().min(1).max(10),
  valuation: z.number().int().min(1).max(10),
  concerns: z.array(z.string())
}).strict();

const royaltySchema = z.object({
  perUnit: z.number().positive(),
  recoveryCap: z.number().positive()
}).strict();

const debtSchema = z.object({
  interestPct: z.number().nonnegative(),
  tenureMonths: z.number().int().positive()
}).strict();

export const Offer = z.object({
  type: z.enum(['EQUITY', 'DEBT', 'ROYALTY', 'MIXED']),
  amount: z.number().positive(),
  equityPct: z.number().min(0).max(49),
  royalty: royaltySchema.optional(),
  debt: debtSchema.optional(),
  conditions: z.array(z.string())
}).strict().superRefine((offer, context) => {
  if (['ROYALTY', 'MIXED'].includes(offer.type) && !offer.royalty) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['royalty'],
      message: `${offer.type} offers require royalty terms`
    });
  }

  if (['DEBT', 'MIXED'].includes(offer.type) && !offer.debt) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['debt'],
      message: `${offer.type} offers require debt terms`
    });
  }
});

export const SharkMove = z.object({
  sharkId: z.string().min(1),
  move: z.enum(['QUESTION', 'REACTION', 'OFFER', 'OUT', 'COUNTER']),
  say: z.string().min(1),
  offer: Offer.optional(),
  privateEval: PrivateEval
}).strict();

const convertSchema = (schema) => {
  const definition = schema._def;

  switch (definition.typeName) {
    case z.ZodFirstPartyTypeKind.ZodEffects:
    case z.ZodFirstPartyTypeKind.ZodBranded:
      return convertSchema(definition.schema ?? definition.type);
    case z.ZodFirstPartyTypeKind.ZodOptional:
      return convertSchema(definition.innerType);
    case z.ZodFirstPartyTypeKind.ZodDefault:
      return convertSchema(definition.innerType);
    case z.ZodFirstPartyTypeKind.ZodObject: {
      const shape = definition.shape();
      const properties = {};
      const required = [];

      for (const [key, value] of Object.entries(shape)) {
        properties[key] = convertSchema(value);
        if (value._def.typeName !== z.ZodFirstPartyTypeKind.ZodOptional
          && value._def.typeName !== z.ZodFirstPartyTypeKind.ZodDefault) {
          required.push(key);
        }
      }

      return {
        type: 'object',
        properties,
        required,
        additionalProperties: false
      };
    }
    case z.ZodFirstPartyTypeKind.ZodNumber: {
      const result = { type: 'number' };
      for (const check of definition.checks) {
        if (check.kind === 'int') result.type = 'integer';
        if (check.kind === 'min') {
          result[check.inclusive === false ? 'exclusiveMinimum' : 'minimum'] = check.value;
        }
        if (check.kind === 'max') {
          result[check.inclusive === false ? 'exclusiveMaximum' : 'maximum'] = check.value;
        }
      }
      return result;
    }
    case z.ZodFirstPartyTypeKind.ZodString: {
      const result = { type: 'string' };
      for (const check of definition.checks) {
        if (check.kind === 'min') result.minLength = check.value;
        if (check.kind === 'max') result.maxLength = check.value;
      }
      return result;
    }
    case z.ZodFirstPartyTypeKind.ZodArray:
      return { type: 'array', items: convertSchema(definition.type) };
    case z.ZodFirstPartyTypeKind.ZodEnum:
      return { type: 'string', enum: definition.values };
    case z.ZodFirstPartyTypeKind.ZodLiteral:
      return { const: definition.value };
    default:
      throw new TypeError(`Unsupported Zod schema type: ${definition.typeName}`);
  }
};

export const toJsonSchema = (schema) => convertSchema(schema);

export const PrivateEvalJsonSchema = toJsonSchema(PrivateEval);
export const OfferJsonSchema = toJsonSchema(Offer);
export const SharkMoveJsonSchema = toJsonSchema(SharkMove);
