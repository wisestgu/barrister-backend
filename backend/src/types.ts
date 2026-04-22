export interface ChatRequest {
  message: string;
  language: 'en' | 'pidgin' | 'hausa' | 'yoruba';
  context?: string;
  caseType: 'police' | 'landlord' | 'workplace' | 'efcc' | 'general';
}

export interface LetterRequest {
  caseDescription: string;
  recipientName: string;
  recipientTitle: string;
  recipientOffice: string;
  language: 'en' | 'pidgin' | 'hausa' | 'yoruba';
  letterType: 'petition' | 'complaint' | 'demand' | 'appeal';
  caseType: 'police' | 'landlord' | 'workplace' | 'efcc' | 'general';
}

export interface TranscribeRequest {
  audioUrl?: string;
  audioBase64?: string;
}

export interface TranscribeResponse {
  text: string;
  duration?: number;
}

export interface ErrorResponse {
  error: string;
  code?: string;
}
