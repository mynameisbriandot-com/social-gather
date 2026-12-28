# ingest (Part 1)

Reads the Instagram export (zip, split zips or folder, JSON format) into the clean records in `types.ts`.
Adapted from afterscroll's `src/ingest/` (MIT, see THIRD_PARTY_NOTICES.md).

| File | Job |
| --- | --- |
| `source.ts` | Opens zips lazily (only the data files are ever decompressed) or a folder |
| `read.ts` | Finds each file by name and turns it into typed records |
| `text.ts` | Repairs Instagram's garbled text (Hindi, emoji) |
| `worker.ts` | Runs the reader in a background thread; records stay there |
| `client.ts` | The page's side of the worker |
| `report.ts` | The small summary the page shows |

HTML exports are not read yet: the user is asked to export again as JSON.
`saved_collections.json` is read loosely; its exact layout still needs confirming on a real export.
