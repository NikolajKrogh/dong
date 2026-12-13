CREATE TABLE public.room_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  friendship_request_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'canceled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CHECK (sender_id <> recipient_id)
);
CREATE UNIQUE INDEX room_invites_pending_recipient ON public.room_invites(session_id, recipient_id)
  WHERE status = 'pending';
CREATE INDEX room_invites_session ON public.room_invites(session_id);
CREATE INDEX room_invites_sender ON public.room_invites(sender_id);
CREATE INDEX room_invites_recipient ON public.room_invites(recipient_id);
ALTER TABLE public.room_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_invites FROM PUBLIC, anon, authenticated;

CREATE TABLE private.room_invite_receipts (
  actor_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  operation_id uuid NOT NULL,
  input jsonb NOT NULL,
  result jsonb,
  PRIMARY KEY (actor_id, operation_id)
);
ALTER TABLE private.room_invite_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.room_invite_receipts FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.room_invite_friendship(a uuid, b uuid) RETURNS uuid
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT f.request_id FROM public.friendships f
  WHERE least(f.requester_account_id, f.addressee_account_id) = least(a, b)
    AND greatest(f.requester_account_id, f.addressee_account_id) = greatest(a, b)
    AND f.status = 'accepted' AND NOT private.social_blocked(a, b);
$$;
REVOKE ALL ON FUNCTION private.room_invite_friendship(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.cancel_room_invites_on_room_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.room_invites SET status = 'canceled', resolved_at = now()
  WHERE session_id = NEW.id AND status = 'pending';
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.cancel_room_invites_on_room_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cancel_room_invites_on_room_change
AFTER UPDATE ON public.game_sessions FOR EACH ROW
WHEN (OLD.owner_account_id IS DISTINCT FROM NEW.owner_account_id OR OLD.state IS DISTINCT FROM NEW.state)
EXECUTE FUNCTION private.cancel_room_invites_on_room_change();

-- A code join supersedes a pending invite, including a return to a previous lobby.
CREATE FUNCTION private.cancel_room_invite_on_code_join() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.room_invites SET status = 'canceled', resolved_at = now()
  WHERE session_id = NEW.session_id AND recipient_id = NEW.account_id AND status = 'pending';
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.cancel_room_invite_on_code_join() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cancel_room_invite_on_code_join
AFTER INSERT OR UPDATE OF left_at ON public.participants FOR EACH ROW
WHEN (NEW.account_id IS NOT NULL AND NEW.left_at IS NULL)
EXECUTE FUNCTION private.cancel_room_invite_on_code_join();

-- Share the account lock used by host creation with the normal registered join.
CREATE OR REPLACE FUNCTION public.create_room_as_host() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.accounts WHERE id = auth.uid() FOR NO KEY UPDATE;
  RETURN private.create_room_as_host();
END;
$$;

CREATE OR REPLACE FUNCTION public.join_room_as_registered(join_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.accounts WHERE id = auth.uid() FOR NO KEY UPDATE;
  RETURN private.join_room_as_registered(join_code);
END;
$$;

CREATE FUNCTION private.room_invite_command(
  command text, room_id uuid, target_id uuid, invite_id uuid, operation uuid
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.social_actor();
  command_input jsonb := jsonb_build_array(command, room_id, target_id, invite_id);
  receipt private.room_invite_receipts%ROWTYPE;
  invite public.room_invites%ROWTYPE;
  room public.game_sessions%ROWTYPE;
  friend_id uuid := target_id;
  session_id_to_lock uuid := room_id;
  friendship_id uuid;
  active_room uuid;
  response jsonb;
BEGIN
  IF operation IS NULL THEN RAISE EXCEPTION 'invalid_input'; END IF;
  INSERT INTO private.room_invite_receipts(actor_id, operation_id, input)
    VALUES (actor, operation, command_input) ON CONFLICT DO NOTHING;
  SELECT * INTO receipt FROM private.room_invite_receipts
    WHERE actor_id = actor AND operation_id = operation FOR UPDATE;
  IF receipt.input <> command_input THEN RAISE EXCEPTION 'idempotency_conflict'; END IF;
  IF receipt.result IS NOT NULL THEN RETURN receipt.result; END IF;

  IF command = 'invite' THEN
    IF room_id IS NULL OR target_id IS NULL OR target_id = actor THEN RAISE EXCEPTION 'invalid_input'; END IF;
  ELSE
    SELECT * INTO invite FROM public.room_invites WHERE id = invite_id
      AND ((command = 'cancel' AND sender_id = actor)
        OR (command IN ('accept', 'decline') AND recipient_id = actor));
    IF NOT FOUND THEN RAISE EXCEPTION 'room_invite_unavailable'; END IF;
    session_id_to_lock := invite.session_id;
    friend_id := CASE WHEN command = 'cancel' THEN invite.recipient_id ELSE invite.sender_id END;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(
    'dong:social:' || least(actor, friend_id)::text || ':' || greatest(actor, friend_id)::text, 0));
  IF command = 'accept' THEN
    PERFORM 1 FROM public.accounts WHERE id = actor FOR NO KEY UPDATE;
  END IF;
  SELECT * INTO room FROM public.game_sessions WHERE id = session_id_to_lock FOR UPDATE;
  IF NOT FOUND OR room.state <> 'joinable' THEN RAISE EXCEPTION 'room_not_joinable'; END IF;
  friendship_id := private.room_invite_friendship(actor, friend_id);

  IF command = 'invite' THEN
    IF room.owner_account_id IS DISTINCT FROM actor OR friendship_id IS NULL THEN
      RAISE EXCEPTION 'room_invite_unavailable';
    END IF;
    IF EXISTS (SELECT 1 FROM public.participants p WHERE p.session_id = room.id
      AND p.account_id = friend_id AND p.left_at IS NULL) THEN
      RAISE EXCEPTION 'already_in_room';
    END IF;
    UPDATE public.room_invites SET status = 'canceled', resolved_at = now()
    WHERE session_id = room.id AND recipient_id = friend_id AND status = 'pending'
      AND friendship_request_id <> friendship_id;
    INSERT INTO public.room_invites(session_id, sender_id, recipient_id, friendship_request_id)
    VALUES (room.id, actor, friend_id, friendship_id)
    ON CONFLICT (session_id, recipient_id) WHERE status = 'pending' DO NOTHING
    RETURNING * INTO invite;
    IF NOT FOUND THEN
      SELECT * INTO STRICT invite FROM public.room_invites
      WHERE session_id = room.id AND recipient_id = friend_id AND status = 'pending';
    END IF;
    response := jsonb_build_object('inviteId', invite.id);
  ELSE
    SELECT * INTO invite FROM public.room_invites WHERE id = invite_id FOR UPDATE;
    IF NOT FOUND OR invite.status <> 'pending' OR room.owner_account_id IS DISTINCT FROM invite.sender_id THEN
      RAISE EXCEPTION 'room_invite_unavailable';
    END IF;
    IF command = 'accept' THEN
      IF friendship_id IS DISTINCT FROM invite.friendship_request_id THEN
        RAISE EXCEPTION 'room_invite_unavailable';
      END IF;
      active_room := private.find_active_room_for(actor);
      IF active_room IS NOT NULL AND active_room <> room.id THEN
        RAISE EXCEPTION 'already_in_active_room';
      END IF;
    END IF;
    UPDATE public.room_invites SET status = CASE command
      WHEN 'accept' THEN 'accepted' WHEN 'decline' THEN 'declined' ELSE 'canceled' END,
      resolved_at = now()
    WHERE id = invite.id;
    IF command = 'accept' THEN
      PERFORM private.join_room_as_registered(room.join_code);
    END IF;
    response := jsonb_build_object('inviteId', invite.id, 'sessionId', room.id);
  END IF;

  UPDATE private.room_invite_receipts SET result = response
    WHERE actor_id = actor AND operation_id = operation;
  RETURN response;
END;
$$;
REVOKE ALL ON FUNCTION private.room_invite_command(text, uuid, uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.invite_friend_to_room(session_id uuid, target_account_id uuid, operation_id uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT private.room_invite_command('invite', session_id, target_account_id, NULL, operation_id);
$$;
CREATE FUNCTION public.cancel_room_invite(invite_id uuid, operation_id uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT private.room_invite_command('cancel', NULL, NULL, invite_id, operation_id);
$$;
CREATE FUNCTION public.respond_room_invite(invite_id uuid, decision text, operation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF decision IS NULL OR decision NOT IN ('accept', 'decline') THEN RAISE EXCEPTION 'invalid_input'; END IF;
  RETURN private.room_invite_command(decision, NULL, NULL, invite_id, operation_id);
END;
$$;

CREATE FUNCTION public.list_my_room_invites() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'sessionId', i.session_id, 'recipientId', i.recipient_id,
    'direction', CASE WHEN i.sender_id = auth.uid() THEN 'outgoing' ELSE 'incoming' END,
    'senderUsername', a.username,
    'playerCount', (
      SELECT count(*) FROM public.participants p WHERE p.session_id = i.session_id
        AND private.is_active_room_roster_member(p.membership_type::text, p.left_at,
          p.guest_rejoin_token_hash, p.guest_grant_expires_at)
    )
  ) ORDER BY i.created_at DESC, i.id), '[]'::jsonb)
  FROM public.room_invites i
  JOIN public.game_sessions gs ON gs.id = i.session_id AND gs.owner_account_id = i.sender_id
  JOIN public.accounts a ON a.id = i.sender_id
  WHERE i.status = 'pending' AND gs.state = 'joinable' AND a.username IS NOT NULL
    AND (i.recipient_id = auth.uid() OR i.sender_id = auth.uid())
    AND i.friendship_request_id = private.room_invite_friendship(i.sender_id, i.recipient_id)
    AND NOT EXISTS (SELECT 1 FROM public.participants p WHERE p.session_id = i.session_id
      AND p.account_id = i.recipient_id AND p.left_at IS NULL);
$$;

REVOKE ALL ON FUNCTION public.invite_friend_to_room(uuid, uuid, uuid),
  public.cancel_room_invite(uuid, uuid), public.respond_room_invite(uuid, text, uuid),
  public.list_my_room_invites() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invite_friend_to_room(uuid, uuid, uuid),
  public.cancel_room_invite(uuid, uuid), public.respond_room_invite(uuid, text, uuid),
  public.list_my_room_invites() TO authenticated;

-- Add viewer-specific metadata only to the authenticated lobby read.
CREATE FUNCTION private.room_roster_social(p_roster jsonb, p_session_id uuid, p_actor uuid) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(entry || CASE WHEN p.account_id IS NULL THEN '{}'::jsonb ELSE
    jsonb_build_object('accountId', p.account_id) ||
    CASE WHEN a.username IS NULL OR p.account_id = p_actor THEN '{}'::jsonb ELSE
      jsonb_build_object('friendProfile', jsonb_build_object(
        'username', a.username, 'relationship', private.social_projection(p_actor, p.account_id)->>'current_relationship'
      ))
    END
  END ORDER BY position), '[]'::jsonb)
  FROM jsonb_array_elements(p_roster) WITH ORDINALITY AS roster(entry, position)
  LEFT JOIN public.participants p ON p.session_id = p_session_id AND p.id = (entry->>'id')::uuid
  LEFT JOIN public.accounts a ON a.id = p.account_id AND NOT private.social_blocked(p_actor, p.account_id);
$$;
REVOKE ALL ON FUNCTION private.room_roster_social(jsonb, uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_room_snapshot(session_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb := private.get_room_snapshot(session_id);
BEGIN
  IF result->>'state' <> 'joinable' THEN RETURN result; END IF;
  result := jsonb_set(result, '{participants}', private.room_roster_social(result->'participants', session_id, auth.uid()));
  IF result ? 'activeRoster' THEN
    result := jsonb_set(result, '{activeRoster}', private.room_roster_social(result->'activeRoster', session_id, auth.uid()));
  END IF;
  RETURN result;
END;
$$;
