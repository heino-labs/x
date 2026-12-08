# skill-owner-membership-access Specification

## Purpose
Reading and writing a Skill depends on current namespace membership rather than on historical ownership. The capability states what a removed owner keeps (public published content only), what they lose (internal reads and every write), how disabled accounts and rejoining behave, and which administrator authority stays separate.

## Requirements

### Requirement: REQ-OWN-01 Member removal SHALL keep Skill ownership and content

> **Superseded in part:** for removals after the feature is enabled, "owner unchanged" is replaced by REQ-DEP-02. Content, address and history are still kept.

When a TEAM namespace member is removed, the system SHALL keep the namespace, address, current owner, versions, files and history of their Skills. Member removal SHALL NOT automatically delete, move, transfer or unpublish them. This rule does not restrict administrators from separately performing governance operations they are authorized for, and it adds no Skill handover capability.

#### Scenario: Remove a member who owns published Skills
- **WHEN** an administrator removes a member who owns Skills through the existing flow
- **THEN** the Skills stay in the original namespace, the owner is unchanged, and existing versions and visibility are not changed by the removal
- **AND** other users still access the content according to existing visibility and governance state

### Requirement: REQ-OWN-02 A removed current owner SHALL keep read-only access

> **Superseded:** replaced in full by REQ-DEP-01.

A current Skill owner whose account is active but who is no longer a member of the target TEAM namespace SHALL be able to view and download their own Skills through controlled endpoints, including private content, team-visible content, historical versions, drafts and rejected versions. Read authorization is based on the current owner, not on the historical submitter. Existing file security, governance and account restrictions still apply; the read exception SHALL NOT expose private files or open other owners' internal content.

#### Scenario: View own team-visible and private Skills
- **WHEN** a removed current owner views their own NAMESPACE_ONLY or PRIVATE Skill
- **THEN** they can view the Skill and the historical content they are entitled to read, and download it through controlled endpoints
- **AND** their namespace membership is not required to be restored

#### Scenario: Attempt to view another user's internal Skill
- **WHEN** the same user requests another owner's internal Skill or unpublished content, with no other existing authorization
- **THEN** the system denies the request under existing access rules, and owning another Skill in this namespace does not grant access

#### Scenario: User is only a historical author
- **WHEN** the user is not the current Skill owner and only has historical submission records
- **THEN** the system authorizes reads by current membership, visibility and other existing roles, and does not grant the owner read-only exception

### Requirement: REQ-OWN-03 A non-member owner SHALL NOT write to a Skill by virtue of ownership

A removed current Skill owner SHALL NOT, by virtue of ownership, perform Skill write operations: updating content, publishing or republishing versions, confirming publication, submitting or withdrawing requests, changing visibility, changing the avatar, changing Skill labels or version tags, archiving or restoring, taking down or deleting content, requesting promotion, or revoking global publication. Existing administrator authorization is handled by REQ-OWN-06. This requirement does not redefine the existing authorization of personal actions such as starring and rating.

The same boundary SHALL cover Session, API Token and client entry points, not only hidden page buttons. Token scope, CSRF and other existing checks still apply; having a scope does not mean the user still has namespace owner maintenance rights. A denied request SHALL NOT change the Skill, requests, versions, file references or publication pointers.

#### Scenario: Republish a historical version from a stale page
- **WHEN** after removal, the user republishes a historical version from a stale page or by a direct request
- **THEN** the request is denied, no new version is created and the published pointer is unchanged

#### Scenario: A Token with scope attempts a change
- **WHEN** a removed ordinary owner modifies the Skill with a Token that is still valid and has the relevant scope
- **THEN** the request is still denied for lack of current namespace membership

#### Scenario: Coverage of write operations
- **WHEN** a removed ordinary owner attempts avatar, visibility, archive, delete, label or request write operations
- **THEN** every entry point enforces the same membership boundary, with no partial change and no effect through an old bypass

### Requirement: REQ-OWN-04 Disabling and rejoining SHALL follow existing account and membership state

> **Superseded in part:** regaining maintenance on rejoin applies only while the user is still the owner (REQ-DEP-04, REQ-DEP-02). The removed owner stays without access, not read-only, until they rejoin (REQ-DEP-01).

A disabled account SHALL NOT receive the owner read exception; identity requests continue to be denied by existing authentication rules, and public content follows existing anonymous access rules. Re-enabling an account does not automatically restore removed namespace membership. When an active user rejoins and is still the current owner, the system SHALL restore maintenance capability under existing membership rules; if they are no longer the current owner, rejoining does not automatically grant them the Skill. No permanent account deletion SHALL be added, and existing Token revocation and expiry policies SHALL NOT change.

#### Scenario: A disabled account tries to read its own private Skill
- **WHEN** a disabled account requests its own private content with its Session or Token
- **THEN** account authentication rules deny the request, and an owner match does not grant access

#### Scenario: Re-enabled but not yet rejoined
- **WHEN** a removed user's account is re-enabled but is still not a member of the target namespace
- **THEN** the current owner stays read-only and write access is not restored

#### Scenario: An active account rejoins
- **WHEN** a user with an active account rejoins the target namespace and is still the current Skill owner
- **THEN** maintenance capability is restored under existing state, scanning and review rules, without moving or rebuilding the Skill

### Requirement: REQ-OWN-05 Submitted requests SHALL continue through the existing review flow

Pending review requests submitted before disabling or removal SHALL be kept; they are not automatically approved or withdrawn by the disabling or removal. Existing reviewers continue under existing review, security and state rules; the restricted owner can no longer change or withdraw the request. This rule does not authorize skipping scanning or other independent governance conditions, and a valid decision by an asynchronous reviewer SHALL NOT be mistaken for a new request from the restricted owner.

#### Scenario: Review after the original owner is removed
- **WHEN** the original owner is removed but had previously submitted a Skill or avatar review request
- **THEN** the request does not disappear or get approved automatically because of the removal, and existing authorized reviewers can still handle it through the existing flow
- **AND** the original owner cannot continue to edit or withdraw the request

### Requirement: REQ-OWN-06 Existing authorization of administrators and other namespaces SHALL stay unchanged

> **Superseded in part:** "no Maintainer or ownership transfer" is replaced by `skill-ownership-model` and `skill-handover`. Existing admin rights are otherwise unchanged.

This release SHALL NOT add or tighten existing governance and review permissions of namespace or platform administrators, and SHALL NOT add a membership override switch, Maintainer or ownership transfer. A user who separately holds valid platform administrator authorization continues through the existing administrator path; an ordinary owner cannot bypass membership restrictions by ownership alone. Removal from one TEAM namespace SHALL NOT remove the user's normal permissions or public read access in other namespaces; GLOBAL and immutable membership rules stay as they are.

#### Scenario: Existing administrator governance
- **WHEN** an administrator with existing valid permissions performs governance or review
- **THEN** it is handled under existing permissions and review rules, and is not blocked by the read-only restriction on ordinary owners

#### Scenario: User is still in another namespace
- **WHEN** a user is removed from namespace A but is still a normal member and Skill owner in namespace B
- **THEN** the read-only boundary of namespace A does not affect maintaining their Skills in namespace B

### Requirement: REQ-OWN-07 Management pages SHALL clearly show the read-only state

> **Superseded:** the read-only message is replaced by REQ-DEP-06.

Management entry points such as My Skills and Skill details SHALL clearly tell the current owner "You are no longer in this namespace and can only view and download", keep the view and download entry points, and hide or disable related write actions based on server-side permissions. Stale pages or caches SHALL NOT become a basis for bypassing server-side checks. Pages SHALL NOT add self-service joining, handover or administrator-on-behalf promises, and SHALL NOT present documentation discussion records as product features.

#### Scenario: A removed user reopens My Skills
- **WHEN** the removed current owner opens their Skill management page
- **THEN** they can find and read their Skills, see the read-only reason, and have no usable maintenance entry points

#### Scenario: Membership is removed after the page is opened
- **WHEN** the page still shows old permissions but the server has completed the member removal
- **THEN** subsequent write requests are denied, and the page updates permissions and messages without falsely reporting success
