/**
 * API Type Definitions
 * Type definitions for API requests and responses
 */

// Module types
export interface Module {
  code: string;
  name: string;
  description?: string;
  sort_order: number;
  icon?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ModuleCreate {
  code: string;
  name: string;
  description?: string;
  sort_order?: number;
  icon?: string;
  is_active?: boolean;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  sort_order?: number;
  icon?: string;
  is_active?: boolean;
}

// BusinessUnit types
export interface BusinessUnit {
  code: string;
  name: string;
  description?: string;
  type: string;
  parent: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface BusinessUnitCreate {
  code: string;
  name: string;
  description?: string;
  type: string;
  parent: string;
  is_active?: boolean;
}

export interface BusinessUnitUpdate {
  name?: string;
  description?: string;
  type?: string;
  parent?: string;
  is_active?: boolean;
}

// List types
export interface List {
  id?: number;
  module: string;
  code: string;
  name: string;
  type: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ListCreate {
  module: string;
  code: string;
  name: string;
  type: string;
  description?: string;
  is_active?: boolean;
}

export interface ListUpdate {
  name?: string;
  type?: string;
  description?: string;
  is_active?: boolean;
}

// ListItem types
export interface ListItem  {
  list: string;
  lang: string;
  value: string;
  label: string;
  sort_order: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ListItemCreate {
  list: string;
  lang: string;
  value: string;
  label: string;
  sort_order: number;
  is_active?: boolean;
}

export interface ListItemUpdate {
  label?: string;
  sort_order?: number;
  is_active?: boolean;
}

/** One value of a list with its label per language (`/admin/list_items?list=CODE`). */
export interface ListValueEntry {
  value: string;
  sort_order: number;
  labels: Record<string, string>;
}

export interface ListValueMatrix {
  list: string;
  list_name: string;
  languages: string[];
  values: ListValueEntry[];
}

// Profile types
export interface Profile {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ProfileCreate {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

export interface ProfileUpdate {
  name?: string;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

// User types
export interface UserRead {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  profile: string;
  unit: string;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
  last_login_at?: string;
}

export interface User {
  id?: number;
  username: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  profile: string;
  unit: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  last_login_at?: string;
}

export interface UserCreate {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  profile: string;
  unit: string;
  is_active?: boolean;
}

export interface UserUpdate {
  username?: string;
  email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  profile?: string;
  unit?: string;
  is_active?: boolean;
}

// Authentication types
export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: UserRead;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

export interface ChangePasswordResponse {
  message: string;
}

// Option types
export interface Option {
  module: string;
  code: string;
  name: string;
  path?: string;
  type: string;
  sort_order: number;
  description?: string;
  icon?: string;
  is_active: boolean;
}

export interface OptionCreate {
  module: string;
  code: string;
  name: string;
  path?: string;
  type: string;
  sort_order?: number;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

export interface OptionUpdate {
  name?: string;
  path?: string;
  type?: string;
  sort_order?: number;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

/** One module of the option catalog (`GET /api/options/catalog`). */
export interface OptionCatalogOption {
  code: string;
  name: string;
  description?: string | null;
  path?: string | null;
  icon?: string | null;
  type: string;
  sort_order: number;
}

export interface OptionCatalogModule {
  code: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  sort_order: number;
  options: OptionCatalogOption[];
}

// Project types
export interface Project {
  code: string;
  name: string;
  description?: string;
  team?: string;
  repo_url?: string;
  status: string;
  start_date?: string;
  end_date?: string;
  detail?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ProjectCreate {
  code: string;
  name: string;
  description?: string;
  team?: string;
  repo_url?: string;
  status: string;
  start_date?: string;
  end_date?: string;
  detail?: string;
  is_active?: boolean;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  team?: string;
  repo_url?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  detail?: string;
  is_active?: boolean;
}

// Privilege types
export interface Privilege {
  role: string;
  module: string;
  option: string;
  can_edit?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PrivilegeCreate {
  role: string;
  module: string;
  option: string;
  can_edit?: boolean;
  is_active?: boolean;
}

export interface PrivilegeUpdate {
  can_edit?: boolean;
  is_active?: boolean;
}

// Privilege matrix: one profile over the whole active option catalog.
export interface PrivilegeMatrixOption {
  code: string;
  name: string;
  description?: string | null;
  path?: string | null;
  type?: string | null;
  granted: boolean;
  can_edit: boolean;
}

export interface PrivilegeMatrixModule {
  code: string;
  name: string;
  icon?: string | null;
  options: PrivilegeMatrixOption[];
}

export interface PrivilegeMatrix {
  profile: string;
  profile_name: string;
  modules: PrivilegeMatrixModule[];
}

/** One granted option in a matrix save; the request carries the FULL set. */
export interface PrivilegeMatrixEntry {
  module: string;
  option: string;
  can_edit: boolean;
}

// Category types
export interface Category {
  code: string;
  name: string;
  description?: string;
  parent?: string;
  icon?: string;
  option?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryCreate {
  code: string;
  name: string;
  description?: string;
  parent?: string;
  icon?: string;
  option?: string;
  is_active?: boolean;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  parent?: string;
  icon?: string;
  option?: string;
  is_active?: boolean;
}

// Feature types
export interface Feature {
  code: string;
  name: string;
  description?: string;
  type: string;
  list?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface FeatureCreate {
  code: string;
  name: string;
  description?: string;
  type: string;
  list?: string;
  is_active?: boolean;
}

export interface FeatureUpdate {
  name?: string;
  description?: string;
  type?: string;
  list?: string;
  is_active?: boolean;
}

// Specification types
export interface Specification {
  category: string;
  feature: string;
  default_value?: string | null;
  required?: boolean;
  copyable?: boolean;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// Specification matrix (`/taxo/specifications?category=CODE`): one category
// over the whole active feature catalog.
export interface SpecificationMatrixFeature {
  code: string;
  name: string;
  description?: string | null;
  type?: string | null;
  list?: string | null;
  specified: boolean;
  default_value?: string | null;
  required: boolean;
  copyable: boolean;
  sort_order: number;
}

export interface SpecificationMatrix {
  category: string;
  category_name: string;
  features: SpecificationMatrixFeature[];
}

export interface SpecificationMatrixEntry {
  feature: string;
  default_value: string | null;
  required: boolean;
  copyable: boolean;
  sort_order: number;
}

export interface SpecificationCreate {
  category: string;
  feature: string;
  default_value?: string | null;
  required?: boolean;
  copyable?: boolean;
  sort_order?: number;
  is_active?: boolean;
}

export interface SpecificationUpdate {
  default_value?: string | null;
  required?: boolean;
  copyable?: boolean;
  sort_order?: number;
  is_active?: boolean;
}

// Generic API Error
export interface ApiError {
  detail: string;
}

// Standardized API envelope (see api/app/internal/responses.py). Every data
// endpoint under /api/ (except /api/auth/*) returns this shape; `lib/api.ts`
// unwraps `.data` centrally so callers keep receiving the bare payload.
export interface ResponseMeta {
  skip?: number;
  limit?: number;
  count?: number;
}

export interface ErrorBody {
  code: number;
  message: string;
  details?: unknown;
}

export interface Envelope<T> {
  data: T | null;
  error: ErrorBody | null;
  meta: ResponseMeta;
}

// Dimension types
export interface Dimension {
  code: string;
  name: string;
  description?: string;
  scale?: string;
  unit?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface DimensionCreate {
  code: string;
  name: string;
  description?: string;
  scale?: string;
  unit?: string;
  is_active?: boolean;
}

export interface DimensionUpdate {
  name?: string;
  description?: string;
  scale?: string;
  unit?: string;
  is_active?: boolean;
}

// Metric types
export interface Metric {
  id: number;
  dimension: string;
  assignment: number;
  value: string;
  observation?: string;
  measured_at: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface MetricCreate {
  dimension: string;
  assignment: number;
  value: string;
  observation?: string;
  measured_at?: string;
  is_active?: boolean;
}

export interface MetricUpdate {
  value?: string;
  observation?: string;
  measured_at?: string;
  is_active?: boolean;
}

// Latest metric value per assignment for a dimension, as of a date.
// Read-only projection returned by GET /api/metrics/dimension/{code}.
export interface MetricByDimension {
  id: number;
  name: string;
  email: string;
  role: string;
  team: string;
  metric: string;
  date: string;
  measured_at: string;
  observation: string;
}


// Team types
export interface Team {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  lead?: number;
  chat_channel_url?: string;
  kanban_board_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TeamCreate {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  lead?: number;
  chat_channel_url?: string;
  kanban_board_url?: string;
  is_active?: boolean;
}

export interface TeamUpdate {
  name?: string;
  description?: string;
  icon?: string;
  lead?: number;
  chat_channel_url?: string;
  kanban_board_url?: string;
  is_active?: boolean;
}

// Role types
export interface Role {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface RoleCreate {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

export interface RoleUpdate {
  name?: string;
  description?: string;
  icon?: string;
  is_active?: boolean;
}

// Assignment types
export interface Assignment {
  id?: number;
  team: string;
  user_id: number;
  role: string;
  observation?: string;
  valid_from?: string;
  valid_to?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AssignmentCreate {
  id?: number;
  team: string;
  user_id: number;
  role: string;
  observation?: string;
  valid_from?: string;
  valid_to?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AssignmentUpdate {
  team: string;
  user_id: number;
  role: string;
  observation?: string;
  valid_from?: string;
  valid_to?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}


// Asset types
export interface Asset {
  id?: number;
  name: string;
  description?: string;
  category?: string;
  reference?: string;
  status: string;
  tags?: string[];
  detail?: string;
  // Semver label of the asset's current version (HU-LI09); bumped only via
  // POST /api/assets/{id}/versions, never through AssetCreate/AssetUpdate.
  current_version?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// Response of POST /api/assets/propose: the created asset plus who it was sent
// to for review (chosen or auto-assigned server-side).
export interface ProposedAsset extends Asset {
  reviewer_id?: number;
  reviewer_name?: string;
}

// Propose (HU-Propose): request body for proposing an asset for review.
// `reviewer_id` optional (auto-assigned when omitted); `values` optionally
// overrides the category specs' default characterization values (feature→value).
export interface ProposeRequest {
  name: string;
  description?: string;
  category: string;
  reference?: string;
  tags?: string[];
  detail?: string;
  reviewer_id?: number;
  values?: Record<string, string>;
  // Optional per-feature characterization `detail`, additional to `values`
  // (feature → detail); a feature with no entry gets no detail.
  details?: Record<string, string>;
}

// Reviewer decision on a PROPOSED asset (HU-Review): approve → PUBLISHED,
// reject → REJECTED, changes → FEEDBACK (each notifies the proposer).
export type ReviewDecision = "approve" | "reject" | "changes";
export interface ReviewRequest {
  decision: ReviewDecision;
  feedback?: string;
}

// Proposer resubmitting an asset after "request changes" (HU-Modify): edits the
// asset + characterizations and sends it back to the original reviewer. Category
// is fixed; `values` overrides characterization values (feature→value).
export interface ModifyRequest {
  name?: string;
  description?: string;
  reference?: string;
  tags?: string[];
  detail?: string;
  values?: Record<string, string>;
}

// Saving edits to an existing asset as a NEW VERSION (HU-LI09): the user picks
// the change type and the matching digit of the semver label bumps
// (major → X+1.0.0, minor → X.Y+1.0, patch → X.Y.Z+1). `values` is the FULL
// desired characterization set (feature→value; blanks/omissions drop the
// feature); leave it undefined for a core-only save (server copies the current
// characterizations forward unchanged).
export type ChangeType = "major" | "minor" | "patch";
export interface AssetVersionRequest {
  change_type: ChangeType;
  name?: string;
  description?: string;
  category?: string;
  reference?: string;
  status?: string;
  tags?: string[];
  detail?: string;
  values?: Record<string, string>;
  // Optional per-feature `detail` companion to `values` (feature→detail);
  // a FULL desired detail set mirroring `values` — an omitted/blank entry
  // means "no detail" for that feature. Undefined preserves the previous
  // version's details unchanged (matches `values: undefined`'s copy-forward
  // behavior for a core-only save).
  details?: Record<string, string>;
}

// One entry in an asset's version history (read side; GET /api/assets/{id}/versions).
// Derived from the characterizations' created_at grouped by version_label,
// enriched from the VERSIONING action for `change_type`/`actor` (null for the
// initial 1.0.0). Newest-first by `created_at`.
export interface AssetVersion {
  version_label: string;
  created_at: string;
  is_current: boolean;
  change_type?: ChangeType | null;
  actor?: string | null;
}

// A selectable reviewer for the propose form ({value: id, label: name}).
export interface ReviewerOption {
  value: number;
  label: string;
  profile: string;
  is_superuser: boolean;
}

export interface AssetCreate {
  name: string;
  description?: string;
  category?: string;
  reference?: string;
  status: string;
  tags?: string[];
  detail?: string;
  is_active?: boolean;
}

export interface AssetUpdate {
  name?: string;
  description?: string;
  category?: string;
  reference?: string;
  status?: string;
  tags?: string[];
  detail?: string;
  is_active?: boolean;
}

// Read projection from GET /api/assets/with-access: Asset + aggregated access summary.
// The listing itself is caller-scoped (HU-LI08): only assets with a grant reaching the
// current user are returned (superusers see everything).
export interface AssetWithAccessLevels extends Asset {
  access_levels: string[]; // distinct active access levels, e.g. ["VIEW","MANAGE"]
  is_public: boolean;       // true if any active permission targets PUBLIC
  // Scope-types granting the CURRENT user access (USER/ROLE/TEAM/UNIT/PROJECT/PUBLIC).
  permission_scopes: string[];
  // The CURRENT user's effective access level (MANAGE beats VIEW; superusers
  // always MANAGE). Drives the repo's per-row edit/delete gating.
  my_access?: "VIEW" | "MANAGE" | null;
}

// ============================================================================
// Characterizations — composite-key (asset, feature) rows that hold the
// per-feature value for an asset (e.g. asset #3 + feature MODE → "Remote").
// ============================================================================

export interface Characterization {
  asset: number;
  feature: string;
  // Version generation this row belongs to (part of the DB PK); list
  // endpoints only return the asset's current version's rows.
  version_label?: string;
  value?: string;
  detail?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CharacterizationCreate {
  asset: number;
  feature: string;
  value?: string;
  detail?: string;
  is_active?: boolean;
}

export interface CharacterizationUpdate {
  value?: string;
  detail?: string;
  is_active?: boolean;
}

// ============================================================================
// Asset relations — composite-key (source, target) rows linking two assets
// with a typed relationship (RELATION_TYPE list) + optional rationale.
// Both source and target are asset ids (assets.id).
// ============================================================================

export interface AssetRelation {
  source: number;
  target: number;
  type: string;
  rationale?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AssetRelationCreate {
  source: number;
  target: number;
  type: string;
  rationale?: string;
  is_active?: boolean;
}

export interface AssetRelationUpdate {
  type?: string;
  rationale?: string | null;
  is_active?: boolean;
}

// Read projection (HU-LI07) for the gallery "Related" section: a related asset
// resolved from `related_assets` in either direction, carrying the relation
// metadata. `direction` is "outgoing" when the viewed asset is the relation's
// source (it references this one) and "incoming" when it is the target.
export interface RelatedAsset {
  id: number;
  name: string;
  description?: string | null;
  category?: string | null;
  status: string;
  tags?: unknown;
  relation_type: string;
  direction: "outgoing" | "incoming";
  rationale?: string | null;
}

// ============================================================================
// Asset Inits — an asset's related initiatives (asset_inits table). Same
// shape as Asset Relations, but `init` points at initiatives.id instead of
// another asset. No read-projection like RelatedAsset — only the editable
// "Related Inits" tab on Asset Management reads/writes this today.
// ============================================================================

export interface AssetInit {
  asset: number;
  init: number;
  type: string;
  rationale?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AssetInitCreate {
  asset: number;
  init: number;
  type: string;
  rationale?: string;
  is_active?: boolean;
}

export interface AssetInitUpdate {
  type?: string;
  rationale?: string | null;
  is_active?: boolean;
}

// ============================================================================
// Asset permissions — surrogate-id rows granting a target (USER/ROLE/TEAM/
// UNIT/PROJECT/PUBLIC × access level) access to an asset. `asset` is the
// asset id; `target_code` is the target entity's id/code ("PUBLIC" for PUBLIC).
// ============================================================================

// A grant has no `is_active` flag: it is never logically deleted, only revoked,
// and `valid_to` expresses that (revoking sets it to now). DELETE closes the
// window server-side; setting `valid_to` on an update schedules the expiry.
export interface AssetPermission {
  id: number;
  asset: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_from?: string;
  valid_to?: string | null;
}

export interface AssetPermissionCreate {
  asset: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_to?: string | null;
}

export interface AssetPermissionUpdate {
  target_type?: string;
  target_code?: string;
  access_level?: string;
  valid_to?: string | null;
}

// ============================================================================
// Favorites — composite-key (user_id, asset) bookmark rows. `asset` is the
// asset id (assets.id).
// ============================================================================

export interface Favorite {
  user_id: number;
  asset: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FavoriteCreate {
  user_id: number;
  asset: number;
  is_active?: boolean;
}

export interface FavoriteUpdate {
  is_active?: boolean;
}

// ============================================================================
// Actions — the generic `actions` event log. Every asset interaction (votes,
// comments, questions, answers) and review-workflow step is a row here; the
// `type` field discriminates. No per-feature table.
// ============================================================================

export interface Action {
  id?: number;
  asset: number;
  user_id: number;
  type: string;
  workflow_status?: string;
  content?: string;
  reference?: string;
  parent?: number;
  detail?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ActionCreate {
  asset: number;
  user_id: number;
  type: string;
  workflow_status?: string;
  content?: string;
  reference?: string;
  parent?: number;
  detail?: string;
  is_active?: boolean;
}

export interface ActionUpdate {
  workflow_status?: string;
  content?: string;
  reference?: string;
  parent?: number;
  detail?: string;
  is_active?: boolean;
}

// Aggregated vote summary for an asset (HU-LI05). Votes are `actions` of type
// VOTE with content POSITIVE/NEGATIVE; `my_vote` is the requester's own vote.
export interface VoteTally {
  asset: number;
  positive: number;
  negative: number;
  score: number;
  my_vote?: string | null;
}

// Usage tracking (HU-LI07) — how many times an asset has been used. Each use
// is an `actions` row of type USAGE; they are counted here and deliberately
// excluded from the History timeline.
export interface UsageTally {
  asset: number;
  count: number;
}

// Foro (HU-LI06) — comments/questions/answers are `actions` of type
// COMMENT/QUESTION/ANSWER; an answer threads to its question via `parent`.
// `DiscussionItem` is the read shape (author username resolved server-side).
export interface DiscussionItem {
  id: number;
  asset: number;
  user_id: number;
  author?: string | null;
  type: "COMMENT" | "QUESTION" | "ANSWER";
  content?: string | null;
  parent?: number | null;
  created_at: string;
}

export interface ParticipationCreate {
  user_id: number;
  asset: number;
  content: string;
}

export interface AnswerCreate extends ParticipationCreate {
  parent: number;
}

// History timeline entry (HU-LI10): one event in an asset's activity log —
// an `actions` row (vote/comment/question/answer/workflow) or the synthetic
// CREATED marker (`id` null). `summary` is the server fallback label; the UI
// localizes by `type`. `content` is present only for COMMENT/QUESTION/ANSWER.
export interface HistoryEntry {
  id: number | null;
  type: string;
  actor?: string | null;
  summary: string;
  content?: string | null;
  workflow_status?: string | null;
  created_at: string;
}

// The asset's current review stage (HU review workflow): the latest
// PROPOSAL/REVIEW/PUBLICATION/… action + its workflow_status. Distinct from
// `asset.status`; surfaced as a badge so the review step is visible. `null` when
// the asset has no workflow actions.
export interface WorkflowStage {
  type: string;
  workflow_status?: string | null;
  actor?: string | null;
  created_at: string;
}

/**
 * One entry in the header attention feed — a request still awaiting the caller.
 * There is no `unread` flag: every entry here is by definition pending on you,
 * so a second read/unread axis would be meaningless. Whether something looks
 * "new" is a per-device presentation concern, never recorded server-side.
 */
export interface NotificationItem {
  id: number;
  asset: number;
  asset_name?: string | null;
  type: string;
  created_at: string;
}

/** The feed plus how many requests are outstanding in total, so the panel can
 *  cap what it renders and still say how many more there are. */
export interface NotificationFeed {
  items: NotificationItem[];
  total: number;
}

/** Whose action a still-in-motion request is waiting on. */
export type AwaitedParty = "SELF" | "OTHER";

/**
 * The caller's involvement with ONE asset — the unit the "My Asset Requests"
 * page lists. Every request and proposal the caller has on an asset collapses
 * into a single entry, so an asset they proposed and whose outcome they later
 * acknowledged appears once rather than twice.
 *
 * `pending_action_id`/`_type` are set only when `awaited_party` is `"SELF"` —
 * they are what the client opens the action screen with.
 */
export interface AssetRequest {
  asset: number;
  asset_name?: string | null;
  asset_status?: string | null;
  category?: string | null;
  roles: string[];
  state: "PENDING" | "HANDLED";
  awaited_party?: AwaitedParty | null;
  pending_action_id?: number | null;
  pending_action_type?: string | null;
  last_change_at: string;
}

// Initiative type — read-only for now (no Create/Update: the API only
// exposes GET routes today; see api/app/inits/internal/models.py).
export interface Initiative {
  id: number;
  name: string;
  description?: string;
  expected_impact: string;
  priority_level: string;
  reference?: string;
  status: string;
  type?: string;
  tags?: unknown;
  detail?: string;
  score?: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

// Initiative Management (specs/004). There is deliberately no
// InitiativeCreate — initiatives are only ever proposed, never created by hand.
export interface InitiativeWithAccess extends Initiative {
  my_access: "MANAGE" | "VIEW";
  is_favorite: boolean;
  /** Current status plus the owner moves available from it. */
  allowed_statuses: string[];
  /** Scope types through which a live grant reaches the user (privileges filter). */
  permission_scopes: string[];
}

export interface InitiativeUpdate {
  name?: string;
  description?: string | null;
  type?: string | null;
  expected_impact?: string;
  priority_level?: string;
  reference?: string | null;
  tags?: string[] | null;
  detail?: string | null;
  status?: string;
}

export interface DiagnosticRow {
  criteria: string;
  name: string;
  description?: string | null;
  list?: string | null;
  is_active_criteria: boolean;
  creator_score?: number | null;
  creator_label?: string | null;
  reviewer_score?: number | null;
  reviewer_label?: string | null;
  /** Every language's label of each answer (lang → label), for the language switcher. */
  creator_labels?: Record<string, string> | null;
  reviewer_labels?: Record<string, string> | null;
  rationale?: string | null;
  /** The criterion's name and description in every language (default included), specs/011. */
  names?: Record<string, string> | null;
  descriptions?: Record<string, string> | null;
}

export interface DiagnosticsResponse {
  init: number;
  score?: number | null;
  /** Overall score per party: sum of that party's answers + how many it answered. */
  creator_total?: number | null;
  creator_answered: number;
  reviewer_total?: number | null;
  reviewer_answered: number;
  items: DiagnosticRow[];
}

export interface InitiativeAsset {
  asset: number;
  asset_name?: string | null;
  category?: string | null;
  asset_status?: string | null;
  type: string;
  rationale?: string | null;
  created_at: string;
}

export interface InitiativeAssetCreate {
  asset: number;
  type: string;
  rationale?: string | null;
}

export interface InitPermission {
  id: number;
  init: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_from?: string;
  valid_to?: string | null;
}

export interface InitPermissionCreate {
  init: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface InitPermissionUpdate {
  access_level?: string;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface InitDiscussionItem {
  id: number;
  init: number;
  user_id: number;
  author?: string | null;
  type: "COMMENT" | "QUESTION" | "ANSWER";
  content?: string | null;
  parent?: number | null;
  created_at: string;
}

// ── Initiative contribution workflow (specs/005-explore-initiatives) ─────────
// Propose → Diagnose → Modify → Acknowledge over `collaborations`, plus the
// Explore gallery. No body carries a user id: the API takes it from the session.

export interface DiagnosisAnswer {
  score: number;
  rationale?: string | null;
}

export interface ProposeAssetLink {
  asset: number;
  type: string;
  rationale?: string | null;
}

// Response of POST /api/initiatives/propose: the initiative plus its reviewer.
export interface ProposedInitiative extends Initiative {
  reviewer_id?: number;
  reviewer_name?: string;
}

export interface InitiativeProposeRequest {
  name: string;
  description?: string | null;
  type?: string | null;
  expected_impact: string;
  priority_level: string;
  reference?: string | null;
  tags?: string[] | null;
  detail?: string | null;
  /** Omitted → auto-assigned by the server. */
  reviewer_id?: number;
  answers: Record<string, DiagnosisAnswer>;
  assets: ProposeAssetLink[];
}

export type DiagnosisDecision = "accept" | "reject" | "changes";

export interface InitiativeDiagnoseRequest {
  decision: DiagnosisDecision;
  feedback?: string | null;
  answers: Record<string, number>;
}

export interface InitiativeResubmitRequest {
  name?: string;
  description?: string | null;
  type?: string | null;
  expected_impact?: string;
  priority_level?: string;
  reference?: string | null;
  tags?: string[] | null;
  detail?: string | null;
  answers?: Record<string, DiagnosisAnswer>;
}

export interface ScaleOption {
  value: number;
  label: string;
  /** Every language's label (lang → label). */
  labels?: Record<string, string>;
}

/** Active criteria (unanswered) + each scale's options, keyed by list code. */
export interface DiagnosisForm {
  items: DiagnosticRow[];
  scales: Record<string, ScaleOption[]>;
}

export interface LinkableAsset {
  value: number;
  label: string;
  category?: string | null;
}

export interface InitVoteTally {
  init: number;
  positive: number;
  negative: number;
  score: number;
  my_vote: "POSITIVE" | "NEGATIVE" | null;
}

export interface InitiativeExploreItem extends Initiative {
  my_access: "MANAGE" | "VIEW";
  is_favorite: boolean;
  permission_scopes: string[];
  votes: InitVoteTally;
  discussion_count: number;
  related_assets_count: number;
}

/** One row of My Initiative Requests — one per initiative. */
export interface InitiativeRequest {
  init: number;
  init_name?: string | null;
  init_status?: string | null;
  roles: ("PROPOSER" | "REVIEWER")[];
  state: "PENDING" | "HANDLED";
  awaited_party?: "SELF" | "OTHER" | null;
  pending_collab_id?: number | null;
  pending_collab_type?: string | null;
  last_change_at: string;
}

export interface InitNotificationItem {
  id: number;
  init: number;
  init_name?: string | null;
  type: string;
  created_at: string;
}

export interface InitNotificationFeed {
  items: InitNotificationItem[];
  total: number;
}

export interface Collaboration {
  id: number;
  init: number;
  user_id: number;
  type: string;
  workflow_status?: string | null;
  content?: string | null;
  reference?: string | null;
  parent?: number | null;
  detail?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface CollaborationDetail extends Collaboration {
  actor_name?: string | null;
  /** Display name of the initiative's proposer. */
  proposer_name?: string | null;
  initiative?: Initiative | null;
  /** The thread's CURRENT status (its newest row) — the row itself never
   *  changes, so pages check this to know whether the request is still open. */
  current_status?: string | null;
}

// Criteria types
export interface Criteria {
  code: string;
  name: string;
  description?: string;
  list?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  /** Name and description in every language (default `en` included), specs/011. */
  names?: Record<string, string>;
  descriptions?: Record<string, string>;
}

export interface CriteriaCreate {
  code: string;
  name: string;
  description?: string;
  list?: string;
  is_active?: boolean;
  /** Non-default languages only (lang → text); blank removes. */
  names?: Record<string, string>;
  descriptions?: Record<string, string>;
}

export interface CriteriaUpdate {
  name?: string;
  description?: string;
  list?: string;
  is_active?: boolean;
  /** Non-default languages only (lang → text); blank removes, omitted = unchanged. */
  names?: Record<string, string>;
  descriptions?: Record<string, string>;
}

/** One criterion of the administration matrix (specs/011). `en` is the default language. */
export interface CriteriaMatrixEntry {
  code: string;
  list?: string | null;
  names: Record<string, string>;
  descriptions: Record<string, string>;
}

export interface CriteriaMatrix {
  default_lang: string;
  languages: string[];
  lists: { value: string; label: string }[];
  criteria: CriteriaMatrixEntry[];
}

// Bug report (Support module): user-submitted report with an optional
// (annotated) screenshot + extra attachments, all as base64 data-URLs.
export interface BugReport {
  id: number;
  user_id: number;
  description: string;
  page_url?: string | null;
  user_agent?: string | null;
  screenshot?: string | null;
  attachments?: string[] | null;
  status: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface BugReportCreate {
  description: string;
  page_url?: string;
  user_agent?: string;
  screenshot?: string;
  attachments?: string[];
}

// ── Dashboard Management (specs/006-dashboard-management) ───────────────────

export interface Dashboard {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  sources_types: string;
  source_url?: string | null;
  status: string;
  tags?: string[] | null;
  detail?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string | null;
}

export interface DashboardCreate {
  name: string;
  description?: string | null;
  type: string;
  sources_types: string;
  source_url: string;
  tags?: string[] | null;
  detail?: string | null;
}

export interface DashboardUpdate {
  name?: string;
  description?: string | null;
  type?: string;
  sources_types?: string;
  source_url?: string;
  status?: string;
  tags?: string[] | null;
  detail?: string | null;
}

export interface DashboardWithAccess extends Dashboard {
  my_access: "MANAGE" | "VIEW";
  /** Whether the caller marked it as a favorite. */
  is_favorite: boolean;
  /** The current status first, then the moves allowed from it (1 entry = locked). */
  allowed_statuses: string[];
  /** Scope types through which a live grant reaches the caller. */
  permission_scopes: string[];
}

/** How a parameter's value is obtained at run time (derived server-side). */
export type ParameterValueSource = "GRANT" | "LIST" | "INPUT";

export interface DashboardParameter {
  dashboard: number;
  name: string;
  label: string;
  data_type: string;
  default_value?: string | null;
  is_required: boolean;
  list?: string | null;
  context_binding?: number | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string | null;
  value_source: ParameterValueSource;
  binding_label?: string | null;
}

export interface DashboardParameterCreate {
  name: string;
  label: string;
  data_type: string;
  default_value?: string | null;
  is_required?: boolean;
  list?: string | null;
  context_binding?: number | null;
}

export interface DashboardParameterUpdate {
  label?: string;
  data_type?: string;
  default_value?: string | null;
  is_required?: boolean;
  list?: string | null;
  context_binding?: number | null;
}

export interface DashboardPermission {
  id: number;
  dashboard: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_from?: string;
  valid_to?: string | null;
}

export interface DashboardPermissionCreate {
  dashboard: number;
  target_type: string;
  target_code: string;
  access_level: string;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface DashboardPermissionUpdate {
  access_level?: string;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface RevokedDashboardPermission extends DashboardPermission {
  /** Active parameters still bound to the revoked grant (their binding stops applying). */
  bound_parameters: string[];
}

export interface ListOption {
  value: string;
  label: string;
}

// ── Dashboard Catalog & executions (specs/007-dashboard-catalog) ─────────────

export type EffectiveSource = ParameterValueSource;
export type ExecutionStatus = "SUCCESS" | "FAILED" | "CANCELLED" | "TIMEOUT" | "UNAUTHORIZED";
export type LaunchMode = "VIEWER" | "TAB";

export interface CatalogDashboard {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  sources_types: string;
  tags?: string[] | null;
  detail?: string | null;
  created_at?: string | null;
  is_favorite: boolean;
  permission_scopes: string[];
  parameter_count: number;
}

export interface RunFormOption {
  value: string;
  lang: string;
  label: string;
  sort_order: number;
}

export interface RunFormParameter {
  name: string;
  label: string;
  data_type: string;
  is_required: boolean;
  default_value?: string | null;
  effective_source: EffectiveSource;
  bound_value?: string | null;
  bound_label?: string | null;
  list?: string | null;
  options?: RunFormOption[] | null;
  list_unavailable: boolean;
}

export interface RunForm {
  dashboard: number;
  name: string;
  mode: LaunchMode;
  has_last_values: boolean;
  parameters: RunFormParameter[];
}

export interface ExecutionStarted {
  execution_id: number;
  launch_url: string;
  mode: LaunchMode;
}

export interface ExecutionRead {
  id: number;
  dashboard: number;
  user_id: number;
  executed_at: string;
  payload?: unknown;
  status?: ExecutionStatus | null;
  error_message?: string | null;
  duration_ms?: number | null;
}

export interface LastValues {
  values: Record<string, string>;
  executed_at?: string | null;
}

// ── Usage Metrics (specs/008-usage-metrics, HU-AN07) ─────────────────────────
// Aggregates only: no user id, payload or individual execution.

export type UsageBucketKind = "day" | "week" | "month";
export type UsageOutcome =
  | "SUCCESS" | "FAILED" | "TIMEOUT" | "INCOMPLETE" | "CANCELLED" | "UNAUTHORIZED";

export interface UsagePeriod {
  date_from: string;
  date_to: string;
  previous_from: string;
  previous_to: string;
  bucket: UsageBucketKind;
  timezone: string;
}

export interface UsageFigures {
  runs: number;
  attempts: number;
  users: number;
  dashboards: number;
  success_rate: number | null;
  median_ms: number | null;
  avg_ms: number | null;
  incomplete: number;
  outcomes: Record<string, number>;
}

/** Ratios for counts; plain differences for success_rate (points) and durations (ms). */
export interface UsageChange {
  runs: number | null;
  attempts: number | null;
  users: number | null;
  dashboards: number | null;
  success_rate: number | null;
  median_ms: number | null;
  avg_ms: number | null;
  incomplete: number | null;
}

export interface UsageSummary {
  current: UsageFigures;
  previous: UsageFigures;
  change: UsageChange;
}

export interface UsageBucket {
  start: string;
  end: string;
  outcomes: Record<string, number>;
}

export interface UsageDashboardRow {
  id: number;
  name: string;
  type: string;
  source: string;
  status: string;
  runs: number;
  attempts: number;
  users: number;
  success_rate: number | null;
  median_ms: number | null;
  last_run_at: string | null;
  unused: boolean;
}

export interface UsageUnitNode {
  code: string;
  name: string;
  members: number;
  direct_members: number;
  runs: number;
  users: number;
  success_rate: number | null;
  adoption_rate: number | null;
  children: UsageUnitNode[];
}

export interface UsageTeamRow {
  code: string; // "__none__" = No team
  name: string | null;
  members: number | null;
  runs: number;
  users: number;
  success_rate: number | null;
  adoption_rate: number | null;
}

export interface UsageProjectRow {
  code: string; // "__none__" = No project
  name: string | null;
  team: string | null;
  team_name: string | null;
  members: number | null;
  runs: number;
  users: number;
  success_rate: number | null;
  adoption_rate: number | null;
}

export interface UsageMetrics {
  period: UsagePeriod;
  scope: { restricted: boolean; dashboards: number | null };
  filter: { unit: string | null; team: string | null; project: string | null };
  summary: UsageSummary;
  timeline: UsageBucket[];
  dashboards: UsageDashboardRow[];
  units: UsageUnitNode[];
  teams: UsageTeamRow[];
  projects: UsageProjectRow[];
}

export interface UsageErrorItem {
  message: string;
  count: number;
  statuses: string[];
}

export interface UsageErrors {
  dashboard: number;
  items: UsageErrorItem[];
  total_with_error: number;
}

// ── Process Management (specs/009-process-management) ─────────────────────────

export interface Process {
  code: string;
  name: string;
  description?: string | null;
  type: string;
  parent?: string | null;
  parent_name?: string | null;
  unit?: string | null;
  unit_name?: string | null;
  owner: number;
  owner_name?: string | null;
  reference?: string | null;
  status: string;
  tags?: string[] | null;
  detail?: string | null;
  created_at: string;
  updated_at?: string | null;
}

/** The single-process read: list shape + the status control's options
 *  (current status first, then the allowed moves). */
export interface ProcessDetail extends Process {
  allowed_statuses: string[];
}

export interface ProcessRelationItem {
  target: string;
  type: string;
  rationale?: string | null;
}

export interface ProcessAssetItem {
  asset: number;
  type: string;
  rationale?: string | null;
}

export interface ProcessInitItem {
  init: number;
  type: string;
  rationale?: string | null;
}

export interface ProcessCreate {
  code: string;
  name: string;
  description?: string | null;
  type: string;
  parent?: string | null;
  unit?: string | null;
  owner?: number | null;
  reference?: string | null;
  status?: string | null;
  tags?: string[] | null;
  detail?: string | null;
  relations?: ProcessRelationItem[];
  assets?: ProcessAssetItem[];
  inits?: ProcessInitItem[];
}

/** Core fields only; the code is immutable, so it is not here. */
export interface ProcessUpdate {
  name?: string;
  description?: string | null;
  type?: string;
  parent?: string | null;
  unit?: string | null;
  owner?: number;
  reference?: string | null;
  status?: string;
  tags?: string[] | null;
  detail?: string | null;
}

export interface ProcessRelation {
  source: string;
  /** The other process (the source, for an incoming INTERACTS_WITH row). */
  target: string;
  target_name?: string | null;
  target_type?: string | null;
  target_active: boolean;
  type: string;
  rationale?: string | null;
  direction: "outgoing" | "incoming";
}

export interface ProcessAssetLink {
  asset: number;
  asset_name?: string | null;
  category?: string | null;
  asset_active: boolean;
  type: string;
  rationale?: string | null;
}

export interface ProcessInitLink {
  init: number;
  init_name?: string | null;
  init_active: boolean;
  type: string;
  rationale?: string | null;
}

export interface ProcessRelationRule {
  source?: string[];
  target?: string[];
  same_type?: boolean;
}

export interface ProcessFormOptions {
  can_edit: boolean;
  processes: { code: string; name: string; type: string }[];
  units: { code: string; name: string }[];
  owners: { id: number; name: string }[];
  assets: { id: number; name: string; category?: string | null }[];
  initiatives: { id: number; name: string }[];
  relation_rules: Record<string, ProcessRelationRule>;
}

// ── Process landscape (Value Chain + Process Map, specs/010-process-landscape-views) ──
// Read models only: nothing is created or updated, so there are no Create/Update variants.

export interface LandscapeProcess {
  code: string;
  name: string;
  type: string;
  status: string;
  unit?: string | null;
  unit_name?: string | null;
  owner_name?: string | null;
  parent?: string | null;
  /** Nearest shown ancestor; null = top level. */
  display_parent?: string | null;
  depth: number;
  child_order: string[];
  /** Shown only as an ancestor of a unit-filtered process. */
  context: boolean;
  own_assets: number;
  own_inits: number;
  /** Distinct over the process and its shown descendants. */
  assets: number;
  inits: number;
  is_opportunity: boolean;
}

export interface LandscapeRelation {
  source: string;
  target: string;
  type: string;
  directed: boolean;
}

export interface ProcessLandscape {
  processes: LandscapeProcess[];
  relations: LandscapeRelation[];
  primary_order: string[];
  support_order: string[];
  unit?: string | null;
  truncated: boolean;
  can_value_chain: boolean;
  can_map: boolean;
  can_manage: boolean;
}

export interface LandscapeRelationDetail {
  other: string;
  other_name?: string | null;
  other_type?: string | null;
  type: string;
  rationale?: string | null;
  directed: boolean;
}

export interface LandscapeAssetLink {
  asset: number;
  asset_name?: string | null;
  category?: string | null;
  type: string;
  rationale?: string | null;
  /** Sub-process holding the link; null = the process's own link. */
  via?: string | null;
}

export interface LandscapeInitLink {
  init: number;
  init_name?: string | null;
  type: string;
  rationale?: string | null;
  via?: string | null;
}

export interface LandscapeProcessDetail {
  code: string;
  name: string;
  description?: string | null;
  type: string;
  parent?: string | null;
  parent_name?: string | null;
  unit?: string | null;
  unit_name?: string | null;
  owner_name?: string | null;
  reference?: string | null;
  status: string;
  tags?: string[] | null;
  outgoing: LandscapeRelationDetail[];
  incoming: LandscapeRelationDetail[];
  assets: LandscapeAssetLink[];
  inits: LandscapeInitLink[];
}
