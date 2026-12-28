import type { SharingPolicy } from "../shared/assignments/types";

/** Values from public.session_state, shared by the host and guest projections. */
export type RoomState = "joinable" | "in_progress" | "completed" | "closed";

/** How a room's assignments get decided. */
export const ASSIGNMENT_MODE = {
  automatic: "automatic",
  hostAssigned: "host_assigned",
  playerPicked: "player_picked",
} as const;

export type AssignmentMode = (typeof ASSIGNMENT_MODE)[keyof typeof ASSIGNMENT_MODE];

export const ASSIGNMENT_POLICY_VERSION = {
  legacy: 1,
  editable: 2,
} as const;

export type AssignmentPolicyVersion =
  (typeof ASSIGNMENT_POLICY_VERSION)[keyof typeof ASSIGNMENT_POLICY_VERSION];

export const ASSIGNMENT_MODE_LABELS: Record<AssignmentMode, string> = {
  [ASSIGNMENT_MODE.automatic]: "Automatic",
  [ASSIGNMENT_MODE.hostAssigned]: "Host-assigned",
  [ASSIGNMENT_MODE.playerPicked]: "Player-picked",
};

type RoomMembershipType = "registered" | "guest";

export type RoomSessionRole = "owner" | "member";

export interface RoomParticipantSummary {
  id: string;
  displayName: string;
  membershipType: RoomMembershipType;
  accountId?: string;
  friendProfile?: {
    username: string;
    relationship: "none" | "friends" | "outgoing" | "incoming" | "unavailable";
  };
  sessionRole: RoomSessionRole;
  currentDrinkTotal: number;
  leftAt?: string | null;
  additionalMatchCount?: number | null;
  resolvedAdditionalMatchCount?: number;
}

export interface RoomMatchSummary {
  id: string;
  catalogMatchId?: string | null;
  catalogSnapshot?: import("./footballMatch").SavedMatch | null;
  homeTeamDetails?: import("./footballMatch").SavedMatchTeam;
  awayTeamDetails?: import("./footballMatch").SavedMatchTeam;
  sourceProvider: string;
  sourceMatchId: string | null;
  sourceLeagueCode?: string | null;
  homeTeamName: string;
  awayTeamName: string;
  kickoffAt: string | null;
  homeScore: number;
  awayScore: number;
}

interface RoomAssignmentSummary {
  participantId: string;
  matchId: string;
}

/**
 * One participant's pre-start pick in player-picked mode (FR-038, FR-042).
 *
 * Distinct from `RoomAssignmentSummary` even though the shape matches: picks are
 * drafts held in `public.assignment_picks` and written by the participant
 * themselves, while assignments are the settled set the server authors at start.
 * The lobby derives every participant's progress from this array rather than
 * from a server-computed field (specs/022-player-picked-mode research.md R7).
 */
interface RoomPickSummary {
  participantId: string;
  matchId: string;
}

/**
 * Server-computed feasibility read for the room's current roster, pool, and
 * assignment settings (FR-012, FR-033). Pure read — recomputed on every
 * snapshot poll, never mutated directly.
 */
export interface AssignmentPlan {
  targetsByParticipantId?: Record<string, number>;
  sharingPolicy?: SharingPolicy;
  participantCount: number;
  poolSize: number;
  matchesPerPlayer: number;
  sharedMatchesPerPair: number;
  effectivePerPlayer: number;
  requiredPoolSize: number;
  relaxedFloor: number;
  feasible: boolean;
  startable: boolean;
}

export interface RoomProviderGoal {
  sequence: number;
  matchId: string;
  team: "home" | "away";
  homeScore: number;
  awayScore: number;
}

export interface RoomSnapshot {
  assignmentPolicyVersion?: AssignmentPolicyVersion;
  capabilities?: { perPlayerMatchCounts: boolean; assignmentPreview: boolean; editableAutomaticAssignments?: boolean };
  sessionId: string;
  joinCode: string;
  state: RoomState;
  /** Current host participant, returned by the authoritative active-game snapshot. */
  ownerParticipantId?: string | null;
  /** Monotonic room event fence used to reject stale poll responses. */
  lastEventSequence?: number;
  providerGoals?: RoomProviderGoal[];
  lastScoresCheckedAt?: string | null;
  providerAvailabilityReason?: string | null;
  roomProcessingPending?: boolean;
  configurationToken?: string;
  commonMatchId: string | null;
  assignmentMode: AssignmentMode;
  /**
   * Derived live roster. Optional during rolling deployment; consumers fall
   * back to participants when the server has not added this projection yet.
   * Game/history hydration must continue to use `participants`.
   */
  activeRoster?: RoomParticipantSummary[];
  participants: RoomParticipantSummary[];
  matches: RoomMatchSummary[];
  assignments: RoomAssignmentSummary[];
  /** Pre-start player-picked draft picks for every participant (FR-042). Empty
   * outside player-picked mode, and never the source of a started game's
   * assignments — see `assignments` for that. */
  picks: RoomPickSummary[];
  assignmentPlan: AssignmentPlan;
}

export interface RegisteredJoinResponse {
  participantId: string;
  sessionId: string;
  joinCode: string;
  displayName: string;
  membershipType: "registered";
  sessionRole: "member";
  snapshot: RoomSnapshot;
}

export type HostLeaveResponse =
  | {
      status: "transferred";
      sessionId: string;
      newHostParticipantId: string;
      newHostDisplayName: string;
      snapshot: RoomSnapshot;
    }
  | { status: "closed"; sessionId: string };

/**
 * `end_game_session` (migration 040). `closed` only comes back when the room was
 * already closed by a host leaving with no successor — ending a running game
 * always produces `completed`, the state a played game belongs in.
 */
export interface EndGameSessionResponse {
  status: "completed" | "closed";
  sessionId: string;
}

type ActiveGameMode = "solo" | "multiplayer";
type ActiveGameAccessKind = "registered" | "guest";

export interface ActiveGameContext {
  mode: ActiveGameMode;
  sessionId: string | null;
  participantId: string | null;
  accessKind: ActiveGameAccessKind | null;
  lastAppliedSequence: number;
}

export type GameplayActionType =
  | "manual_score"
  | "drink"
  | "provider_score"
  | "reassignment"
  | "completion";

export type GameplayErrorCode =
  | "room_processing_pending"
  | "not_authenticated"
  | "not_room_participant"
  | "participant_inactive"
  | "target_inactive"
  | "room_not_found"
  | "match_not_in_room"
  | "invalid_room_state"
  | "game_not_in_progress"
  | "manual_score_required"
  | "provider_score_required"
  | "provider_match_mismatch"
  | "invalid_provider_score"
  | "invalid_delta"
  | "negative_result"
  | "idempotency_conflict"
  | "idempotency_key_reused"
  | "not_host"
  | "forbidden"
  | "guest_token_expired"
  | "service_unavailable"
  | "unknown_error";

export interface GameplayActionResult {
  sessionId: string;
  sequenceNumber: number | null;
  eventId: string | null;
  replayed: boolean;
  [key: string]: unknown;
}

export class GameplayRpcError extends Error {
  readonly code: GameplayErrorCode;

  constructor(code: GameplayErrorCode, message: string) {
    super(message);
    this.name = "GameplayRpcError";
    this.code = code;
  }
}

export interface ReassignParticipantMatchesInput {
  sessionId: string;
  participantId: string;
  matchIds: string[];
  idempotencyKey: string;
}

export interface ReassignParticipantMatchesResponse {
  sessionId: string;
  participantId: string;
  addedMatchIds: string[];
  removedMatchIds: string[];
  matchIds: string[];
  sequenceNumber: number | null;
}

export type ReassignmentErrorCode =
  | "not_authenticated"
  | "room_not_found"
  | "not_host"
  | "host_participant_not_found"
  | "invalid_reassignment_input"
  | "game_not_in_progress"
  | "participant_not_in_room"
  | "cannot_reassign_common_match"
  | "match_not_in_room_pool"
  | "assignment_count_mismatch"
  | "idempotency_key_reused";

export class ReassignmentRpcError extends Error {
  readonly code: ReassignmentErrorCode;

  constructor(code: ReassignmentErrorCode, message: string) {
    super(message);
    this.name = "ReassignmentRpcError";
    this.code = code;
  }
}

export interface MemberLeaveResponse {
  sessionId: string;
  status: "left";
  result?: unknown;
  leftAt?: string;
}

export interface MyActiveRoom {
  sessionId: string;
  participantId: string;
  role: RoomSessionRole;
  joinCode: string | null;
}

/** Request shape for `add_room_match` (US1). */
/**
 * Outcome of a batched fixture add.
 *
 * `skipped` counts fixtures already present in the room's pool. A repeat is a
 * deliberate no-op rather than an error — the same contract the single-fixture
 * RPC has always had — so a caller that selected ten and sees `added: 8,
 * skipped: 2` has lost nothing.
 */
export interface BatchRoomMatchResult {
  added: number;
  skipped: number;
}

export interface AddRoomMatchRequest {
  sourceProvider: string;
  sourceMatchId: string | null;
  sourceLeagueCode?: string | null;
  homeTeamName: string;
  awayTeamName: string;
  kickoffAt: string | null;
}

/** One entry of the bulk `set_room_assignments` payload (US3). */
export interface RoomAssignmentInput {
  participantId: string;
  matchId: string;
}

/** Request shape for `set_room_assignment_settings` (US4, FR-028 to FR-031). */
export interface RoomAssignmentSettingsRequest {
  matchesPerPlayer: number;
  sharedMatchesPerPair: number;
  playerMatchCounts?: Record<string, number>;
}

/** Error codes raised by the room RPCs (PostgrestError.message). */
export const ROOM_ERROR = {
  notAuthenticated: "not_authenticated",
  roomNotFound: "room_not_found",
  roomNotJoinable: "room_not_joinable",
  alreadyInActiveRoom: "already_in_active_room",
  forbidden: "forbidden",
  notHost: "not_host",
  successorRequired: "successor_required",
  successorNotEligible: "successor_not_eligible",
  matchNotFound: "match_not_found",
  invalidAssignment: "invalid_assignment",
  invalidAssignmentSettings: "invalid_assignment_settings",
  perPlayerCountBelowMinimum: "per_player_count_below_minimum",
  insufficientMatchPool: "insufficient_match_pool",
  assignmentConstraintsUnsatisfiable: "assignment_constraints_unsatisfiable",
  invalidAssignmentMode: "invalid_assignment_mode",
  /** A pick submission exceeded the room's per-player count (FR-040). */
  pickLimitExceeded: "pick_limit_exceeded",
  /** Picking attempted in a room that isn't in player-picked mode (FR-038). */
  roomNotPlayerPicked: "room_not_player_picked",
  /** The caller isn't an active participant of the room (FR-038a). */
  notAParticipant: "not_a_participant",
  hostParticipantNotFound: "host_participant_not_found",
  invalidReassignmentInput: "invalid_reassignment_input",
  gameNotInProgress: "game_not_in_progress",
  participantNotInRoom: "participant_not_in_room",
  cannotReassignCommonMatch: "cannot_reassign_common_match",
  matchNotInRoomPool: "match_not_in_room_pool",
  assignmentCountMismatch: "assignment_count_mismatch",
  idempotencyKeyReused: "idempotency_key_reused",
} as const;

// NOTE: `start_game_session`'s RPC result (including `filledInParticipantIds`)
// is NOT modeled here. The Java game-api's `RoomActionResponse` deliberately
// does not forward the handler/RPC result details to the client — the same
// boundary `relaxedConstraints` already lives behind. The host learns who
// will be filled in from the pre-start lobby display (derived from
// `assignmentPlan` + `assignments`, same as the "still short" indicator),
// not from the start-game response. See research.md R5.

/** Local draft committed atomically; existing matches and historical scores cannot be removed. */
export interface RunningGameConfiguration {
  assignmentPolicyVersion?: AssignmentPolicyVersion;
  playerMatchCounts?: Record<string, number>;
  assignmentMode: Exclude<AssignmentMode, typeof ASSIGNMENT_MODE.playerPicked>;
  matchesPerPlayer: number;
  sharedMatchesPerPair: number;
  newMatches: (AddRoomMatchRequest & { clientId: string })[];
  assignments: RoomAssignmentInput[];
}
export interface SaveRunningGameInput {
  sessionId: string;
  configuration: RunningGameConfiguration;
  expectedToken: string;
  idempotencyKey: string;
}
