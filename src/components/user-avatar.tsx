import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  readonly name?: string | null
  readonly email?: string | null
  readonly image?: string | null
  readonly className?: string
  readonly fallbackClassName?: string
}

function computeInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'U'
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

/**
 * Displays a user's profile image when available and falls back to clean
 * deterministic initials rather than a hardcoded placeholder asset.
 */
export function UserAvatar({
  name,
  email,
  image,
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const label = name?.trim() || email?.trim() || 'User'
  const initials = computeInitials(name, email)

  return (
    <Avatar className={cn('h-8 w-8 rounded-lg', className)}>
      {image ? <AvatarImage src={image} alt={label} /> : null}
      <AvatarFallback
        className={cn(
          'rounded-lg bg-primary/10 font-medium text-primary text-xs',
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  )
}
