---
name: citation-management
description: Academic citation and bibliography management across OpenAlex, PubMed, arXiv, CrossRef, and Google Scholar. Use when students or researchers need to find scholarly papers, verify DOIs/PMIDs/arXiv IDs, extract complete bibliographic metadata, generate or clean BibTeX files, deduplicate references, or audit citations for accuracy before submission.
---
# Citation Management

Systematic discovery, metadata verification, BibTeX generation, and validation for academic manuscripts, theses, and assignments.

## 5-Phase Workflow

1. **Multi-Database Discovery:** Search more than one source (OpenAlex, PubMed, Semantic Scholar, arXiv, Google Scholar) to avoid single-source bias.
2. **Metadata Extraction:** Retrieve authoritative metadata via CrossRef (DOIs), NCBI/PubMed (PMIDs), arXiv API, or OpenAlex rather than hand-typing entries.
3. **Metadata Enrichment:** Check publisher records for missing fields (volume, issue, pages, article number, DOI). Preserve actual publication status and never invent missing fields.
4. **BibTeX Standardization & Deduplication:** Normalize citation keys (`AuthorYearKeyword`), escape LaTeX special characters (`&`, `%`, `_`), and merge duplicates by DOI.
5. **Pre-Submission Validation:** Verify every DOI resolves, check whether cited preprints now have published journal versions, and confirm 1-to-1 alignment between citations and bibliography.
