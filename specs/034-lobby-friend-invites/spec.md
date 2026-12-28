# Lobby Friend Invites

## P1 · Invite a friend from the lobby

- **Given** a signed-in host in a joinable lobby, **when** they open Invite friends, **then** accepted friends show Invite, Invited with Cancel, or In room.
- **Given** a pending invite, **when** its host cancels it, **then** the recipient can no longer join through that invite.
- **Given** a guest, member, or non-joinable room, **when** the lobby renders, **then** the invite control is absent.

## P1 · Accept or decline on Home

- **Given** an eligible invite, **when** a signed-in recipient views Home, **then** they see the host, lobby player count, Join Room and Decline.
- **Given** a pending invite, **when** the recipient declines it, **then** the card disappears and the host can send another invite.
- **Given** a recipient with no other active room, **when** they accept, **then** they enter the lobby as a registered member.
- **Given** a recipient already in another registered room, **when** they accept, **then** the existing Stay or Leave & Join flow applies, including host succession or closure. Staying preserves the invite and room. After exit, the server revalidates the invite.
- **Given** an invite whose room started, closed or changed host, or whose friendship ended, **when** the recipient loads or accepts it, **then** the stale invite cannot grant access.

## P2 · Connect with registered co-players

- **Given** a signed-in player in a joinable lobby, **when** the roster renders, **then** friends show Friend and eligible unrelated registered players show Add friend.
- **Given** a successful quick request, **when** the roster refreshes, **then** it shows Request sent. Guest, self, blocked, and pending incoming rows offer no add action.

## Platform, data and coverage

Native and web use the same Tamagui controls and Supabase state. Guests retain code-based joining. Invite writes require the authenticated sender or recipient as appropriate and an operation ID. The authenticated joinable snapshot gains optional registered-account metadata. Database changes are additive and require no backfill. Verify authorization, replay, state transitions and canonical joins with pgTAP, client behavior with Jest, and the host-to-recipient journey with Playwright BDD.
