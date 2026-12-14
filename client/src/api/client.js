import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5050/api').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tripmate_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('tripmate_token');
        localStorage.removeItem('tripmate_user');
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Stream multi-agent trip generation over SSE using fetch + ReadableStream.
 * Calls onProgress(eventPayload) on each agent transition and resolves with the saved Trip.
 */
export async function streamTripGeneration(payload, onProgress) {
  const token = localStorage.getItem('tripmate_token');
  const response = await fetch(`${API_BASE_URL}/trips/generate/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errData = await response.json();
      if (errData?.message) message = errData.message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error('Streaming is not supported by your browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let finalTrip = null;

  const processBlock = (block) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    const parsed = JSON.parse(rawData);

    if (eventName === 'progress') {
      onProgress?.(parsed);
    } else if (eventName === 'complete') {
      finalTrip = parsed.trip;
    } else if (eventName === 'error') {
      throw new Error(parsed.message || 'Multi-agent generation failed.');
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let separatorIdx;
    while ((separatorIdx = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, separatorIdx).trim();
      buffer = buffer.slice(separatorIdx + 2);
      if (block) processBlock(block);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer.trim());
  }

  if (!finalTrip) {
    throw new Error('Trip generation ended without returning a saved trip.');
  }

  return finalTrip;
}

export { API_BASE_URL };
export default api;
