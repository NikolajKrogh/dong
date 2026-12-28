# Implementation Plan

## Technical context and Phase 0 Constitution Check

Expo Router, React Native, Tamagui, TanStack Query, Supabase PostgreSQL and pgTAP. The shared UI targets Android and web (I). Supabase owns invite mutations and replays (II, IV). The existing membership transaction records the join event (III). Each story has explicit automated gates (V). Spec Kit, codebase-design, database-testing, Supabase, Tamagui and Playwright guidance apply (VI).

## Phase 1 design

The host picker uses the paginated friends query. Home polls for pending invites while focused. Both use an account-scoped invite query. Mutation retries reuse operation IDs until confirmed. The existing Home conflict prompt retains the selected join action across leave, succession or room closure.

Invite rows retain sender, recipient, friendship request generation, room and disposition. A receipt keyed by actor and operation ID retains the command inputs and result. The room lock protects eligibility from concurrent room changes, and the existing social pair lock serializes changes to friendship and block state. Acceptance passes the room code internally to the existing registered join command in the same transaction. The pending projection exposes neither code nor unrelated invites. Only authenticated participants receive registered social metadata in a joinable snapshot.

## Phase 1 Constitution Check

Pass. Shared Tamagui UI has web and native parity. Authenticated RPCs and RLS enforce invite access. Canonical join events and guest projections retain their existing contract. The additive migration needs no data backfill. Unit, pgTAP and BDD coverage map to each story in tasks.md.

## Recovery and retention

Roll back the client first. Older clients can coexist with the additive migration. A forward migration can revoke the new RPCs while retaining invite history. Invite rows follow room and account deletion. Receipts follow actor deletion and retain enough data to replay a completed command.

## Cross-artifact analysis

Host actions map to T001â€“T003 and the database assertions in T005. Home responses and room switching map to T004â€“T006. The roster metadata and friendship actions map to T007â€“T008. The quickstart covers all three stories, including host and member views. T009 covers the local migration, generated contract, and platform-independent application checks. No unresolved constitution violations were identified.
