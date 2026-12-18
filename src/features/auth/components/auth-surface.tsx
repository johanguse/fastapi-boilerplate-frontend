import type * as React from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Shared card surface for auth screens so entry and transactional pages carry
 * identical elevation, border contrast, and vertical rhythm.
 */
export function AuthCard({
  className,
  ...props
}: React.ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        'gap-5 border-border/80 bg-card shadow-ds-card dark:border-border',
        className
      )}
      {...props}
    />
  )
}

type StatusTone = 'primary' | 'success' | 'destructive' | 'muted'

const TONE_CLASSES: Record<StatusTone, string> = {
  primary: 'bg-primary/10 text-primary ring-1 ring-primary/15',
  success: 'bg-success/10 text-success ring-1 ring-success/20',
  destructive: 'bg-destructive/10 text-destructive ring-1 ring-destructive/20',
  muted: 'bg-muted text-muted-foreground ring-1 ring-border',
}

interface AuthStatusBadgeProps {
  readonly tone?: StatusTone
  readonly children: React.ReactNode
  readonly className?: string
}

/** Dark-safe, theme-tokenized circular icon frame for transactional auth states. */
export function AuthStatusBadge({
  tone = 'primary',
  children,
  className,
}: AuthStatusBadgeProps) {
  return (
    <div
      className={cn(
        'mx-auto mb-3 flex size-12 items-center justify-center rounded-full',
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </div>
  )
}
