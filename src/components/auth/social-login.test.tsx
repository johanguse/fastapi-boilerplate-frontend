import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SocialLogin } from './social-login'

const mockGetOAuthProviders = vi.fn()

vi.mock('@/lib/api', () => ({
  authApi: {
    getOAuthProviders: () => mockGetOAuthProviders(),
  },
}))

vi.mock('@/lib/auth', () => ({
  signIn: {
    social: vi.fn(),
  },
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue?: string) => defaultValue ?? key,
  }),
}))

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('SocialLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetOAuthProviders.mockResolvedValue([
      { id: 'google', name: 'Google', enabled: true },
      { id: 'github', name: 'GitHub', enabled: true },
      { id: 'microsoft', name: 'Microsoft', enabled: false },
      { id: 'apple', name: 'Apple', enabled: false },
    ])
  })

  it('renders only server-enabled providers with type="button"', async () => {
    renderWithQuery(<SocialLogin />)

    await waitFor(() => {
      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(2)
      for (const btn of buttons) {
        expect(btn).toHaveAttribute('type', 'button')
      }
    })
  })

  it('renders nothing when no providers are enabled', async () => {
    mockGetOAuthProviders.mockResolvedValue([
      { id: 'google', name: 'Google', enabled: false },
    ])
    const { container } = renderWithQuery(<SocialLogin />)

    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('renders divider text and applies custom className', async () => {
    renderWithQuery(<SocialLogin className='custom-class' />)

    await waitFor(() => {
      expect(screen.getByTestId('social-login-container')).toHaveClass(
        'custom-class'
      )
      expect(screen.getByText(/or continue with/i)).toBeInTheDocument()
    })
  })
})
