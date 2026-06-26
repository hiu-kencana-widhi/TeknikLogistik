import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import axios from 'axios';

// Client-side memory cache for public GET API requests
const cache = new Map<string, { data: any; status: number; statusText: string; headers: any }>();

// Secondary Axios instance to handle actual network requests without caching logic
const networkInstance: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Primary Axios instance exposed to the application
const api: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Configure Custom Cache Adapter for the primary instance
api.defaults.adapter = async function (config: AxiosRequestConfig): Promise<AxiosResponse> {
  const method = config.method?.toLowerCase();
  const isGet = method === 'get';
  
  // Cache only public read-heavy API calls to avoid staleness on private transactions
  const isPublicCacheable = isGet && (
    (config.url ?? '').startsWith('/news') || 
    (config.url ?? '').startsWith('/galleries') || 
    (config.url ?? '').startsWith('/events') ||
    (config.url ?? '').startsWith('/portfolio')
  );

  if (isPublicCacheable) {
    const paramsStr = config.params ? new URLSearchParams(config.params).toString() : '';
    const cacheKey = `${config.url}?${paramsStr}`;
    
    if (cache.has(cacheKey)) {
      const cachedResponse = cache.get(cacheKey)!;
      return {
        ...cachedResponse,
        config: config as any,
        request: undefined,
      } as AxiosResponse;
    }

    // Forward to plain networkInstance to fetch from server
    const response = await networkInstance({
      ...config,
      adapter: undefined, // Force axios to resolve default platform adapter
    });
    
    if (response.status >= 200 && response.status < 300) {
      cache.set(cacheKey, {
        data: response.data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    }
    return response;
  }

  // If a mutation occurs (POST, PUT, DELETE, PATCH), clear public cache to force fresh data fetching
  const isMutation = ['post', 'put', 'delete', 'patch'].includes(method ?? '');
  if (isMutation) {
    cache.clear();
  }

  // Forward non-cached requests to networkInstance
  return networkInstance({
    ...config,
    adapter: undefined,
  });
};

// Request Interceptor: Attach Sanctum API Token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Auth Errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (typeof window !== 'undefined') {
        // Clear local storage and redirect if unauthorized
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
