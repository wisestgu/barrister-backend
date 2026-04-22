/**
 * Content Extractor
 * Extracts relevant sections from law documents based on keywords and case type
 */

interface ExtractedContent {
  document: string;
  content: string;
  relevantSections: string[];
}

const KEYWORD_GROUPS: Record<string, string[]> = {
  police: [
    'arrest',
    'detention',
    'warrant',
    'interrogation',
    'police',
    'statement',
    'confession',
    'bail',
    'charge',
    'suspect',
    'search',
    'seizure',
    'investigation',
  ],
  landlord: [
    'tenant',
    'landlord',
    'rent',
    'eviction',
    'deposit',
    'notice',
    'repair',
    'maintenance',
    'lease',
    'property',
    'quiet enjoyment',
    'distress',
  ],
  workplace: [
    'employer',
    'employee',
    'wage',
    'salary',
    'dismissal',
    'termination',
    'hours',
    'leave',
    'injury',
    'compensation',
    'safety',
    'contract',
    'severance',
    'gratuity',
  ],
  efcc: [
    'fraud',
    'money laundering',
    'corruption',
    'economic',
    'financial crimes',
    'scam',
    'ponzi',
    'investigation',
    'prosecution',
    'assets',
  ],
  general: [
    'right',
    'law',
    'constitution',
    'fundamental',
    'justice',
    'court',
    'legal',
    'statutory',
  ],
};

const CASE_TYPE_TO_DOCUMENT: Record<string, string> = {
  police: 'Police-Act-2020.pdf',
  landlord: 'Tenancy-Law-2011.pdf',
  workplace: 'Labour-Act.pdf',
  efcc: 'EFCC-ACT, 2004.pdf',
  general: '1999 Constitution.pdf',
};

/**
 * Get the document name for a case type
 */
export function getDocumentForCaseType(caseType: string): string | null {
  return CASE_TYPE_TO_DOCUMENT[caseType] || null;
}

/**
 * Get keywords for a case type
 */
export function getKeywordsForCaseType(caseType: string): string[] {
  return KEYWORD_GROUPS[caseType] || KEYWORD_GROUPS.general;
}

/**
 * Extract relevant sections from document content
 */
export function extractRelevantSections(
  documentContent: string,
  keywords: string[],
  maxLength: number = 3000
): string {
  if (!documentContent || documentContent.length === 0) {
    return '';
  }

  // Split content into paragraphs
  const paragraphs = documentContent
    .split(/\n\n+/)
    .filter((p) => p.trim().length > 0);

  // Score paragraphs based on keyword matches
  const scoredParagraphs = paragraphs.map((para) => {
    const lowerPara = para.toLowerCase();
    const score = keywords.reduce((sum, keyword) => {
      const matches = (lowerPara.match(new RegExp(keyword, 'gi')) || []).length;
      return sum + matches;
    }, 0);

    return { text: para, score };
  });

  // Sort by relevance and get top paragraphs
  const relevantParagraphs = scoredParagraphs
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);

  // Build result until we hit maxLength
  let result = '';
  let charCount = 0;

  for (const para of relevantParagraphs) {
    const paraWithNewlines = para.text + '\n\n';
    const potentialLength = charCount + paraWithNewlines.length;

    if (potentialLength > maxLength) {
      break;
    }

    result += paraWithNewlines;
    charCount = potentialLength;
  }

  // If we found no relevant content, return first few paragraphs
  if (result.length === 0 && paragraphs.length > 0) {
    return paragraphs.slice(0, 3).join('\n\n').substring(0, maxLength);
  }

  return result.substring(0, maxLength);
}

/**
 * Extract and filter content for a specific case type
 */
export function extractContentForCaseType(
  allDocuments: Map<string, string>,
  caseType: string,
  userQuery: string = '',
  maxLength: number = 3000
): ExtractedContent | null {
  const documentName = getDocumentForCaseType(caseType);

  if (!documentName) {
    return null;
  }

  const documentContent = allDocuments.get(documentName);
  if (!documentContent) {
    return null;
  }

  // Combine case type keywords with query keywords
  let keywords = getKeywordsForCaseType(caseType);

  // Add query keywords if provided
  if (userQuery) {
    const queryWords = userQuery
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3);
    keywords = [...new Set([...keywords, ...queryWords])];
  }

  const content = extractRelevantSections(documentContent, keywords, maxLength);

  return {
    document: documentName,
    content,
    relevantSections: keywords,
  };
}

/**
 * Build a context string for the model
 */
export function buildContextForModel(
  extracted: ExtractedContent | null
): string {
  if (!extracted || !extracted.content) {
    return '';
  }

  return `\n\n========== RELEVANT LEGAL CONTEXT ==========
Source: ${extracted.document}

${extracted.content}

========== END LEGAL CONTEXT ==========\n`;
}
