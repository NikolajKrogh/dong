# Lobby Friend Invites Tasks

## Host invites
- [x] T001 Add invite state, receipts, authorization and commands in supabase/migrations/20261213110000_lobby_friend_invites.sql.
- [x] T002 Add the invite transport and account-scoped state in features/rooms/roomInvitesRepository.ts and features/rooms/useRoomInvites.ts.
- [x] T003 Wire the picker into features/rooms/RoomIdentityPanel.tsx and features/rooms/RoomLobbyWizard.tsx.

## Home response
- [x] T004 Add invite cards in features/home/HomeGameActions.tsx and compose registered join and exit in features/home/useHomeRoomActions.ts.
- [x] T005 Cover command authorization, retry, and canonical joining in supabase/tests/database/room_invites.test.sql.
- [x] T006 Exercise the host-to-recipient flow in e2e/features/lobby-friend-invites.feature and e2e/steps/lobby-friend-invites.steps.ts.

## Roster
- [x] T007 Extend authenticated room snapshots and types/room.ts. Render friend actions in features/rooms/ParticipantList.tsx.
- [x] T008 Cover invite projections and Add friend eligibility in __tests__/features/rooms/roomInvites.test.ts and __tests__/features/rooms/ParticipantList.platform.test.tsx.

## Verification
- [x] T009 Run db reset and pgTAP on an isolated local stack, Jest, lint, typecheck, and Playwright BDD.

Verification on multiplayer commit `62076dd7` passed 1,249 Jest tests, 1,382 pgTAP assertions, generated database type verification, lint, typecheck, and Android bundle export. The invite and signed-out hosting BDD scenarios passed in both viewport projects after adding the invite RPC to the auth fixture. A live Chromium run against isolated Supabase also covered sending, canceling, declining, switching rooms, and adding a friend from the roster.

The setup match empty state, desktop gameplay quick actions, and desktop gameplay tab bar scenarios failed in both viewport projects on the clean multiplayer baseline.
