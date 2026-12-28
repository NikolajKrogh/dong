BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;
SELECT no_plan();

CREATE TEMP TABLE invite_fixture AS
SELECT '00000000-0000-4000-8000-000000000001'::uuid AS host,
       '00000000-0000-4000-8000-000000000002'::uuid AS friend,
       '00000000-0000-4000-8000-000000000003'::uuid AS outsider,
       NULL::uuid AS lobby, NULL::uuid AS other_lobby,
       NULL::uuid AS invitation, NULL::uuid AS operation;
GRANT ALL ON invite_fixture TO authenticated;
INSERT INTO public.friendships(requester_account_id, addressee_account_id, status)
SELECT host, friend, 'accepted' FROM invite_fixture
ON CONFLICT DO NOTHING;

SELECT ok(NOT has_table_privilege('authenticated', 'public.room_invites', 'SELECT'), 'direct reads are denied');
SELECT ok(NOT has_function_privilege('anon', 'public.list_my_room_invites()', 'EXECUTE'), 'anonymous reads are denied');
SELECT ok(NOT has_function_privilege('anon', 'public.respond_room_invite(uuid,text,uuid)', 'EXECUTE'), 'anonymous writes are denied');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', (SELECT host::text FROM invite_fixture), true);
UPDATE invite_fixture SET lobby = (public.create_room_as_host_v2()->>'sessionId')::uuid;
SELECT throws_ok($$SELECT public.invite_friend_to_room(lobby, outsider, gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'room_invite_unavailable', 'host cannot invite a stranger');
UPDATE invite_fixture SET operation = gen_random_uuid();
UPDATE invite_fixture SET invitation = (public.invite_friend_to_room(lobby, friend, operation)->>'inviteId')::uuid;
SELECT is((SELECT (public.invite_friend_to_room(lobby, friend, operation)->>'inviteId')::uuid FROM invite_fixture),
  (SELECT invitation FROM invite_fixture), 'same operation replays the invitation');
SELECT is((SELECT (public.invite_friend_to_room(lobby, friend, gen_random_uuid())->>'inviteId')::uuid FROM invite_fixture),
  (SELECT invitation FROM invite_fixture), 'another operation does not duplicate a pending invite');
SELECT throws_ok($$SELECT public.invite_friend_to_room(lobby, outsider, operation) FROM invite_fixture$$,
  'P0001', 'idempotency_conflict', 'operation cannot be reused with different inputs');
SELECT is(public.list_my_room_invites()->0->>'direction', 'outgoing', 'sender sees outgoing invite');

SELECT set_config('request.jwt.claim.sub', (SELECT outsider::text FROM invite_fixture), true);
SELECT is(public.list_my_room_invites(), '[]'::jsonb, 'outsider cannot see invitations');
SELECT throws_ok($$SELECT public.respond_room_invite(invitation, 'accept', gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'room_invite_unavailable', 'outsider cannot accept');

SELECT set_config('request.jwt.claim.sub', (SELECT friend::text FROM invite_fixture), true);
SELECT is(public.list_my_room_invites()->0->>'direction', 'incoming', 'recipient sees incoming invite');
SELECT ok(NOT (public.list_my_room_invites()->0 ? 'joinCode'), 'pending projection does not disclose room code');
SELECT throws_ok($$SELECT public.cancel_room_invite(invitation, gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'room_invite_unavailable', 'recipient cannot cancel for host');
SELECT throws_ok($$SELECT public.invite_friend_to_room(lobby, host, gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'room_invite_unavailable', 'only owner can send invitations');
SELECT lives_ok($$SELECT public.respond_room_invite(invitation, 'decline', gen_random_uuid()) FROM invite_fixture$$,
  'recipient can decline');
SELECT is(public.list_my_room_invites(), '[]'::jsonb, 'declined invite leaves inbox');
UPDATE invite_fixture SET other_lobby = (public.create_room_as_host_v2()->>'sessionId')::uuid;

SELECT set_config('request.jwt.claim.sub', (SELECT host::text FROM invite_fixture), true);
UPDATE invite_fixture SET invitation = (public.invite_friend_to_room(lobby, friend, gen_random_uuid())->>'inviteId')::uuid;
SELECT lives_ok($$SELECT public.cancel_room_invite(invitation, gen_random_uuid()) FROM invite_fixture$$, 'host can cancel');
SELECT is(public.list_my_room_invites(), '[]'::jsonb, 'cancellation removes the pending invite');
UPDATE invite_fixture SET invitation = (public.invite_friend_to_room(lobby, friend, gen_random_uuid())->>'inviteId')::uuid;
UPDATE invite_fixture SET operation = gen_random_uuid();

SELECT set_config('request.jwt.claim.sub', (SELECT friend::text FROM invite_fixture), true);
SELECT throws_ok($$SELECT public.respond_room_invite(invitation, 'accept', operation) FROM invite_fixture$$,
  'P0001', 'already_in_active_room', 'accept detects an active room without consuming the invitation');
SELECT is(jsonb_array_length(public.list_my_room_invites()), 1, 'conflict retains pending invite');

RESET ROLE;
UPDATE public.game_sessions SET state = 'closed' WHERE id = (SELECT other_lobby FROM invite_fixture);
SET LOCAL ROLE authenticated;
SELECT is((SELECT (public.respond_room_invite(invitation, 'accept', operation)->>'sessionId')::uuid FROM invite_fixture),
  (SELECT lobby FROM invite_fixture), 'recipient can retry after leaving');
SELECT is((SELECT (public.respond_room_invite(invitation, 'accept', operation)->>'sessionId')::uuid FROM invite_fixture),
  (SELECT lobby FROM invite_fixture), 'retried acceptance replays successfully');
SELECT is(public.list_my_room_invites(), '[]'::jsonb, 'accepted invite leaves inbox');
SELECT ok((SELECT public.get_room_snapshot(lobby)->'activeRoster' @>
  jsonb_build_array(jsonb_build_object('accountId', host, 'friendProfile', jsonb_build_object('relationship', 'friends')))
  FROM invite_fixture), 'authenticated roster contains registered friendship metadata');

SELECT set_config('request.jwt.claim.sub', (SELECT host::text FROM invite_fixture), true);
SELECT throws_ok($$SELECT public.invite_friend_to_room(lobby, friend, gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'already_in_room', 'already-present friend cannot be invited');
RESET ROLE;
SELECT is((SELECT count(*)::integer FROM public.gameplay_events WHERE session_id = (SELECT lobby FROM invite_fixture)
  AND event_type = 'participant_joined'), 1, 'canonical join event occurs once');
SELECT ok(NOT (private.build_guest_room_snapshot((SELECT lobby FROM invite_fixture))->'activeRoster'->0 ? 'accountId'),
  'guest projection omits registered account metadata');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', (SELECT friend::text FROM invite_fixture), true);
SELECT public.leave_room_as_member(lobby) FROM invite_fixture;
SELECT set_config('request.jwt.claim.sub', (SELECT host::text FROM invite_fixture), true);
UPDATE invite_fixture SET invitation = (public.invite_friend_to_room(lobby, friend, gen_random_uuid())->>'inviteId')::uuid;
SELECT set_config('request.jwt.claim.sub', (SELECT friend::text FROM invite_fixture), true);
SELECT public.block_account(host, gen_random_uuid()) FROM invite_fixture;
SELECT is(public.list_my_room_invites(), '[]'::jsonb, 'blocking the sender hides pending invites');
SELECT throws_ok($$SELECT public.respond_room_invite(invitation, 'accept', gen_random_uuid()) FROM invite_fixture$$,
  'P0001', 'room_invite_unavailable', 'a blocked invite cannot be accepted');
RESET ROLE;
UPDATE public.game_sessions SET state = 'closed' WHERE id = (SELECT lobby FROM invite_fixture);
SELECT is((SELECT status FROM public.room_invites WHERE id = (SELECT invitation FROM invite_fixture)), 'canceled',
  'closing the room resolves pending invitations');

SELECT * FROM finish();
ROLLBACK;
