// Token de sessão mantido exclusivamente em memória (nunca gravado em localStorage/sessionStorage)
let inMemoryAuthToken: string | null = null;

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function clearAuthToken(): void {
  inMemoryAuthToken = null;
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-CRM-Client': '1',
    ...(extra || {})
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}
