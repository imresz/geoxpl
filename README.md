# GeoXpl

An initial working implementation of [Initial requirement 01092026.txt](docs/Initial%20requirement%2001092026.txt).

  GeoXpl opens on a map of southeastern Australia. Enter a feature name, select **River**, **Valley**, **National Park**, **State Forest** or **State Park**, and search. Names are case-insensitive. With **River** selected, the trailing word "River" is optional: "Loddon" and "Loddon River" reuse the same request and results. With **National Park** selected, "National Park" is optional: "Alpine" and "Alpine National Park" reuse the same result. Existing duplicate spellings prefer the request with active geometry, then a resolved result; historical requests and evidence are retained. Distinct same-named features still require selection. A fresh catalogue starts empty until searches or a batch import populate it. Every new request creates a persistent job; the browser waits up to five seconds, then invites the user to return later while work continues. Repeated searches reuse the same job.

## Victorian road route pilot

The **VicRoads Melbourne Metropolitan Route Numbering maps (2015)** are listed in the Source registry as a citation-only reference. Vicmap Transport is the separate geometry source. Reviewed metropolitan matches now include Routes 4, 14, 17, 19 and 21; use `node --env-file-if-exists=.env scripts/import-metro-routes.js --approve-source --expand` to install those snapshots with the server stopped. Route 14 follows a current-network candidate through the post-2015 Dingley Bypass; the current signing there remains unverified. Automatic ordered-road matches for Routes 20 and 22 did not connect end to end; they have no pre-published local contribution.

For a reviewed numeric route, **State Route 21**, **Metropolitan Route 21** and **21** find the metropolitan candidate. An explicit **Numbered Route 21** lookup still finds the separate Vicmap-tagged border result. GeoXpl does not substitute the latter for an explicit metropolitan search.

Choose **Road Route** and search for **M1**, **A1**, **State Route 24** or **State Route 26**, or use the catalogue's Road routes filter. Historical National Route 1 is not mapped or aliased to these routes.

The pilot imports exact `route_no` matches from [Vicmap Transport Road Line](https://discover.data.vic.gov.au/en_AU/dataset/vicmap-transport-road-line), then retains records whose mapped vertices lie inside the bundled Victorian boundary. Connections are checked using the published junction IDs, not proximity. Separate groups remain separate; parallel carriageways and tagged ramps can be included. The sum of mapped line lengths is not driving distance.

`node --env-file-if-exists=.env scripts/import-road-routes.js --approve-source --check-only` audits the current source without writing to SQLite. Omit `--check-only` to save new catalogue revisions. Run the writing import with the server stopped.

Metropolitan Routes 24 and 26 are **partially resolved** matches from the October 2015 VicRoads corridor maps to Vicmap Road Line. They are not verified current signed routes. The dashed map line shows the connected candidate path; the review markers and feature panel identify turns, termini, and competing designations that still need confirmation. The two dated review snapshots in `scripts/data` retain the source record IDs and query metadata. With the server stopped, run `node --env-file-if-exists=.env scripts/import-metro-routes.js --approve-source` to load them. This does not refresh or modify M1 or A1.

The November 2026 coverage audit is also available as a restart-safe bulk import:

```powershell
node --env-file-if-exists=.env scripts/queue-victorian-routes.js --approve-sources
```

The persistent batches contain 423 shared M/A/B/C codes, 76 single-source M/A/B/C codes, and seven exact numeric Vicmap codes with unconfirmed numbering scheme. The worker reuses existing M1 and A1, imports Vicmap codes by exact tag, and uses the dated DTP snapshot only for DTP-only codes. It never infers missing road links or maps historical National Route 1. Ambiguous values including `0`, composite codes, and non-M/A/B/C tags are excluded.

Check **Administration > Batches** for progress. After a restart the server resumes queued and interrupted work; rerunning the enqueue command is safe. To retry failed imports, add `--retry-failed` or use **Retry import** under Requests. Disconnected and single-source results, omitted border segments and unavailable topology are flagged as partial. If no record passes the Victorian boundary check, the route is listed as a no-match outcome and no geometry is published. A resolved result means one connected group in the selected Victorian snapshot, not that every sign or road turn was independently checked.

## Route search, research and quality labels

With **Road Route** selected, search a saved route by code or by a component road name. Common abbreviations such as `Mt`/`Mount` and `Rd`/`Road` are equivalent; different names such as Mount Dandenong Tourist Road remain separate. Add a comma and locality, for example `Mount Dandenong Road, Montrose`, to check Vicmap's exact left/right locality fields. The lookup runs as a persistent background task; return later or check its saved result. Saved segment identifiers are matched to active route revisions, including separate concurrent memberships and local alternatives. The selected result displays the saved route, not just the matching road section. Retired revisions and withdrawn contributions are excluded.

An uncatalogued code offers **Check public sources**, not an assertion that the route does not exist. This explicit, no-AI check retains OpenStreetMap route-tag metadata, citations, source versions, retrieval time and a checksum. An optional locality uses a small central-area sample located through Vicmap, not the entire locality or full route. Without a locality, the bounded Victorian Overpass metadata check is used. Public `ref`, `old_ref` and `proposed:ref` claims remain reported assignment, historical and proposed claims respectively; they do not certify signing or connect different codes as aliases. A numeric public tag does not establish its numbering scheme. National Route 1 remains separate.

Research-only results appear separately under **Catalogue > Route research** and **Administration > Research > Route source checks**. Evidence and archived checks are under **How this was mapped**. No placeholder geometry, invented connection, source approval or new paid AI request is created. A source failure is different from a completed check with no records. Public searches reuse saved outcomes; only an authenticated administrator can explicitly refresh an existing check after a five-minute cooldown. The queue resumes after restart, is limited to 20 outstanding requests and ten source-check attempts per hour, and never retries a settled failure automatically. External services have no availability guarantee.

Routes display two independent axes: **Mapped coverage** (connected snapshot, partial alignment or selected sections) and **Designation** (published assignment, reviewed corridor candidate or local claim). A connected source snapshot does not prove a complete, current signed route. Research-only candidates have **No mapped extent** and unverified public-source reports. Existing internal resolution statuses, geometry, source approvals and immutable geometry revisions are unchanged. The labels are also shown for the selected mapping-history revision.

The additive `route_road_names`, `route_discovery_indexed`, `route_discoveries` and `route_discovery_revisions` SQLite tables are created automatically. Retained membership names are indexed restart-safely without changing original derivations. New publications index names in the same transaction as their geometry. Back up these tables with the normal database. Locality lookups use [Vicmap Transport](https://discover.data.vic.gov.au/en_AU/dataset/vicmap-transport-road-line); public research uses the [Overpass JSON interface](https://wiki.openstreetmap.org/wiki/Overpass_API/Overpass_QL) or the [OpenStreetMap map JSON API](https://wiki.openstreetmap.org/wiki/API_v0.6#JSON_Format), with [OpenStreetMap attribution and licensing](https://www.openstreetmap.org/copyright).

## Expert book references

**Administration > Book references** is a versioned register, separate from the geographic Source registry. Add further books or editions with authors, title, publisher, year, edition, ISBN, public information link and geographic coverage. ISBNs are validated; duplicate editions and stale saves are rejected. Books may be archived and restored without deleting history. The initial Costermans/VandenBerg record, *Stories beneath our feet* (2022), is seeded once as an expert reference with reproduction rights unverified. Its edition number, rights holder and feature-specific page references are not assumed. Startup does not overwrite later edits or archival decisions.

Credibility and rights are independent. An expert assessment records its rationale and public supporting links; it does not make the book official boundary data. Rights default to **Reference only** with text/image reproduction, map digitisation and AI-processing permissions disabled. A permission record requires a rights holder, evidence/document reference, scope, checked uses and confirmation that third-party exclusions were considered. Open licences also require a licence name and URL. Permission evidence and scope are private administration fields. Expired or archived records expose no effective reuse permissions. This is a record of an administrator's assessment, not independent legal clearance. Recording permission does not enable an importer, upload feature, OCR, AI ingestion or copied book content; these capabilities are not implemented.

Under **Feature references**, select a mapped feature and add a page/chapter-specific reference note in original wording, with its role, supported fact/interpretation and limitations. Explicit publication and an own-wording acknowledgement are required. Notes are public under **How this was mapped > Book references**, labelled as later administrator annotations rather than original processing inputs, author-defined boundaries or author endorsements. No claims from the initial book are pre-attached: a person must first review the relevant pages. Independently licensed geographic inputs and terrain computation remain separate from the book reference.

Each note binds to an exact geometry revision and an exact book metadata revision. New geometry does not inherit older notes automatically. Stale feature/book versions block publication; notes cannot be moved between features, revisions or books. Corrections and reversible withdrawal append annotation history without changing geometry, original derivations, resolution status, source approvals or the research engine. Earlier geometry can display its own published annotations. The cited bibliographic snapshot is retained while the public rights label reflects the current register, so a later restriction or expiry is not hidden by an old permission record. Private permission evidence is never returned in public feature/provenance responses.

The additive `books`, `book_revisions`, `book_citations` and `book_citation_revisions` tables are created automatically and belong in the normal SQLite backup. Future permission grants must identify the particular assets and uses covered; owning a book or crediting its authors is not a general reproduction licence.

## Admin local route contributions

**Administration > Local contributions** supports Victorian M/A/B/C routes, metropolitan/state route numbers and separately identified numeric tags with an unconfirmed numbering scheme. Filter the picker by route code, or use **Add route** and specify its numbering scheme. A metropolitan number and the same bare numeric source tag remain different routes; historical National Route 1 is not implied by either. The original Routes 20/22 drafts and history keep their existing IDs.

The map starts at the selected route's known extent, or Victoria for a new route. Zoom into a small area and load visible roads. **Saved alignment** reuses compatible approved Vicmap input records already retained for that route, including their original source dates and parent-import provenance; it works without contacting the live service. **Vicmap area** retrieves current nearby roads across Victoria. Both require source approval, licence and attribution, retain bounds/size limits, and exclude out-of-state records rather than inventing connections. Select individual segments on the map or in the list.

Enter the public contributor name, evidence basis, optional observation date/HTTPS references, contribution and remaining uncertainties. **Section evidence** optionally adds notes, uncertainty and references for a selected segment, independently for this route membership. One versioned admin draft is maintained per route.

**Save draft & preview** persists a private draft and displays the selected geometry. Publication requires that exact saved preview and explicit confirmation of the public credit and notes. The catalogue result is always **partially resolved**, shown with a dashed line and a community-supported label. No missing links are drawn and local knowledge does not certify route identity, signed turns or endpoints. Vicmap supplies the road coordinates; the contributor supplies the proposed route membership. Both are credited separately under **How this was mapped**.

When another alignment already exists, the local candidate is published in its own request and never overwrites that alignment, its geometry revisions, resolution status or research policy. Normal route search offers the existing and local candidates as separately labelled choices; both also appear in the catalogue. The local result covers only the selected sections, not a verified replacement for the full route.

**Withdraw publication** requires a reason and removes only the active local candidate from public choices/catalogue output. Its private draft, source snapshots, contribution actions and immutable geometry revisions remain. Preview and republish, or edit after withdrawal. Published drafts are locked; stale drafts/previews and changed source metadata cannot publish. Drafts/history survive restart in the existing SQLite tables with no re-key migration. Public submissions and the research engine are unchanged.

## Mapping history pilot

### Shared road sections and route memberships

Every newly published road route now indexes a separate membership claim for each recoverable source road segment and geometry revision. A segment may belong to multiple routes: there is no global uniqueness constraint on its route assignment. Each claim retains the route's numbering scheme, assignment evidence, geometry source/import/checksum, basis and uncertainty. A published source tag, a reviewed corridor and a local contribution remain different evidence classes; none independently verifies present-day concurrent signing. Metropolitan Route 24 and an unconfirmed numeric tag 24 are separate identities, as are historical National Route 1 and A1/M1.

**How this was mapped > Shared road sections** compares the selected current route with other active catalogue alignments using the same source namespace and persistent segment ID. Matching saved coordinates (allowing reversed digitisation) are shown as shared geometry. Different coordinates for the same ID are flagged separately, not silently joined; spatial crossings or similar-looking lines with different IDs are not treated as concurrency. Each shared section shows the two independent claims and can be located on the current map. Withdrawing a route removes it from current comparisons, without erasing its indexed revision evidence. Historical membership records remain viewable with their geometry revision; the current-catalogue comparison is deliberately not attached to an older revision.

The membership registry does not reinterpret ambiguous composite source codes or automatically fill missing route assignments.

After upgrading, stop the single GeoXpl server and run:

```powershell
node --env-file-if-exists=.env scripts/backfill-route-memberships.js --apply
```

This restart-safe operation indexes retained road-route revisions from saved input snapshots only. It does not fetch new data, alter geometry/status, rewrite original derivations or change source approvals. Re-running skips indexed revisions. Unrecoverable input/assignment records are counted as unlinked and excluded from overlap comparisons. The additive `route_membership_revisions` and `route_memberships` tables are backed up with the normal SQLite database. Future publications index their memberships atomically with their geometry revision.

Route 24 and the Yarra Valley have an expandable **How this was mapped** panel. Route 24 retains its 2015-map-to-Vicmap candidate alignment. Independent dated sign observations are linked as location-specific context, not copied geometry or proof of current end-to-end signing. The Yarra Valley can compare its reviewed floor with the terrain estimate; neither is an official or tourism-region boundary. Sources, scale sensitivity, limitations and archived mapping revisions remain separate.

For this pilot, the valley-floor association may use the mapped BoM Geofabric reaches of an explicitly reviewed partial river revision. It does not use interpolated reaches. The approval is tied to the exact drainage fingerprint and a changed river revision invalidates the dependent valley estimate.

Bunyip State Park and the Avoca River have a **How this was mapped** panel. Choose a geometry revision to see its published inputs, processor version, estimates and limitations. The map stays on the current geometry. History uses the existing append-only derivation snapshots, including snapshots saved before the pilot; missing evidence is not inferred from current source settings or research reports.

## Victorian state parks

Select **State Park** to search named Victorian state parks. Names are case-insensitive and the trailing words "State Park" are optional: "Bunyip" and "Bunyip State Park" reuse the same state-park request. State parks have their own catalogue filter and saved feature type; existing state-forest and national-park requests are never converted automatically. Parks are processed on demand, not bulk-imported.

The `vic-state-park` adapter uses the official [Public Land Management (PLM25)](https://discover.data.vic.gov.au/dataset/public-land-management-plm25) WFS layer `open-data-platform:plm25`, licensed CC BY 4.0. It requires `mmgt_ongen=STATE PARK` and `mmtgen=NATIONAL PARKS ACT AND NATURE CONSERVATION RESERVES`. State forests, national parks and other classifications cannot supply a state-park result. The source matches both names and display labels, then retrieves all parcels for the matched published name. Polygons are unioned with holes and disconnected sections retained, not interpolated. Details and the map show parcel version dates, retrieval provenance and the 1:25,000 mapping scale. The result is a published parcel snapshot, not a surveyed legal boundary or public-access entitlement.

State parks and forests share the bounded, validated PLM25 import engine in `server/plm25.js`, including unique WFS feature-ID checks (not assumed unique `plm_id` values), complete pagination, name closure, geometry limits, checksum provenance and distinct no-match/classification/connection/validation outcomes. Related names are suggestions only; the system never changes the selected feature type or invents boundaries using AI.

Register the documented state-park source and process a first park while the normal server is running:

```powershell
node --env-file-if-exists=.env scripts/register-state-parks.js --approve-source --seed "Bunyip State Park"
```

The command does not override a rejected source, and pending processing resumes after restart. Other state parks are added when searched.

## Victorian state forests

Select **State Forest** to search named Victorian state forests. The trailing words "State Forest" are optional and names are case-insensitive. Results are saved in the normal catalogue, which now has a State forests filter. Forests are processed on demand; this does not bulk-import every forest in Victoria.

The `vic-state-forest` adapter uses the official [Public Land Management (PLM25)](https://discover.data.vic.gov.au/dataset/public-land-management-plm25) WFS layer `open-data-platform:plm25` at `https://opendata.maps.vic.gov.au/geoserver/wfs`, licensed CC BY 4.0. It requires both current management fields `mmgt_ongen` and `mmtgen` to equal `STATE FOREST` and matches the published `name` exactly. Proposed classifications, national parks, plantations and unnamed land are not substituted. The 1:25,000 polygons are grouped by published name (PLM25 has no persistent parent forest ID), unioned without inventing connections, and retain holes and disconnected parts. The result describes all matching published parcels, not an independently verified legal or ecological forest boundary or public-access entitlement. Parcel version dates are shown separately from retrieval time.

Search matches both the published `name` and display `label`, including abbreviations in one field but not the other. A label match is followed by a complete query for its published name so parcels with blank or different labels are retained. Different published names are not silently merged.

Pagination is ordered by `plm_id`, checked against `numberMatched` and `numberReturned`, and rejects repeated **WFS feature IDs**, changing counts, missing records and wrong coordinate systems. `plm_id` is not unique: multiple distinct source features can share it. Provenance retains both the WFS feature ID (`objectId`) and original `plmId` attribute. Imports are bounded to 10,000 records and two million vertices per feature. Exact query URLs, licences and checksums remain in the import/evidence history. No AI is used to manufacture or research substitute boundaries.

Unresolved forest requests distinguish `no_match` (No matching name), `wrong_feature_type` (Different feature type found), `source_unavailable` (Source unavailable) and `import_failed` (Import validation failed). The public result and administration show the actual reason. When no forest matches, a bounded metadata-only check can suggest related mapped classifications; it never imports those polygons as forests or changes the request's feature type. Repeated unchanged diagnoses reuse their report, and no automatic AI research is dispatched. An administrator can retry connection/validation failures after resolving the cause.

Register the documented official source and optionally process a first forest:

```powershell
node --env-file-if-exists=.env scripts/register-state-forests.js --approve-source --seed "Marysville State Forest"
```

The normal running server handles the queued job and resumes interrupted processing after a restart. The command never overrides a rejected source. Other named forests are added when searched.

## Victorian national parks

National parks use the Australian Government's [CAPAD 2024 polygon service](https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/0), licensed CC BY 4.0. The adapter imports established Victorian records with `TYPE_ABBR=NP`, `TYPE=National Park` and `NRS_PA=Y`, including coastal land/water parks. Proposed parks, state parks and differently classified reserves are excluded. The current snapshot contains 45 park identities in 46 records. Multiple parcels are grouped by `PA_ID`; multipart geometry and holes are preserved. Overlapping records of the same park are unioned, never replaced with a convex hull or an interpolated boundary. Distinct same-named park IDs remain selection alternatives.

Boundaries represent **30 June 2024**, not a guarantee of today's legal boundary. The map and detail panel show this date and edition; provenance retains source IDs, object IDs, licences, query URLs and checksums. Resolved means the complete published snapshot was imported, not independently surveyed or legally certified. National-park processing never uses AI to invent geometry.

To register the documented source and enqueue all parks, run from the repository directory:

```powershell
node --env-file-if-exists=.env scripts/import-national-parks.js --approve-source
node --env-file-if-exists=.env scripts/batch-import.js status capad-2024-victorian-national-parks
```

Keep the normal GeoXpl server running to process queued parks. The batch and validated shared source snapshot are saved in SQLite; pending work resumes after restart and re-running the same batch does not duplicate catalogue entries. `--approve-source` explicitly approves this documented source only; an existing rejected source is not overridden. For a staged download, use `--download-only runtime/capad-2024-victoria.snapshot.json`, then `--snapshot <path> --approve-source`. A changed service edition fails closed and needs a new reviewed adapter/batch rather than silently relabelling new data as CAPAD 2024.

## What works

- MapLibre map, OpenStreetMap basemap, Victoria outline, pan/zoom, feature fit and provenance panel.
- Optional Victorian contour overlay, independent of feature processing, with elevation labels and remembered visibility.
- Persistent feature catalogue with separate Resolved and Partially resolved lists, jobs, research reports, source registry, usage counts and audit events in SQLite. Both lists open saved geometry and provenance. Estimated valley areas retain their estimated label. `GET /api/catalogue` defaults to resolved features; `?status=partially_resolved` returns partial features and `?status=all` returns both groups. Inactive historical geometry and superseded requests remain excluded.
- Password-protected administration at `/admin`, with source approval, actionable research reports, editable source settings, job retry and processing activity.
- Named-feature import from approved ArcGIS layers and HTTPS GeoJSON collections. Raw import snapshots, checksums, source IDs and derivation history are retained.
- Per-feature approved aliases and source selection; conservative river identity, connectivity and branch checks; published valley polygon import and reviewed [partial valley-floor estimates](#partial-valley-floor-estimates), with optional [terrain-derived slope extensions](#terrain-derived-valley-extents).
- BoM Geofabric directed river routes, with published headwater/terminal nodes, flow decisions and source-record provenance.
- Same-named feature selection: separate geometry, location labels and stable saved IDs for each evidenced identity.
- Optional OpenAI web research producing structured recommendations and candidate sources. AI calls are rate limited. New sources require separate approval.
- Without AI credentials, the worker produces an explicit configuration report. For rivers it can inspect a known official Vicmap Hydro catalogue entry and propose it for review. This is a catalogue lookup, not AI research.

## Current limits

This is a local pilot, not yet a general geographic inference engine. It keeps recorded geometry separate from dotted, interpolated estimates. It can follow published BoM Geofabric flow connectivity and recognise evidenced tributary confluences, or extract an unverified geometric main-stem candidate from other river datasets. It does not infer flow direction from terrain, derive complete ridge-to-ridge valley boundaries, or identify mouths behind arbitrary unnamed connectors. Unresolved gaps and branch choices remain partial. Endpoint labels explicitly distinguish BoM network nodes from independently surveyed physical source/mouth positions. Line geometry is not turn-by-turn navigation.

Each source is processed independently. River components must intersect Victoria or its 2 km border tolerance; connected reaches are retained beyond the border, not clipped. For generic named networks, additional components within 100 metres of selected endpoints can be associated as possible continuations; recorded gaps remain unchanged even when a separate dotted estimate is displayed. The Geofabric adapter follows published node connectivity; mismatched endpoint coordinates now produce separate recorded sections and an interpolation candidate, never resolved geometry. Remote disconnected namesakes are excluded. Identity decisions and excluded-record counts are retained in the feature's processing evidence. Geographic eligibility alone is not proof of river identity or completeness.

For recorded features, only one dataset supplies a search's displayed geometries and measurements. Terrain-derived valleys instead combine a reviewed landform floor with a separately approved elevation raster, retaining both sources in provenance. For a single identity, automatic selection prefers resolved candidates. Among incomplete candidates it prefers directed network identity, then publisher feature identity, then ungrouped geometry; ties favour verified endpoints, fewer warnings, and finally geographic span. Resolved ties use geographic span. Same-name selection has the identity-evidence priority described below. Administration can override the dataset per search. Other sources remain comparisons; overlapping national and regional representations are never added together. A failed comparison download does not invalidate a complete result from a different selected source. A failed explicitly selected source does not silently fall back to another dataset.

### Same-named features

A search can own several processed features. When the selected dataset identifies multiple in-scope matches, processing stores them all and the public search returns a location-labelled selection list, not an arbitrarily chosen river. Selecting an entry loads its geometry and provenance; **Matching features** returns to the list. Repeat searches reuse the list without another AI call. Each entry keeps its own resolution status and estimates. Partial entries appear in the Catalogue tab's separate **Partially resolved** list.

Geofabric separates named routes that do not share named network nodes. Starting routes that join the same named network remain competing headwaters of one partial identity, not separate rivers. Other datasets can identify separate rivers or valleys using published `vicnames_id`, `named_feature_id` or `hydronameoid` fields, when every returned record has a valid positive ID in that field. Per-segment object IDs and disconnection alone are not evidence of distinct named features. Dotted gap processing runs only after identity separation and cannot automatically join different matches.

When multiple identities are discovered, automatic dataset selection prioritises directed-network identity evidence, then published feature IDs, ahead of an undifferentiated named network. Within that tier it prefers all-resolved results, fewer warnings per result, then the widest individual span. This selects one coherent dataset, not one source per fragment. An explicit source override still wins; a source with limited identity coverage can therefore expose fewer matches. General cross-dataset identity reconciliation and arbitrary semantic disambiguation are not implemented.

Labels combine the requested name with the western/eastern half of the Victoria scope outline and a receiving-river name when the confluence is evidenced. Extent-centre coordinates are shown beneath; coordinate/identity suffixes distinguish otherwise identical labels. These broad location descriptions are calculated from geometry, not gazetted regional names. They are not proof of endpoints or full extent. No Avon-specific name, geometry or regional shortcut is embedded in the processor.

The API returns `matches` (small summaries), `selectionRequired`, and `feature` (only for a single active result). Full geometry is retrieved with `GET /api/features/:id`. Job status describes whether all matches are resolved; selecting a partial entry does not approve it. The SQLite feature table migrates automatically on startup to one row per `(job_id, identity_key)`, retaining legacy data and derivation history. Save operations replace the active result set transactionally; stable publisher identity keys preserve IDs across ordinary retries. Superseded combined results and invalidated source results are retained for audit but excluded from public searches, catalogue and direct feature fetches. Changing dataset identity namespaces can create new IDs.

Legacy duplicate requests without active geometry can be linked to an equivalent resolved request via authenticated `POST /api/admin/jobs/:id/supersede` with `{ "replacementJobId": "..." }`. The old request gains `superseded_by`, status/phase `superseded`, and an audit record of its former state; reports, imports and derivations are retained. Active attempts, unrelated names/types and requests with active geometry cannot be superseded. Old public job URLs resolve to the replacement, while administration labels the old request and reports as superseded, links to the current map result, and prevents retries/research/settings changes. Public map links accept `/?job=<job-id>` without creating a new search or processing job.

Generic imports require a connected, unbranched river path or a single valid polygon from a source explicitly reviewed as supplying complete named features before publication as resolved. Geofabric uses the feature-level network checks below instead, and publishes qualified **derived network routes**, not surveyed extents. An explicitly partial source still prevents resolution. Results with interpolations open on the map automatically, labelled **Partially resolved**. Other partial geometry can be inspected using **View available geometry**. Do not mark a regional dataset complete merely to bypass a check.

### Interpolated gaps

Gaps in geographic information may be represented by **dotted, straight-line estimates between located anchors**. The map legend distinguishes solid recorded geometry from dotted **Interpolated (unverified)** connections, with a checkbox to hide estimates. Individual connections can be selected in the feature panel to zoom in. Their distances are shown separately and never added to recorded river length or polygon area. A feature with estimates remains partial and outside the resolved catalogue. Ordinary processing does not request another AI report solely because an estimate exists.

For line features, the default processor joins nearby open endpoints of already-selected components, choosing shortest connections without cycles or reusing an endpoint. Automatic connections are limited to 5 km, 128 components, 256 open endpoints and 250,000 vertices. Geofabric coordinate gaps use the published node linkage instead of the nearest-endpoint heuristic. Located upstream alternatives are shown separately, not silently reduced to a chosen headwater. This display policy does not change geographic identity selection or import remote namesakes.

For any feature geometry, additional evidence-located anchor pairs can be retained in authenticated feature settings as `estimatedConnections`: `coordinates` (two WGS84 longitude/latitude pairs), `label`, `evidenceUrl` (HTTPS) and `evidenceRecord`. These are curated investigation data, not AI-generated coordinates. One anchor must lie within 1 metre of the current recorded geometry or boundary; stale pairs are omitted with a diagnostic. At most 32 pairs are accepted. Existing pairs survive an ordinary alias/source settings save, but changing feature identity/source selection clears them unless explicitly supplied again. Separate polygon parts are not automatically joined or filled because they may be legitimate disconnected areas.

For recorded features, the shared gap-overlay output is a GeoJSON `interpolations` collection, with an unverified classification, method, anchor references and per-connection distance. `displayBbox` includes the overlays; `geometry`, `bbox`, recorded length/area and verified endpoints retain their original meanings. `interpolationSummary.totalOverlayLengthKm` is the sum of displayed lines, including mutually exclusive alternatives, not a complete feature length. Unknown endpoint locations are not extrapolated arbitrarily. No feature names or coordinates are hard-coded in these rules. Derived valley polygons instead carry an `extentEstimate` classification: their entire displayed boundary and measured area are estimates, not recorded named-feature extents.

The simplified Victoria outline is from geoBoundaries, CC BY 4.0; exact metadata is in `public/boundary-source.json`. Its scope checks are suitable for this pilot, not cadastral or border-sensitive decisions. The catalogue and source registry initially contain no approved feature data. A source catalogue URL in the researcher is a discovery hint only.

## Research report actions

Open a report under **Administration > Research**. Its **Actions** tab supports **Investigate next step**, followed by **Review proposed changes** and **Apply and reprocess**. Investigations do not change feature geometry. Source checks, prerequisite checks and retry reviews do not invoke AI. Geographic-gap investigations can optionally discover new sources with AI. Actions are saved in SQLite, run through the background worker and recover after a server restart.

### Geographic Gap Investigation

For a river with one current downstream endpoint, select **Investigate geographic gap**, enter the exact destination waterbody name (for example, `Lake Bael Bael`), and choose a radius from 0.5 to 20 km (default 10 km). The worker checks approved numeric ArcGIS river layers spatially, then discovers companion waterbody layers from their service metadata. When enabled, AI discovery runs only if no mapped candidate connection is established, using the existing configuration and hourly limit. Unknown licences are left blank and new sources remain pending until reviewed under Sources. A waterbody layer registered with type `river` is contextual destination evidence, not a river polygon or a new searchable feature type.

Checks retain query URLs, returned records, checksums, failures and discovered-source citations in the report action. Oversized spatial queries are subdivided while preserving the full search envelope, with limits of 85 queries, four subdivision levels, 10,000 unique records and 500,000 vertices per layer. Incomplete coverage fails explicitly. Mapped channel candidates can combine approved sources, using endpoint connectivity within 20 metres and intersection with an exact-name destination polygon. Candidate previews retain source record IDs, join offsets and shoreline intersections. They are undirected review evidence, not a certified main stem, and are never appended automatically. Endpoint assessment distinguishes a network terminus inside an unnamed wetland from containment in the named destination and from a mapped channel candidate; none establishes a surveyed physical mouth. This workflow handles terminal river-to-waterbody gaps, not arbitrary headwater choices, seasonal connectivity, terrain routing or every dataset format.

For a river with an unverified Geofabric named start, select **Assess ambiguous headwaters** in the report's Actions tab. This evidence-only investigation compares up to 16 incoming alternatives, approved named mapping within 5 km, published downstream preferences, upstream node continuity and local elevation profiles. Upstream tracing stops at a classified headwater, another junction, inconsistent evidence, 32 links or 20 km; it is bounded to 256 network queries and 500,000 vertices. Spatial corroboration requires at least five of nine interior samples within 30 m of an approved same-name mapped record. This is not proof of identity. Elevations use the existing approved GA DEM and terrain Python environment, a bounded extract and 21 samples per immediate branch. Missing terrain is reported explicitly. Longer branches, steeper drops and downstream preferences never choose an unnamed headwater. Alternatives, source queries and terrain checksums are retained; restarting resumes completed checks. The assessment cannot be applied to published geometry or certify a physical source. Existing dotted upstream alternatives remain available on the feature map.

If a unique approved destination polygon is found but no mapped connection, the action may propose a dotted straight-line estimate to its nearest shoreline. Explicit confirmation and review notes are required to apply it. This preserves recorded geometry and length, retains partial status and queues processing with automatic AI research disabled. Pending polygons cannot supply an applied estimate. Multiple distinct approved destination polygons require a separate identity decision. No connector is inferred solely from an AI statement or a lake name.

Completed layer checks are checkpointed and survive restart. An AI dispatch reservation is saved before calling the provider, so interruption cannot silently repeat a paid request; use **Refresh unchanged findings** explicitly to retry it. Unchanged ready findings are reused for 30 days. Source, geometry or settings changes invalidate prior proposals. Deferring or dismissing the report cancels the action.

- **Check registered source:** query an existing ArcGIS layer or GeoJSON source by exact feature name and optional alternative names. Retain query URLs, fields, match counts and up to five sampled records with an unverified map preview. A sample is not a complete extent or proof of identity. Pending sources can be checked but must go through separate licence/attribution approval before use; approval changes require a fresh investigation.
- **Review feature retry:** propose reprocessing the current feature with its existing settings and approved datasets.
- **Process prerequisite river:** for a valley report, explicitly name a river to process or reuse. This does not infer principal drainage, associate the river with the valley, select landform records or approve a valley boundary.

Application requires an explicit confirmation. Source preference and aliases are individually opt-in; aliases also require an identity-evidence note. An existing reviewed valley definition, terrain setup or geographic connection/junction review cannot be silently overwritten through this shortcut. Use **Feature settings** for those changes. Proposals become unusable if the report, source, processing settings or feature result changes. Application and its audit entry are transactional, and repeated submission cannot queue the action twice.

Newly queued processing uses approved data with automatic AI research disabled. Joining an already active prerequisite preserves that job's existing policy. **New research** on the feature remains a separate, explicit AI request. The report shows before/current processing outcomes: an applied action or handled recommendation does not mean the feature is geographically resolved.

Under **Recommendations**, assign each original step to **GeoXpl investigation**, **Your decision** or **Specialist / development**, and save evidence/notes and an Open, Handled or Deferred disposition. Recommendation text is never executed as arbitrary code or converted automatically into geographic approval. GMU landform selection, terrain interpretation and unsupported processor work remain explicit geographic/development tasks; this workflow does not automate those decisions.

**Report disposition and notes** retains **Mark reviewed**, plus **Defer**, **Dismiss** and **Resume report**. Deferral/dismissal requires a reason, cancels unapplied report investigations, and does not alter source approvals, feature geometry or already queued feature processing. Research filters separate active, deferred and historical/dismissed reports. A newer report or superseded request makes the old report read-only. **History** preserves investigation results, review decisions, selected changes and linked processing outcomes. The additive `report_workflows` and `report_actions` tables are created on startup; existing reports and approvals are retained.

## Local deployment (Windows, macOS or Linux)

### Restart-safe river batches

Start GeoXpl normally with `npm start`, then use a second terminal in the project directory:

```powershell
npm run batch -- enqueue scripts/data/victoria-long-rivers.json
npm run batch -- status victoria-long-rivers-20-v1
```

The supplied manifest contains **20 long-river candidates**, a provisional top-20 selection rather than a certified ranking. Its `selectionNote` and references define the scope, screening limitations and exclusions. Do not present import order or partial measured lengths as an authoritative ranking. Approved datasets supply all actual geometry; screening references are not automatically approved geographic sources.

**Administration > Batches** shows progress, outcomes and links to the saved results. A settled request may be partial or need evidence; it does not necessarily mean a verified full river. Existing active geometry is reused, including partial results. Existing active requests are joined without changing their settings or AI policy. Missing results are queued (or retried once) with automatic AI research disabled. Explicit administrator **New research** remains available. Failed and evidence-limited requests do not loop automatically; the worker continues with the next queued request.

Batch creation is one SQLite transaction: the manifest, membership, jobs and per-job research policies persist together. Repeating the same command is a no-op; using the same batch ID with different content is rejected. Optional River suffixes are deduplicated. Other batches can reference the same job without duplicating geometry. The authenticated `/api/admin/batches` endpoints also support POST creation and GET progress.

After shutdown, restart the same deployment with the same `GEOXPL_DB` (default `runtime/geoxpl.sqlite`) using `npm start`. Queued jobs continue and interrupted imports/processing are requeued. A partially executed river can restart from the beginning; completed features are not reprocessed just because the server restarts. SQLite uses WAL, full synchronous commits and a busy timeout. Back up the database using SQLite's backup API, not by copying an active `.sqlite` file alone.

This does **not** install a Windows startup service, keep processing while the laptop is off, or require Codex to remain open. Keep one GeoXpl server/worker per database. The batch command only enqueues work; it does not start a second worker.

### Contour overlay

The map legend has a **Contours (Victoria)** checkbox, available before or after a feature search. It defaults off and remembers its setting in browser local storage when permitted. The overlay sits above the OpenStreetMap basemap but below feature highlights. It changes no stored geometry, measurements or processing jobs, and needs no API key or Python setup.

Contours come from the official [Vicmap Elevation 10-20 Contours & Relief](https://discover.data.vic.gov.au/dataset/vicmap-elevation-10-20-contours-relief) WMS layer `open-data-platform:el_contour`, licensed CC BY 4.0, attributed to the State of Victoria (Department of Transport and Planning). Coverage is Victorian, not Australia-wide. Elevations are in metres. These mapped contours are independent of the SRTM terrain-valley estimate and are not a flood-risk or cadastral product.

`src/contours.ts` defines transparent, browser-fetched EPSG:3857 tiles from `https://opendata.maps.vic.gov.au/geoserver/wms`. The overlay starts at map zoom 7 and is bounded to the dataset extent. A numeric SLD filter avoids the provider's currently broken default string filter on altitude. It renders 500 m contours at broad scales, 100 m contours at intermediate scales, and all available 10-20 m source contours at detailed scales, with stronger labelled 100 m index contours. It does not interpolate missing contours. A coverage/scale status and an independent retry control handle unavailable tiles without interrupting the basemap or feature search. Internet access to the Victorian service is required; availability and data currency remain provider-dependent.

### Starting locally

Requires **Node.js 24 LTS** and npm. Run from the repository root:

```powershell
cd C:\Git\geoxpl
npm ci
npm run build
npm test
npm run dev
```

Open **http://127.0.0.1:4173**. Open **http://127.0.0.1:4173/admin** and create a password of at least 12 characters. First-run browser setup is available only with a loopback-bound server. `npm run admin:password` also sets or resets the password using a masked terminal prompt, and revokes existing sessions.

For production assets, use `npm start` after `npm run build`. Both commands serve the frontend and API from one port. Set `PORT` in `.env` to choose another port. Run only **one application instance** against each database; the worker is embedded in the server. Closing the browser does not stop jobs. Stopping the server pauses processing; interrupted active jobs are retried at the next start.

Persistent local data is in `runtime/geoxpl.sqlite` and its SQLite journal files. It is excluded from Git. The requirement document and its existing edits are not replaced by this implementation.

## AI configuration

Copy `.env.example` to `.env` and set:

```dotenv
PORT=4173
HOST=127.0.0.1
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=your-web-search-and-structured-output-capable-model
AI_REQUESTS_PER_HOUR=3
```

Select a model available to your API account that supports the Responses API, web search, and structured outputs. There is deliberately no silently selected model. Restart the app after changes. `/admin` shows whether both required values are configured; it does not test API credentials. Keys remain on the server and are never sent to the browser or stored in research reports. API usage may incur charges.

AI receives the feature name/type, processing gaps and registered source metadata. It returns evidence links, recommendations and candidate source settings. It cannot approve datasets, supply geometry or execute generated code. Approving a missing-capability recommendation records the decision; implementing a new algorithm still requires development work. See the official [web search](https://developers.openai.com/api/docs/guides/tools-web-search) and [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs) documentation.

## First search and source approval

1. Search for `Murray River` with type `River`.
2. If no approved data is available, the job produces a research/configuration report. The public view asks the user to retry later.
3. Open `/admin`, inspect **Research**, then **Source registry**.
4. Review a candidate or add a source. Provide a specific ArcGIS layer URL ending in its numeric layer ID, or an HTTPS WGS84 GeoJSON FeatureCollection; configure its name and object-ID fields.
5. Verify and enter licence and attribution. Leave completeness as partial/unknown unless the source actually supplies entire named features. Approve the source.
6. Changed source approvals queue only associated requests: published evidence dependencies, explicit source settings, positive previous imports, or the latest report's candidate-source recommendations. Unrelated requests and completed results are not retried merely because they have the same feature type. Source revocation still withdraws dependent geometry; active/queued requests are not queued twice. Label/notes-only edits do not invalidate geometry. Under **Requests**, open the feature-settings control to approve feature-specific aliases and optionally choose the geometry source. Saving changed settings queues processing. Suggested aliases come from that feature's research reports, not from global source aliases.

Ordinary river imports exclude the official Geofabric waterbody layers 9, 10 and 27; these are destination context for explicit gap investigations, not river centrelines. Approving them does not trigger a river-wide retry. Known Geofabric V3 network layer 6 MapServer/FeatureServer aliases are imported once per request. An explicitly preferred source wins; otherwise the current geometry source is retained when possible. Other datasets and different layer numbers are not treated as equivalent. Skipped aliases are recorded in the activity log. Explicit Retry remains available when a newly approved source has no recorded association with the request.
7. Repeat the original search. A resolved result is displayed and fitted on the map; incomplete work remains pending or partial.

**Mark reviewed** records a research decision; it does not execute recommendations or retry the job. Reviewing the latest report moves a waiting request to **Needs geographic evidence**, retaining its current outcome and geometry. Older reports cannot change the current processing stage. **Retry** checks the sources again, but reuses research for unchanged selected-source evidence. Outages or changes in comparison-only sources do not demand another review. Unchanged raw snapshots are reused. **New research** explicitly requests a fresh report and confirms possible API charges. Source approval remains separate.

### BoM Geofabric routes

Configure the approved river source as follows. The AWDS catalogue/search page is a discovery page, not an import endpoint.

| Setting | Value |
| --- | --- |
| Format | ArcGIS |
| Layer URL | `https://hosting.wsapi.cloud.bom.gov.au/arcgis/rest/services/ahgf/Geofabric_V3x_All_Products/MapServer/6` |
| Name field | `name` |
| Object-ID field | `objectid` |
| Version | `3.3` |
| Licence | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| Attribution | Commonwealth of Australia (Bureau of Meteorology) 2022 |
| Completeness | Unknown; evaluate the requested route, not all rivers globally |

The equivalent official `FeatureServer/6` URL also invokes this adapter. Supporting queries use the canonical `MapServer` service: endpoint nodes from layer `3` and preferred-flow records from table `37`. See the [BoM licence and access page](https://www.bom.gov.au/water/geofabric/download.shtml) and [product guide](https://www.bom.gov.au/water/geofabric/documents/v3_0/ahgf_productguide_V3_0_release.pdf). It uses the unfiltered **NetworkStream - All** layer, not the display layer that omits minor/unnamed connections.

For Murray River, approve the feature alias `River Murray` and select this source under the request's feature settings. Exact name matches seed the import; published `nextdownid` links add downstream records, including modelled waterbody connections. At a junction, continuity of the requested name takes priority over another named watercourse. Published preferred-flow IDs, then downstream IDs, resolve remaining choices. The processor never chooses a branch by shortest distance. These are explicit application rules applied to publisher data, not a publisher-certified main-stem designation.

Resolution requires exactly one named headwater route per identified river, known flow directions, consistent node IDs and coordinates, and a classified headwater. The downstream endpoint must be either a classified terminal node with an end-of-network marker, or a verified receiving-river confluence. Missing referenced records, cycles, ambiguous branches, competing headwaters within one river or gaps keep that result partial. At least 95% of route length must match the requested name/approved aliases; this conservative screen prevents long continuations through another river, but is not independent proof of identity. If that screen fails, a nonmatching downstream tail is excluded from displayed geometry and measurements, with its HydroIDs retained in diagnostics; the last named reach is not promoted to a verified mouth. There is no river-name or coordinate-specific shortcut in the processor.

For a potential confluence at the end of a named reach, the importer retrieves all immediate incoming and outgoing streams plus the junction point. The rule requires a published junction classification, exactly one outgoing receiving stream, and exactly one incoming stream bearing the same receiving-river name. Both that stream and the tributary must have downstream IDs pointing to the outgoing stream. Node IDs, known flow directions and the three stream endpoints must agree with the junction coordinates. A change of name alone is insufficient. If the requested name or an approved alias continues downstream, the river is not stopped there. Ambiguous junctions remain partial. Without a same-named receiving stream entering the junction, a name transition is not classified as a confluence; existing network-terminus and 95% named-length checks still apply.

An exception supports two named streams forming a differently named watercourse. Authenticated feature settings can contain `formationJunctions`, each with `nodeId`, `tributaryHydroId`, `joiningHydroId`, `downstreamHydroId`, `joiningName`, `downstreamName`, an HTTPS `evidenceUrl`, and a review `note`. This applies only to the supported BoM network and requires exactly two incoming streams, the reviewed names/IDs, a classified junction, consistent downstream links, known directions, and coincident geometry. Missing or changed evidence cannot approve the endpoint. The naming reference and supporting network records remain in provenance; neither joining nor downstream geometry is added to the requested feature. A verified downstream junction does not approve an uncertain headwater. Ordinary settings saves retain these reviews; changing aliases clears omitted reviews. Explicit `formationJunctions: []` removes them.

For uncertain named starts, separately named upstream tributaries outside the approved query/aliases are identified in diagnostics and excluded from automatic upstream estimates. Unnamed possibilities can still be shown dotted, remain unverified, and never add to recorded length. This does not choose a headwater simply because only one unnamed possibility remains.

A verified confluence ends the displayed route at the junction. The receiving river's upstream/downstream records are retained as `confluence_support` evidence, not added to the displayed geometry or length. Processing evidence records the termination rule and contributing HydroIDs. The endpoint panel displays **BoM river confluence** and the receiving river's name. This is a dataset-derived endpoint, not an independent survey.

When the named network starts at a junction rather than a classified headwater, the importer retains immediate incoming streams and their upstream nodes as identity evidence. The processor can show a **partial directed named reach**, but never chooses an unnamed headwater by length, catchment size or proximity. The `source` remains null; `mainStem.namedStart` identifies the beginning of the available reach, and `mainStem.headwater` lists upstream HydroIDs needing identity evidence. Supporting geometry is not appended to the route. Even a single unnamed upstream stream or a global completeness approval cannot remove this gap. These results remain outside the resolved catalogue and do not request another AI review automatically.

Imports are bounded at 10,000 route-network segments, 500 downstream expansion rounds, 128 potential confluences and 128 named starts (at most 10,000 adjacent supporting stream records), with supporting queries batched at 50 IDs. Raw geometry, endpoint records, upstream identity evidence, junction evidence and preferred-flow evidence are retained together in a checksum-covered version-3 snapshot. Every chosen segment and branch decision remains inspectable. No coordinates are snapped, bridged or added from another source. Older snapshots cannot establish evidence they never imported; retry imports that evidence using the approved source.

Resolved results have confidence `derived_published_network`. Both partial and resolved directed results show **km of BoM modelled flow path**; only supported endpoints get green/red markers. Geofabric's terrain-derived route, including waterbody connections, is not a surveyed river centreline or independently verified physical source-to-mouth boundary. A modelled terminus may differ from a named lake boundary. Its measured length can differ substantially from conventional published river lengths. Generic candidate processing below remains available for other sources. The [Avoca evidence review](docs/Avoca-river-evidence-review.md) records one such investigation, not additional processor rules.

### Generic main-stem candidates

For branching river networks, the processor now builds a distance-weighted graph from exact shared coordinate vertices. It compresses degree-two chains, uses Graphology's Dijkstra routing, and selects the longest of the shortest routes between open endpoints in each connected component. This removes side branches and chooses shorter alternatives through braids. Routing is bounded at 250,000 vertices overall, and 128 endpoints / 512 junctions per component; closed networks or larger graphs remain unresolved with an explicit reason.

This is a **geometric candidate**, not a verified hydrological main stem. The longest endpoint route can choose the wrong headwater or distributary; the shortest braided route can choose the wrong channel. No flow direction, source or mouth is inferred as fact. No coordinate snapping, intersection noding or cross-source stitching alters its recorded geometry. Separate components remain separate there; the interpolation overlay described above may connect them visually. Evidence refers only to records contributing to the candidate; original imports and the full named network remain available. In the map, switch between **Main-stem candidate** and **Named network**. The raw named-network view hides the candidate's estimates. Measurements refer to the selected view, not a certified river length.

A candidate stays partially resolved and out of the resolved catalogue, even when the source's coverage is marked complete. Candidate processing stops at **Needs geographic evidence** without automatically creating another AI report. Explicit **New research** remains available. A suitable directed dataset such as Geofabric can provide the additional flow, endpoint and connector evidence; changing an approval label alone cannot.

Named-feature imports use exact case-insensitive matching of the submitted name and approved aliases, including both river-name forms described above. This is not substring or fuzzy matching; other feature types and geographic qualifiers remain distinct. Sources must use public HTTPS addresses; private network URLs, redirects and oversized responses are rejected. ArcGIS imports union object IDs across names and retrieve at most 100 records per batch, shortening batches further to keep request URLs within 1,800 characters. Imports are limited to 25,000 records; GeoJSON responses are limited to 20 MB. Import limits and unsupported formats produce reviewable failures.

### Partial valley-floor estimates

Where a named valley polygon is unavailable, an administrator can associate **reviewed landform records** with a **resolved principal river**. This produces an **Estimated valley floor**, always `partially_resolved`, with a dotted boundary and separately labelled estimated area. It is not a complete ridge-to-ridge valley, a wine region, a catchment, or flood-risk mapping. It stays outside the resolved catalogue, but searching the name displays the saved estimate immediately. The job stops at **Estimate available**, without another automatic AI-review loop. Explicit new research remains available.

The first landform adapter uses [Victoria's GMU250 geomorphology dataset](https://discover.data.vic.gov.au/dataset/geomorphology-of-victoria), licensed CC BY 4.0. Register the **Victorian GMU250 landforms** format and approve its licence and attribution. The endpoint is `https://opendata.maps.vic.gov.au/geoserver/wfs`, layer `open-data-platform:gmu250`. Under a valley's **Feature settings**, select this source, a resolved principal river, reviewed `gmu250.*` record IDs, a geographic evidence URL, and a scope/limitations note. These per-feature associations are data, not hard-coded feature names. Selecting records requires geographic review; the system does not infer a valley merely by replacing "Valley" with "River".

The adapter requests only those IDs in WGS84, checks that every requested record was returned exactly once, and saves the raw response geometry, request URL and checksum. The initial supported classification is GMU `1.3.3` (terraces, fans and floodplains), pattern `TER`, element `TEP`. Other classes require an explicit processor rule, not a change to the source's completeness label. Polygon components must intersect the approved principal river and Victoria. Turf unions the retained polygons, preserves holes, and computes their combined area. No river buffer, rectangular extent, or invented connecting polygon becomes the valley boundary. Limits are 32 reviewed records, 128 retained polygon components, 500,000 input vertices and the existing 20 MB response limit.

The association itself is an interpretation: mapped polygons may extend along tributaries and omit valley sides or gaps. Generalised regional mapping is not suitable for property-level boundaries. Provenance includes the landform records and supporting river evidence. Reprocessing or withdrawing the principal river invalidates the dependent estimate, preserving its audit history; retry with a current resolved river to refresh it. Source changes also invalidate dependent results. The floor-only path needs no extra service. Optional terrain processing below adds a Python environment, but still cannot certify a complete named valley.

### Terrain-derived valley extents

An administrator can extend a reviewed floor onto adjoining slopes using the **Geoscience Australia elevation** source format. The public map then offers **Terrain extent / Valley floor**, with separate areas and a dotted, hideable boundary. Both views remain estimates, always partial. No mountain catalogue or AI-generated geometry is involved. This does not automatically enable terrain processing for all valley searches.

Install **Python 3.11 or 3.12** and the pinned dependencies once, from the repository root:

```powershell
py -3.12 -m venv .venv-terrain
.venv-terrain\Scripts\python.exe -m pip install -r terrain/requirements.txt
.venv-terrain\Scripts\python.exe -m unittest discover -s terrain -p "test_*.py"
```

On Ubuntu, install `python3-venv`, then use `python3 -m venv .venv-terrain` and `.venv-terrain/bin/python` for the two Python commands. Docker installs this environment during its image build. The optional `TERRAIN_PYTHON` environment variable must name an absolute Python executable path when using a different environment. No shell command or user-supplied Python code is executed. Restart GeoXpl after setup.

Register and approve the source with its verified licence and attribution, then select it under **Feature settings > Terrain elevation source** for a valley with a reviewed floor. The supported endpoint is:

`https://services.ga.gov.au/gis/services/DEM_SRTM_1Second_2024/MapServer/WCSServer`

The format fills in the type, endpoint and placeholder coverage fields. Set coverage to Partial. Dataset documentation and attribution are in the [Geoscience Australia SRTM DEM specification](https://knowledge.dea.ga.gov.au/data/external-data/ga-srtm-1-second-dem/). The licence is CC BY 4.0. The service edition is 2024, but the underlying SRTM measurements date from February 2000.

**Method:** WCS coverage 1 supplies actual heights, not a coloured basemap. A 12 km padded extract around the reviewed floor is sampled at 3 arcseconds (native source: 1 arcsecond) and reprojected to an Australian Albers 90 m grid. Rasterio handles reprojection. SciPy smooths the heights and computes relative elevation against a regional mean. Scikit-image's marker-controlled watershed grows the floor's label across that relative-elevation surface, competing with other terrain lows. Shapely unions and simplifies raster polygons while retaining the original floor. This is terrain segmentation, not hydrologic catchment delineation or a claim that every boundary point follows a surveyed ridgeline.

The administrator's terrain scale defaults to 1,000 m and is bounded to 750-2,000 m. The processor also runs at 75% and 125% of that scale and records the area range and spatial agreement. Agreement is a sensitivity diagnostic, **not a probability of correctness**. Subtle divides, urban terrain, vegetation effects and the chosen floor association can affect the outline. Named upstream/downstream limits are not inferred. No arbitrary expansion is used when terrain evidence fails.

**Safety and provenance:** raw GeoTIFFs are retained under `runtime/terrain`, with checksums, request bounds, source/import IDs, library versions, grid resolution and parameters in the processing evidence. Only the fixed official HTTPS endpoint is supported. Missing heights, wrong georeferencing, extract-edge contact, invalid geometry and excessive expansion fail closed. Extracts are capped at 1.2 million input cells and 32 MB; processing has a five-minute timeout. A failed terrain attempt leaves a usable floor-only estimate with its reason, without automatically asking for another AI review. Source approval, settings and principal-river evidence are rechecked after processing. Retries re-fetch and recompute the extract; keep the raster files with database backups.

This earlier floor-anchored implementation remains available for existing definitions and historical revisions. It is experimental and not calibrated against an authoritative valley boundary, and is not suitable for flood risk, cadastral boundaries or planning decisions. Other floor-anchored valleys still need a reviewed floor association.

### Vicmap terrain-reasoning pilot

The newer, explicitly enabled pilot covers **Yarra Valley (Yarra Glen-Warburton study area)**, **Ovens Valley (Bright-Myrtleford study area)** and **Loddon Valley (Newbridge-Bridgewater study area)**. These are bounded physical study areas, not assertions about the full extent of those names or tourism regions. The two comparison areas contrast alpine relief with low-relief plains. Study windows and contextual references are recorded in `server/terrain-pilot-config.js`.

The source is [Vicmap Elevation DEM 10m](https://discover.data.vic.gov.au/dataset/vicmap-elevation-dem-10m), CC BY 4.0, served as **numeric single-band LERC heights**, not shaded relief, from `https://tiles-ap1.arcgis.com/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_10m_DEM/ImageServer`. The nominal 10m dataset has mixed source epochs (1990-2018), AHD heights, about 5m vertical RMSE and 12.5m horizontal RMSE. The pilot uses cache level 13 (19.1 Web Mercator metres, approximately 15 ground metres here), resampled to a **30m Australian Albers analysis grid**; this is not a 10m-accurate boundary. Retained compression-error metadata is also reported.

Install the updated pinned Python requirements using the commands above. With GeoXpl stopped and a database backup made, register the verified DEM source and queue the three pilot requests:

```powershell
node --env-file-if-exists=.env scripts/terrain-pilot.mjs --approve-source
npm run build
npm start
```

This preserves the Yarra feature identity and earlier geometry revisions, and creates separate Ovens/Loddon valley requests. Existing saved Geofabric river identities and revisions must match before publication. It does not alter the river geometry or ingest book content. AI research is not involved. Repeating the command does not republish unchanged completed pilots; use `--retry` for an explicit repeat. Jobs resume after a server restart. The command uses `GEOXPL_DB` or the default `runtime/geoxpl.sqlite`.

**Reasoning:** PyFlwDir derives bounded D8 drainage, with a maximum depression-fill depth of 5m. Mapped river cells can follow terrain flow up to 300m to channels draining at least 0.5km2; at least 35% must match. Supporting drainage excludes neighbouring basins but is not itself the valley boundary. Relative-elevation watershed segmentation competes with neighbouring lows at 750m, 1500m and 3000m neighbourhood scales; the middle setting is the central interpretation. Ridge, low, slope and height-above-drainage diagnostics are retained. Candidate valley sides can be included. Study-window cuts and named longitudinal scope remain explicit analyst assumptions.

Under **How this was mapped**, compare **Central**, **Common area** (intersection of settings) and **Wider envelope** (union), all with dotted estimated outlines. The panel reports the rules, mapped-drainage agreement, scale-dependent areas, weak-relief edge share, artificial study cuts, source accuracy and retained input checksum. Agreement is sensitivity, not probability or validation. Weak relief comparable to DEM error is flagged even when settings agree. All three outputs stay **partially resolved** and are unsuitable for flood, property or planning decisions.

**Retention and limits:** `runtime/terrain-reasoning` stores checksummed numeric tiles, input manifests and computed results. Back it up with SQLite. Per study: at most 1,200 tiles, 160MB compressed input, five million analysis cells and a 15-minute computation limit. Four bounded download requests use up to three connection retries. Wrong service metadata, missing samples, inconsistent shared tile edges, changed input revisions/approvals, invalid geometry and excessive extraction fail without inventing a polygon. Successful cached tiles and computed outputs survive interruption; an unchanged repeat does not add a geometry revision. Existing revisions remain immutable. Library versions and source evidence are retained with each new geometry.

### Loddon flood-supported floor and boundary evidence

The Loddon pilot can use the [North Central CMA 1% AEP Flood Extent archive](https://data.gov.au/data/dataset/244468a2-f9ee-4663-8440-72b89425efd6), declared **CC BY 2.5 Australia**. The retained archive was published on 21 November 2021. It is not the newer Flood Eye service and is not assumed current. The adapter verifies the catalogue licence and exact resource URL before retaining the ZIP; a changed source version creates a separate retained snapshot.

Only polygon components that intersect the saved Loddon River are selected, and only where the source explicitly says **AEP 1%, Modelled, High reliability**. The current selection is the **Bridgewater Flood Management Plan 2015**, scenario `BRID15ARI100`, record modification date 23 June 2015. These are publisher attributes, not independent validation. Older low-reliability estimates, unknown scenarios and unrelated drainage are excluded. The published flood evidence is partial; absence of selected mapping means unknown, not safe or outside the valley. No flood depth, present-day flood forecast or property clearance is calculated.

The floor candidate retains this selected flood mapping and adds connected terrain within 300m where slope is at most 3 degrees, modelled height above drainage is 0-10m and 1500m relative elevation is at most 5m. These are explicit experimental interpretation rules, not a validated flood model or a guaranteed minimum valley. Surrounding terrain is compared at the existing three scales. The original study `[143.86,-36.82,144.12,-36.50]` expands to `[143.74,-36.84,144.23,-36.46]`, within the existing five-million-cell processing limit. The whole named Loddon Valley and natural longitudinal endpoints are not inferred.

The map offers **Terrain extent / Valley floor** and an independent **Published flood evidence** overlay. Blue is the selected archived flood scenario; magenta dotted lines are estimated terrain/floor edges; grey dashed lines are artificial study limits. Polygon boundary segments within 45m (1.5 analysis cells) of the study window are classified as study cuts, rather than drawn as natural edges. These classifications are saved for the central, common-area, wider-envelope and floor geometries. **How this was mapped** records the floor rule, selected study and source dates, excluded record counts, archive checksum, attribution, licence and artificial-cut lengths. High parameter agreement does not establish accuracy on the low-relief plain.

After installing the updated Python requirements, stop the server and back up SQLite. Enable the existing Loddon request only:

```powershell
node --env-file-if-exists=.env scripts/update-loddon-flood.mjs --approve-source
npm run build
npm start
```

The previous Loddon feature identity and all geometry revisions are retained; Yarra/Ovens pilots are not queued. The source format is `nccma-flood` and is excluded from automatic vector imports. Both flood and DEM approvals, versions, settings and river revision are rechecked before publication. `--retry` explicitly repeats a completed request; unchanged inputs do not add a geometry revision. Raw flood ZIPs and source snapshot metadata are stored in `runtime/flood-support`; keep this directory with `runtime/terrain-reasoning` and database backups. No AI research is involved. PyShp reads the bounded archive without extracting paths; Shapely/GEOS validates projected and geographic output topology before Node checks dimensions, structure and bounds, avoiding a duplicate quadratic JavaScript check on detailed source polygons.

## Loddon DEM catchment display

The configured Loddon Valley pilot can also retain a separate DEM-derived catchment estimate. The three display choices are Terrain extent, Valley floor and DEM catchment. The catchment includes upstream tributary basins and hills; it is not a valley or flood boundary. The saved Loddon river path remains visible for orientation. "How this was mapped" retains the drainage method, coverage checks, elevation checksum, approximate published-area comparison and limitations for each revision.

The catchment processor uses the approved Vicmap numeric elevation service over a larger bounded domain, level-11 cache samples (76.4 projected metres), a 120 m equal-area analysis grid, and PyFlwDir D8 routing with depression filling. It unions land contributing to supported saved river reaches, rather than assuming that one outlet on the modified northern plain reliably describes all drainage. Only downstream adjustments up to 360 m onto channels with at least 5 km2 upstream area are accepted. At least 65% of mapped river cells must match; the actual match share is retained, not interpreted as confidence. Missing elevations are excluded, not interpolated. Study and missing-data cuts are recorded separately from estimated drainage divides. No detected cutoff does not prove a complete or correct catchment. Irrigation transfers, groundwater, culverts, levees and divided flows are not modelled. The approximately 15,000 km2 published Loddon catchment is a comparison only; a difference is not silently corrected.

After installing the existing optional Python requirements and backing up SQLite, enable this display on the existing Loddon request:

```powershell
node --env-file-if-exists=.env scripts/update-loddon-catchment.mjs
npm run build
npm start
```

The saved job and checksummed tile cache make processing restart-safe. The previous valley and floor geometries remain unchanged, and earlier revisions remain available. Unchanged reruns add no revision. `--retry` explicitly requeues an existing catchment. Other features are not queued. Keep `runtime/terrain-reasoning` with the database backup. No new source approval or AI research is performed.

## Ubuntu deployment with Docker Compose

Install Docker Engine and the Compose plugin using [Docker's Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/). Clone this repository and run:

```bash
cd geoxpl
cp .env.example .env
# Edit .env for AI configuration, if required.
docker compose build
docker compose run --rm app node scripts/admin-password.js
docker compose up -d
docker compose logs -f app
```

The app is reachable on the server at `127.0.0.1:4173`; it is not exposed publicly by Compose. From another machine, use an SSH tunnel:

```bash
ssh -L 4173:127.0.0.1:4173 your-user@your-server
```

Then open `http://127.0.0.1:4173` on that machine. The named volume `geoxpl-data` stores jobs, source imports, reports and passwords. `docker compose down` preserves this volume; do not use `down -v` unless intentionally deleting all application data.

For a public deployment, put an HTTPS reverse proxy in front of port 4173, preserve the Host header, and set `SECURE_COOKIES=true` in `.env`. Browser administrator setup stays disabled in the container. Review the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and choose an appropriate tile provider before increasing traffic. The current provider URL is in `src/MapView.tsx`; rebuild after changing it. Public OSM tiles do not support bulk/offline downloads or guaranteed availability.

## Ubuntu deployment without Docker

Install Node.js 24 LTS from an official distribution. Place the repository in `/opt/geoxpl` and create a service account:

```bash
sudo useradd --system --home /opt/geoxpl --shell /usr/sbin/nologin geoxpl
cd /opt/geoxpl
npm ci
npm run build
npm test
sudo install -d -o geoxpl -g geoxpl /opt/geoxpl/runtime
sudo -u geoxpl npm run admin:password
sudo cp deploy/geoxpl.service /etc/systemd/system/geoxpl.service
sudo systemctl daemon-reload
sudo systemctl enable --now geoxpl
sudo journalctl -u geoxpl -f
```

The service file assumes Node is `/usr/bin/node`. Check `command -v node` and adjust `ExecStart` when necessary. Make `.env` readable by `geoxpl` and restrict other access if it contains credentials. Set `ALLOW_ADMIN_SETUP=false` before placing the application behind a public reverse proxy. Use the SSH tunnel or HTTPS proxy arrangement above.

## Updating and backups

Stop the single app instance before a filesystem backup; copy the entire `runtime` directory, not just one live SQLite file. For Docker, stop the service and back up the named volume with your normal Docker-volume backup procedure. Back up `.env` separately in a secure location.

After updating code, run `npm ci`, `npm test` and `npm run build`, then restart the systemd service; or use `docker compose up -d --build`. The additive `feature_settings` table is created automatically on startup without changing existing source approvals, reports or imports. Reprocess older features to apply the source-selection and identity checks. Source approval changes invalidate dependent published features and retain prior derivations/import snapshots.

## Structure and checks

```text
src/           React map, search and administration
server/        API, SQLite store, worker, importers, processors, AI research
terrain/       Pinned Python terrain processor and synthetic terrain tests
scripts/       Administrator password and reproducible boundary download
tests/         Job, approval, import, security and geographic regression checks
public/        Open-licensed Victoria outline and its provenance
deploy/        Example Ubuntu systemd service
```

`npm test` runs offline regression tests with explicitly synthetic test geometry. `npm run build` type-checks the frontend and builds static assets. `GET /api/health` reports service readiness. `npm run boundary:download` refreshes the map outline from geoBoundaries and rewrites its provenance manifest; review changes before committing.

The implementation uses Node/React/SQLite to keep the first pilot deployable as one process. PostGIS, distributed queues and automated source-update sweeps have not been added. Terrain processing is an optional local Python subprocess; floor-only and river processing do not require Python. This README describes the implementation; the dated requirement remains the product specification.
