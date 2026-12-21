# COL-01: canonical college directory

## Source and limits

The directory input is the pinned [indian-institutions-data repository](https://github.com/arpitagarwala/indian-institutions-data) at commit `1157a585fd330afd71406dfb39d6f532589b9d2a` (2026-03-31). The repository declares an MIT license for its published work. It derives records from AISHE; the redistribution terms for the underlying AISHE data were not independently verified, so the repository license must not be presented as an AISHE data license. Its extraction script declares survey year **2020**; the commit date is not the survey date. The official [AISHE directory](https://aishe.gov.in/) and [government data catalog](https://data.gov.in/catalog/list-colleges-aishe-survey) were reviewed, but a recent downloadable institution-level list with stable codes was not confirmed. This source is a practical snapshot, not evidence of current national completeness. Verify individual records before treating them as authoritative.

The pinned JSON SHA-256 is `44ADD0855041C07AC0D42BA6C9B56B10DE8FA53593F361EB7C033EAC5CC3BB1E`. It contains 72,703 entries; the import selects 53,366 colleges and 1,400 universities, or 54,766 unique AISHE codes. Standalone and other categories are excluded. There are 467 duplicate institution-name groups among the selected rows. The source contains C1 control characters in 113 selected rows; the importer maps five known Windows-1252 artifacts to printable punctuation. No generated JSON is committed.

## Schema and workflow

Migration `0004-college-directory.js` adds nullable AISHE code, state, district, category, source and survey-year columns to `colleges`, plus nullable `email_verifications.college_id`. It removes the legacy unique-name constraints, adds a unique AISHE-code index, a name/ID paging index, and `pg_trgm` GIN indexes for substring search. Existing college UUIDs, users, interviews and pending records are retained. Migration 0001–0003 remain unchanged. Migration 0004 is forward-only.

`GET /api/colleges?q=...&cursor=...&limit=20` is public, bounded to 30 rows, and ordered by name then UUID. Search and filter terms require at least two characters. `q` searches institution name, state or district; optional `state` and `district` filter. It returns `{items, hasMore, nextCursor}` inside the standard `data` envelope. A separate 60 requests/minute per-IP limit protects this route. Search returns only directory-backed college and university records, with ID, name, state, district and category.

The first page omits `cursor` entirely. The client sends the returned `nextCursor` unchanged on later pages, and resets page state when search text changes. An explicitly empty, `null`-text or tampered cursor is rejected with HTTP 400. The signup combobox deduplicates appended results by internal ID and permits selection only from returned records.

Signup now requires an existing, eligible `college_id`. Typed names are rejected. The pending verification row keeps the selected ID and a name snapshot. Verification uses the stored ID. A pre-0004 pending row with no ID can verify only if its exact stored name resolves to one existing college; ambiguous or missing names fail safely without creating a college. Resend, login, and verified user IDs are unchanged. Same-college discovery still trusts database relationships.

## Import procedure

Keep the pinned JSON outside tracked source. Configure the explicit migration target and credential source securely. The importer verifies the file hash and target identity, and requires 0004 history before any import. It neither deletes colleges nor merges by name. A name collision with a legacy college is reported and skipped; a reviewed code-to-existing-ID attachment needs separate approval.

From `backend/`, run:

```text
node scripts/import-colleges.js disposable <path-to-pinned-json> --dry-run
node scripts/import-colleges.js disposable <path-to-pinned-json> --apply
node scripts/import-colleges.js disposable <path-to-pinned-json> --dry-run
```

For the normal database, the same utility takes `normal`, the reviewed `NORMAL_DB_*` configuration, and an additional `NORMAL_DB_DIRECTORY_IMPORT_CONFIRM=I_AUTHORIZE_INTERVIEW_APP_COLLEGE_IMPORT` for `--apply`. Normal migration `apply` also requires `NORMAL_DB_DIRECTORY_MIGRATION_CONFIRM=I_AUTHORIZE_INTERVIEW_APP_COLLEGE_DIRECTORY` in addition to its previous guard. These confirmations do not replace explicit operator approval. Never set them in tracked files.

The optional `COLLEGE_LEGACY_MAP=<AISHE-code>:<existing-UUID>` maps one reviewed exact-name legacy row without changing its UUID. For normal `--apply`, this also requires `NORMAL_DB_DIRECTORY_LEGACY_MAP_CONFIRM=I_AUTHORIZE_REVIEWED_COLLEGE_ID_MAPPING`. The utility verifies that the named code and UUID are unique, unlinked, and have exactly the same name before attaching metadata. No fuzzy matching occurs.

The importer commits bounded batches, so an interrupted import may be partial. Re-run dry-run to inspect exact remaining/updated/conflicting counts, then resume only after investigating the failure. An existing AISHE code is updated only when source metadata differs; matching rows are skipped. No table-wide cleanup or automatic adoption occurs.

## Isolated verification and normal rollout

On the approved `interviewlog_migration_test` at 127.0.0.1:55432, 0004 was recorded after 0001–0003. The importer populated 54,766 unique codes while preserving three pre-existing legacy colleges. A repeat dry-run reported 0 imports, 0 updates, 54,766 skips and 0 conflicts. The opt-in live workflow checked search, invalid ID rejection, pending association, verification, same-college discovery, and exact fixture cleanup without SMTP delivery.

The normal `localhost:5433/interview_app` database had 0001–0003 and one legacy college: `Maharaja Agrasen Institute of Technology`, UUID `5c5c38a5-5b81-48e2-9a1b-173169627e8e`. The source has an exact-name candidate `C-32870` (Delhi, West). The operator approved this exact mapping and rollout. A fresh custom-format backup was retained at `C:\Users\Hp\AppData\Local\InterviewLog\Backups\interview_app-COL01-20261221.dump`, SHA-256 `36FE6C3A11E4C1D46D7471A2B6969D43996EBE15F3C01C1EA5CD86120EEF340B`. `pg_restore -l` read its 72 TOC entries successfully; a full restore was not performed for COL-01.

After preflight, 0004 applied and the normal import created 54,765 records while mapping `C-32870` to the existing UUID. Post-check: 54,766 total colleges with 54,766 distinct AISHE codes; five expected search indexes; no college-name unique constraint; two users and zero interviews, with no orphan college references. A repeat import dry-run proposed zero changes. A temporary updated backend served a read-only search request successfully and was stopped. No normal SMTP message or signup record was created during this rollout.
