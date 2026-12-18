import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, vi } from 'vitest'
import '@testing-library/jest-dom'

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Setup global mocks before all tests
beforeAll(() => {
  // Node 25+ exposes a stub global localStorage without methods when --localstorage-file
  // is not passed; ensure a working in-memory Storage implementation in tests.
  if (typeof globalThis.localStorage?.clear !== 'function') {
    const store = new Map<string, string>()
    const memoryStorage: Storage = {
      get length() {
        return store.size
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key)
      },
      setItem: (key: string, value: string) => {
        store.set(key, String(value))
      },
    }
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryStorage,
      writable: true,
      configurable: true,
    })
  }

  // Mock window.URL.createObjectURL and revokeObjectURL
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
  globalThis.URL.revokeObjectURL = vi.fn()

  // Mock FileReader
  class MockFileReader {
    result: string | ArrayBuffer | null = null
    onload: ((this: FileReader, ev: ProgressEvent<FileReader>) => void) | null =
      null
    onerror:
      | ((this: FileReader, ev: ProgressEvent<FileReader>) => void)
      | null = null
    readyState = 0

    readAsDataURL(_blob: Blob) {
      this.readyState = 2
      this.result = 'data:image/png;base64,mock-base64-data'
      if (this.onload) {
        const event = {
          target: { result: this.result },
        } as ProgressEvent<FileReader>
        this.onload.call(this as unknown as FileReader, event)
      }
    }

    readAsText() {
      this.readyState = 2
      this.result = 'mock text data'
      if (this.onload) {
        const event = {
          target: { result: this.result },
        } as ProgressEvent<FileReader>
        this.onload.call(this as unknown as FileReader, event)
      }
    }

    abort() {
      this.readyState = 0
    }

    // biome-ignore lint: Mock method needs empty implementation
    addEventListener() {}
    // biome-ignore lint: Mock method needs empty implementation
    removeEventListener() {}
    dispatchEvent() {
      return true
    }
  }

  globalThis.FileReader = MockFileReader as unknown as typeof FileReader
})

// Mock i18n globally
vi.mock('@/lib/i18n', () => ({
  default: {
    t: (key: string, defaultValue?: string) => defaultValue ?? key,
    use: vi.fn(),
    init: vi.fn(),
  },
}))

// Mock react-i18next globally
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue?: string) => defaultValue ?? key,
    i18n: {
      language: 'en',
      changeLanguage: vi.fn(),
    },
  }),
  initReactI18next: {
    type: '3rdParty',
    init: vi.fn(),
  },
}))

// Mock TanStack Router globally to prevent navigation errors
vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-router')>(
    '@tanstack/react-router'
  )
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useRouter: () => ({
      navigate: vi.fn(),
    }),
    useRouterState: () => ({
      location: {
        pathname: '/',
        search: '',
        hash: '',
      },
    }),
  }
})
