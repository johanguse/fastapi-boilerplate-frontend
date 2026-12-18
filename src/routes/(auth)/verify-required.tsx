import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod/v4'
import { VerifyRequired } from '@/features/auth/verify-required'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

function VerifyRequiredRoute() {
  const { redirect } = Route.useSearch()
  return <VerifyRequired redirectTo={redirect} />
}

export const Route = createFileRoute('/(auth)/verify-required')({
  component: VerifyRequiredRoute,
  validateSearch: searchSchema,
})
