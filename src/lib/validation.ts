import { z } from 'zod'

export const MAX_TICKETS_PER_BOOKING = 10

export const nameSchema = z.string().trim().min(2).max(60)

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/)

export const ticketsSchema = z.number().int().min(1).max(MAX_TICKETS_PER_BOOKING)
