export interface User {
  id: number
  phone: string
  name?: string | null
  verifiedPhone: boolean
}

export interface Session {
  id: string
  userId: number
  expires: Date
}

export interface LoginResponse {
  success: boolean
  error?: string
  user?: {
    id: number
    phone: string
    name?: string | null
  }
}

export interface RegisterResponse {
  success: boolean
  error?: string
}
