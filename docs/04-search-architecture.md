# skillhub Search Architecture

## 1 SPI Interfaces

```java
public interface SearchIndexService {
    void index(SkillSearchDocument doc);
    void batchIndex(List<SkillSearchDocument> docs);
    void remove(Long skillId);
}

public interface SearchQueryService {
    SearchResult search(SearchQuery query);
}

public interface SearchRebuildService {
    void rebuildAll();
    void rebuildByNamespace(Long namespaceId);
    void rebuildBySkill(Long skillId);
}
```

## 2 SearchQuery Model

```java
public record SearchQuery(
    String keyword,
    Long namespaceId,           // optional, search within a namespace
    String namespaceSlug,       // optional
    SearchVisibilityScope scope, // ACL projection, computed and injected by the application service layer
    SortField sortBy,           // RELEVANCE / DOWNLOADS / RATING / NEWEST
    int page,
    int size
) {}

// Search visibility scope projection, computed by the application service layer for the current user
public record SearchVisibilityScope(
    boolean includeAllPublic,        // whether to include all PUBLIC skills
    Set<Long> memberNamespaceIds,    // namespaces where the user is a MEMBER (NAMESPACE_ONLY is visible)
    Set<Long> adminNamespaceIds,     // admin context; portal search does not show PRIVATE because of this
    String userId                    // current user ID, null when anonymous; PRIVATE is managed in "My Skills"
) {}
```

ACL projection rules:
- Anonymous user: `includeAllPublic=true`, the remaining sets are empty, `userId=null`
- Logged-in user: `includeAllPublic=true`, `memberNamespaceIds` = namespaces the user belongs to, `adminNamespaceIds` = namespaces where the user is ADMIN or above, `userId` = current user ID

In the phase-one PostgreSQL implementation, `SearchVisibilityScope` is converted into WHERE conditions:
```sql
WHERE (visibility = 'PUBLIC')
   OR (visibility = 'NAMESPACE_ONLY' AND namespace_id IN (:memberNamespaceIds))
```

The portal market shows only public skills and member-visible skills of the current user's namespaces. Even when the user or an administrator has access to PRIVATE details, the skill is not listed in the market. Private skills are managed in "My Skills". Query authorization uses the current `skill.visibility` and does not trust an index scope that may not be refreshed yet.

When migrating to ES, `SearchVisibilityScope` can be mapped directly to the should/filter clauses of a bool query.

## 3 Search Document Table skill_search_document

One skill corresponds to one search document, but the source semantics of the document content must converge strictly to "the current latest published version". Search consumers must verify the publication and installability conditions. They must not treat a non-empty `latest_version_id` as proof that the skill can be distributed publicly; this raw pointer has a PRIVATE upload exception, see [Lifecycle Latest constraint](14-skill-lifecycle.md#31-latest).

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | Unique, one per skill |
| namespace_id | bigint | Used for namespace filtering |
| owner_id | VARCHAR(128) | Used for PRIVATE visibility checks |
| title | varchar(256) | |
| summary | varchar(512) | |
| keywords | varchar(512) | |
| search_text | text | Expansion of `displayName`, `slug`, the effective short description, the original package `description`, and the frontmatter fields except `name` / `description` / `version` and the detail-only `metadata.overview` |
| visibility | enum | Redundant, to avoid a join during search |
| status | varchar(32) | Skill status (same as `skill.status`); the search projection uses it to filter archived or invisible records |
| updated_at | datetime | |

Unique constraint: `(skill_id)`

PostgreSQL full-text search index: the table adds a generated `search_vector tsvector` column, maintained automatically from `title`, `summary`, `keywords` and `search_text`, with a GIN index. See Section 7.

## 4 Index Write Timing

The current `SearchIndexEventListener` consumes the following events asynchronously after the transaction commits:
- `SkillPublishedEvent` (review approval, direct publish, and so on): rebuild the search document of that skill. The lifecycle service is responsible for updating the version pointer; the index listener does not recompute the pointer.
- `SkillVersionYankedEvent`: the yank service recomputes the published pointer, and the listener calls `rebuildBySkill`. Even when the rebuilder cannot find a version, it can still build a document from the skill information and does not remove the index row for that reason; an existing index row does not mean the skill is publicly searchable.
- `SkillStatusChangedEvent`: remove the search document on archive, rebuild on unarchive.
- hide/unhide currently does not emit the status events above, and does not take effect through an index status update. The query side joins the skill and filters `hidden`; public search also checks the publication state and download readiness.

Implementation basis: `SearchIndexEventListener`, `PostgresSearchRebuildService.rebuildBySkill/toDocument` and `PostgresFullTextQueryService`. After a yank with no published version, the skill must not be publicly searchable, but this result must not be written as a physically deleted search document.

## 5 Search Evolution Roadmap

### 5.1 Phase-One Data Modeling Constraints

The phase-one model "one search document per skill, content always from the latest published version" is a deliberate simplification. The latest semantics of public search is latest published; the exception of the raw persistence pointer cannot change this public contract. This model becomes insufficient in the following scenarios:

- Version-level retrieval (search the content of an old version)
- Custom tag/channel retrieval (search the version content that the `@beta` tag points to)
- Vector chunk indexing (split the SKILL.md of one skill into multiple embedding chunks)

These scenarios cannot be solved by simply changing the provider; they need table structure and index write logic changes.

**Phase-one search capability boundaries (product limits):**
- Search is based only on the content of the "latest published version"
- Searching content by version or tag is not supported
- Search results do not distinguish channels (`beta`, `stable` and other tag channels)
- The content of a skill installed through a tag may differ from the content shown in search results (search shows latest, install gets the version the tag points to)
- To support channel-aware search, the system must upgrade to version-level indexing (phase-two ES implementation)

### 5.2 Evolution Stages

| Stage | Implementation | Index granularity | Configuration or planning state |
|------|------|---------|---------|
| Phase one | PostgreSQL Full-Text (tsvector + GIN) | One per skill (latest published) | `skillhub.search.engine=postgres`; set `skillhub.search.semantic.enabled=false` to disable semantic reranking |
| Phase 1.5 | PostgreSQL Full-Text + semantic vector reranking | One per skill (latest published) | `skillhub.search.semantic.enabled=true` enabled by default |
| Phase two | ES / OpenSearch | One per skill_version + skill aggregate document | Planned |
| Phase three | Vector retrieval | Multiple per skill_version (chunk level) | Planned |
| Phase four | Hybrid ranking | Keyword + vector hybrid | Planned |

The current code implementation is already at "phase 1.5":
- PostgreSQL full-text search is still used as the primary recall
- The search document table adds a `semantic_vector` cache field
- Under relevance sorting, semantic vector reranking is appended to the full-text candidate set
- When the semantic vector is unavailable, it automatically degrades to the existing full-text relevance sorting

### 5.3 SPI Evolution Strategy

The phase-one SPI interfaces (`SearchIndexService` / `SearchQueryService`) take `SkillSearchDocument` (skill granularity) as input. When switching to ES in phase two:

1. Add the `SkillVersionSearchDocument` model (version granularity)
2. `SearchIndexService` adds an `indexVersion()` method (backward compatible; the phase-one implementation is an empty method)
3. The ES implementation writes both the skill aggregate document and the version document
4. The return result of `SearchQueryService.search()` does not change (it still returns a skill-level summary), and the internal implementation switches to ES queries

This means the phase-two switch is not zero-cost: it needs a new model, an extended SPI and an index rebuild. But phase one does not over-engineer for this, and the SPI abstraction ensures that business-layer code does not need to change at switch time.

Switching is done through `@ConditionalOnProperty` or a custom SPI loading mechanism.

## 6 Distributed Safety

`rebuildAll()` / `rebuildByNamespace()` acquire a Redis distributed lock before execution (key: `search:rebuild:{scope}`, TTL: 10min), and skip when acquisition fails.

## 7 PostgreSQL Full-Text Search Chinese Support

PostgreSQL full-text search uses `tsvector` + `tsquery` + GIN index:

```sql
-- add a tsvector generated column
ALTER TABLE skill_search_document
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(keywords, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(search_text, '')), 'C')
) STORED;

-- create the GIN index
CREATE INDEX idx_search_vector ON skill_search_document USING GIN (search_vector);
```

Chinese support plan:
- Phase one uses the `simple` tokenizer configuration (tokenize by spaces and punctuation). Chinese support is limited but has zero dependencies
- For better Chinese tokenization, install the `zhparser` or `pg_jieba` extension and replace it with the corresponding text search configuration
- PostgreSQL `tsvector` supports weights (A/B/C/D); a higher weight can be given to title to improve search relevance

Known limitation: the accuracy of the `simple` tokenizer for Chinese is lower than that of a dedicated search engine. It is recommended to evaluate search quality after Phase 2, and if it does not meet requirements, introduce ES earlier in Phase 3.


### Market source selection

`GET /api/web/skills` accepts optional `source=all|platform|github`. Omitting it keeps the
existing all-source API behavior, including CLI and compatibility callers. Invalid explicit
values return HTTP 400. Source filtering uses the current `skill.github_sync_managed` flag,
not a namespace name or a label, and is applied before ranking, total counting and pagination.
It does not grant access or alter publication rules. Same-name skills from different sources
remain separate records. Search summaries expose `source` as `platform` or `github`.

The web market defaults to platform skills. Source selection is stored in the URL, resets
pagination and participates in the query cache key. Explicit namespace links without a source
keep searching all sources. Favorites retain their existing accessible collection; source
selection does not filter them. Automatic homepage popular/latest lists request platform skills,
while explicitly curated recommendations are unchanged. The GitHub catalog keeps its existing
namespace scope and explicitly requests GitHub content.
