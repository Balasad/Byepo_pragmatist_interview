export interface ApiResponse<T> {
  data?: T;
  error?: string;
  errors?: Array<{ path: string[]; message: string }>;
}

export async function apiRequest<T>(
  url: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: any,
  token?: string
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const authToken = token || localStorage.getItem('token');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        error: data.error || 'Something went wrong',
        errors: data.errors,
      };
    }

    return { data };
  } catch (error: any) {
    return { error: error.message || 'Network request failed' };
  }
}
