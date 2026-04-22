/**
 * Sample Client Utility for Barrister Claude API
 * This shows how to use the backend API from your frontend
 */

const API_BASE_URL = 'http://localhost:3001';
const INTERNAL_SECRET = 'your_internal_secret_here'; // Set this from .env

/**
 * Stream legal advice from Claude
 */
export async function* streamChat(message: string, language: 'en' | 'pidgin' | 'hausa' | 'yoruba' = 'en', context?: string) {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': INTERNAL_SECRET,
    },
    body: JSON.stringify({ message, language, context }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to get chat response');
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.done) {
            return; // Stream complete
          }
          if (data.text) {
            yield data.text;
          }
          if (data.error) {
            throw new Error(data.error);
          }
        } catch (e) {
          // Skip invalid JSON lines
        }
      }
    }
  }
}

/**
 * Example: Chat with streaming in React
 */
export async function useChatStream(
  message: string,
  language: 'en' | 'pidgin' | 'hausa' | 'yoruba' = 'en',
  onChunk: (text: string) => void,
  onError: (error: Error) => void
) {
  try {
    for await (const chunk of streamChat(message, language)) {
      onChunk(chunk);
    }
  } catch (error) {
    onError(error instanceof Error ? error : new Error('Unknown error'));
  }
}

/**
 * Stream a generated legal letter
 */
export async function* streamLetter(
  caseDescription: string,
  recipientName: string,
  recipientTitle: string,
  recipientOffice: string,
  language: 'en' | 'pidgin' | 'hausa' | 'yoruba' = 'en',
  letterType: 'petition' | 'complaint' | 'demand' | 'appeal' = 'petition'
) {
  const response = await fetch(`${API_BASE_URL}/api/generate-letter`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': INTERNAL_SECRET,
    },
    body: JSON.stringify({
      caseDescription,
      recipientName,
      recipientTitle,
      recipientOffice,
      language,
      letterType,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate letter');
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.done) {
            return;
          }
          if (data.text) {
            yield data.text;
          }
          if (data.error) {
            throw new Error(data.error);
          }
        } catch (e) {
          // Skip invalid JSON lines
        }
      }
    }
  }
}

/**
 * Transcribe voice note to text
 */
export async function transcribeAudio(audioUrl: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/transcribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': INTERNAL_SECRET,
    },
    body: JSON.stringify({ audioUrl }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to transcribe audio');
  }

  const data = await response.json();
  return data.text;
}

/**
 * Transcribe base64 encoded audio
 */
export async function transcribeBase64Audio(audioBase64: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/transcribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': INTERNAL_SECRET,
    },
    body: JSON.stringify({ audioBase64 }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to transcribe audio');
  }

  const data = await response.json();
  return data.text;
}

/**
 * React Hook Example: useChat
 */
export function useBarristerChat() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [response, setResponse] = React.useState('');
  const [error, setError] = React.useState<Error | null>(null);

  const chat = React.useCallback(
    async (message: string, language: 'en' | 'pidgin' | 'hausa' | 'yoruba' = 'en') => {
      setIsLoading(true);
      setResponse('');
      setError(null);

      try {
        for await (const chunk of streamChat(message, language)) {
          setResponse((prev) => prev + chunk);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { chat, response, isLoading, error };
}

/**
 * React Hook Example: useLetterGeneration
 */
export function useLetterGeneration() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [letter, setLetter] = React.useState('');
  const [error, setError] = React.useState<Error | null>(null);

  const generateLetter = React.useCallback(
    async (
      caseDescription: string,
      recipientName: string,
      recipientTitle: string,
      recipientOffice: string,
      language: 'en' | 'pidgin' | 'hausa' | 'yoruba' = 'en',
      letterType: 'petition' | 'complaint' | 'demand' | 'appeal' = 'petition'
    ) => {
      setIsLoading(true);
      setLetter('');
      setError(null);

      try {
        for await (const chunk of streamLetter(
          caseDescription,
          recipientName,
          recipientTitle,
          recipientOffice,
          language,
          letterType
        )) {
          setLetter((prev) => prev + chunk);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { generateLetter, letter, isLoading, error };
}
