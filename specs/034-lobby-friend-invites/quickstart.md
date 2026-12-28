# Quickstart

Run npm run db:reset -- --local --workdir <isolated-workdir> and npm run db:test -- --workdir <isolated-workdir> against the isolated Supabase stack. Run npm run test:ci, npm run lint, npm run typecheck and npm run test:e2e. The Playwright BDD journey uses separate browser contexts with mocked HTTP responses. The pgTAP suite checks the real PostgreSQL transaction and access rules.

1. Sign in as two accounts in separate browser contexts and make them friends. Host a room in the first context.
2. Open Invite friends and invite the second account. Verify Invited and Cancel. Cancel once, then resend.
3. On the second account's Home, decline the invite. Resend and select Join Room. Verify the second account enters the lobby and the host sees In room.
4. Repeat while the recipient owns another room. Verify Stay, then try again and finish the existing host succession or room-close flow.
5. Join with a third registered account by code. Verify Friend for the existing pair and send a quick request from a registered roster row. Verify Request sent. Repeat the UI checks in an Android development build.
