# Visconde

A local app that uses a coding agent, on the user's own subscription, to interpret a repository and present it as a navigable map of behaviors, relations and code.

## Analysis

**Analysis**:
Investigation of the repository done by the agent at the user's request. The first analysis produces the overview; later ones deep-dive into or revalidate regions.
_Avoid_: Scan, indexing

**Overview**:
Result of the first analysis. Presents the project's main responsibilities, entry points and relations, with code references and with the uninvestigated regions identified.
_Avoid_: Summary, full analysis

**Deep dive**:
Analysis of a block already on the map, explicitly requested by the user, that adds technical detail while keeping the link to the origin block. It is recursive: a block in a deep dive can be deep-dived into as well, down to the code.
_Avoid_: Drill-down, automatic expansion

**Uninvestigated region**:
Block representing a part of the repository that the map knows exists but that the agent has not read enough to describe. It is a state of the block, not a separate element: when the agent investigates the region, the block keeps its identity, stops being uninvestigated and may gain blocks inside it.
_Avoid_: Gap, unknown part

**Challenge**:
User text attached to a block or relation, pointing out an interpretation they consider wrong. The agent checks the code and revises the map.
_Avoid_: Manual correction, feedback

## Map

**Map**:
Representation of the repository produced by the agent and stored by the app. It holds blocks, relations and code references, seen through different views.
_Avoid_: Diagram, graph, chart

**View**:
A way of looking at the repository at one level of detail. Each view lives in its own map documents, linked by cross-references.
_Avoid_: Second map, tab

**Behavioral view**:
View in which blocks are steps of the system's behavior, such as "validate order" or "reserve stock". It is the entry view.
_Avoid_: Business view, semantic view

**Technical view**:
View in which blocks are code elements, such as functions, modules, calls and state. It appears in deep-dive documents, linked to the block that originated it.
_Avoid_: Code view, detailed view

**Behavioral document**:
The map's single document holding the behavioral view of the whole repository.
_Avoid_: Main map, overview

**Deep-dive document**:
Document with the technical view of a single block, created when the user asks for a deep dive into that block. The origin block may be in the behavioral document or in another deep-dive document.
_Avoid_: Technical document, submap

**Block**:
Unit of the map representing a behavior or a code element. The same block can appear in more than one document.
_Avoid_: Node, card, box

**Leaf block**:
Block the agent marked as having nothing more to deep-dive into. Deep-diving into it opens the code reader.
_Avoid_: Final block, atomic block

**Relation**:
Directed link between two blocks with a declared meaning.
_Avoid_: Edge, connection, link

**Code reference**:
Pointer to the code that supports a block or relation. It is the evidence the user checks in the code reader.
_Avoid_: File link, citation

**Anchor**:
Identification of a piece of code by the symbol it defines, not by its position in the file, so it survives edits that leave that symbol unchanged.
_Avoid_: Line number, position

## Snapshot

**Snapshot**:
Persisted state of the map, tied to the analyzed version of the code.
_Avoid_: Cache, history

**Stale snapshot**:
Snapshot whose analyzed code changed after the analysis. It stays visible, with the affected regions marked, until the user asks for revalidation.
_Avoid_: Invalid snapshot

**Incomplete snapshot**:
Snapshot whose analysis stopped before the end, through cancellation or failure. It can be resumed.
_Avoid_: Partial snapshot

**Revalidation**:
Analysis that starts from the differences between the analyzed and the current version and extends to the regions that depend on them.
_Avoid_: Full reanalysis, refresh

## Modes

**Explore mode**:
Using the app to understand a repository without asking for changes.
_Avoid_: Read mode, view mode

**Edit mode**:
Using the app to ask the agent for changes and follow their impact on the map.
_Avoid_: Write mode

**Change request**:
User instruction, attached to selected blocks or relations, for the agent to change the code.
_Avoid_: Prompt, task

**Impact**:
Consequence of a change on the rest of the repository. Classified as changed, potentially affected or checked (investigated and unaffected).
_Avoid_: Side effect, blast radius
