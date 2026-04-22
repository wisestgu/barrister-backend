import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LoadedDocument {
  name: string;
  content: string;
  loadedAt: Date;
}

class PDFDocumentLoader {
  private documents: Map<string, LoadedDocument> = new Map();
  private lawsDir: string;

  constructor() {
    this.lawsDir = path.join(__dirname, '../laws');
  }

  async loadAllDocuments(): Promise<void> {
    if (!fs.existsSync(this.lawsDir)) {
      console.warn(`⚠️  Laws directory not found at ${this.lawsDir}`);
      return;
    }

    const files = fs.readdirSync(this.lawsDir).filter((file) => file.endsWith('.pdf'));

    console.log(`📚 Found ${files.length} PDF documents to load...`);

    for (const file of files) {
      try {
        const filePath = path.join(this.lawsDir, file);
        const fileBuffer = fs.readFileSync(filePath);
        const pdfData = await pdfParse(fileBuffer);

        const content = pdfData.text;
        this.documents.set(file, {
          name: file,
          content,
          loadedAt: new Date(),
        });

        console.log(`✅ Loaded: ${file} (${pdfData.numpages} pages)`);
      } catch (error) {
        console.error(`❌ Error loading ${file}:`, (error as Error).message);
      }
    }

    console.log(`📚 Loaded ${this.documents.size} documents successfully`);
  }

  getDocument(name: string): LoadedDocument | undefined {
    return this.documents.get(name);
  }

  getAllDocuments(): LoadedDocument[] {
    return Array.from(this.documents.values());
  }

  getCombinedContent(): string {
    return Array.from(this.documents.values())
      .map((doc) => `\n\n========== ${doc.name} ==========\n\n${doc.content}`)
      .join('\n');
  }

  getDocumentNames(): string[] {
    return Array.from(this.documents.keys());
  }

  getAllDocumentsAsMap(): Map<string, string> {
    const map = new Map<string, string>();
    for (const [name, doc] of this.documents.entries()) {
      map.set(name, doc.content);
    }
    return map;
  }
}

export const pdfLoader = new PDFDocumentLoader();

export async function initializePDFDocuments(): Promise<void> {
  return pdfLoader.loadAllDocuments();
}
