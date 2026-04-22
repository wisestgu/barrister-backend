# Nigerian Law Documents

This directory contains PDF documents of Nigerian laws that are automatically loaded and used by Claude to provide accurate legal advice.

## Documents

These PDFs are loaded at server startup and included in Claude's system prompt:

- **1999 Constitution.pdf** - Nigerian Constitution with fundamental rights
- **EFCC-ACT, 2004.pdf** - Economic and Financial Crimes Commission Act
- **Labour-Act.pdf** - Nigerian Labour Act
- **Police-Act-2020.pdf** - Police Act 2020
- **Tenancy-Law-2011.pdf** - Tenancy Law 2011

## How It Works

1. **On Server Startup**: All PDF files in this directory are automatically loaded
2. **Text Extraction**: Content is extracted from PDFs using pdf-parse library
3. **System Prompt**: Full document content is included in Claude's system prompt
4. **References**: Claude can cite exact sections and articles from these documents

## Adding More Documents

To add more Nigerian law documents:

1. Save the PDF file in this directory (e.g., `Criminal-Code.pdf`)
2. Restart the server
3. The document will be automatically loaded and included in Claude's context

## File Format Requirements

- **Format**: PDF files (.pdf extension)
- **Text**: PDFs must contain extractable text (not scanned images)
- **Naming**: Use clear names like `Law-Name-Year.pdf`

## Verification

When the server starts, you'll see output like:

```
📚 Found 5 PDF documents to load...
✅ Loaded: 1999 Constitution.pdf (123 pages)
✅ Loaded: Labour-Act.pdf (45 pages)
...
📚 Loaded 5 documents successfully
```

## PDF Content Size

Be aware that including full PDF content in Claude's system prompt:
- Uses more tokens (costs more)
- May hit token limits for very large PDFs
- Provides more accurate, section-specific information

## Troubleshooting

**PDFs not loading?**
- Check that pdf-parse is installed: `npm install`
- Ensure PDFs are in this directory
- Check file names don't have special characters
- Verify PDFs contain extractable text (not scanned images)

**Server runs slowly on startup?**
- Large PDFs take time to parse
- This only happens once on server start
- Content is used for all subsequent requests

## Sources

These documents are obtained from:
- **Nigerian Constitution**: National Assembly of Nigeria
- **EFCC Act**: Federal Republic of Nigeria
- **Labour Act**: Federal Ministry of Labour
- **Police Act**: Nigerian Police Force
- **Tenancy Law**: State government (varies by state)

All documents are official government documents available in the public domain.

---

**Updated:** Automatically by server startup process  
**Last loaded:** Check server console output
