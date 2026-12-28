export interface AuthUser {
  id: string;
  name: string;
  email: string;
  university?: string;
  course?: string;
  semester?: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  university?: string;
  course?: string;
  semester?: string;
  avatar?: string;
}

export interface AuthResponse {
  user: AuthUser;
  csrfToken: string;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    fieldErrors?: Record<string, string[]>;
  };
}
