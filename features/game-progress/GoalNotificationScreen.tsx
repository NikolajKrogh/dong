import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, YStack } from "tamagui";
import { ShellActionButton, ShellScreen } from "../../components/ui";
import { useNavigationReady } from "../../platform/navigation/useNavigationReady";
import { useGameStore } from "../../store/gameStore";
import { GoalNotificationRequestError, invokeGoalNotification, readNotificationIdentity } from "./goalNotificationClient";

const deliveryIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const subscribeHydration = useGameStore.persist.onFinishHydration;

type Failure = "unavailable" | "retry";

async function resolveGoalLink(deliveryId: string | undefined): Promise<"active" | Failure> {
  if (typeof deliveryId !== "string" || !deliveryIdPattern.test(deliveryId)) return "unavailable";
  try {
    const identity = await readNotificationIdentity();
    if (!identity) return "unavailable";
    const outcome = await invokeGoalNotification<{ status: string }>({
      operation: "resolve", deliveryId, proof: identity.proof,
    }, identity.bearer);
    if (outcome.status === "unavailable") return "unavailable";
    if (outcome.status !== "active") return "retry";
    const latest = await readNotificationIdentity();
    return latest?.owner === identity.owner && JSON.stringify(latest.proof) === JSON.stringify(identity.proof)
      ? "active"
      : "unavailable";
  } catch (error) {
    return error instanceof GoalNotificationRequestError && [400, 401, 403].includes(error.status)
      ? "unavailable"
      : "retry";
  }
}

export default function GoalNotificationScreen() {
  const router = useRouter();
  const { deliveryId } = useLocalSearchParams<{ deliveryId?: string }>();
  const [failure, setFailure] = useState<{ deliveryId: string | undefined; reason: Failure }>();
  const [attempt, setAttempt] = useState(0);
  const ready = useNavigationReady();
  const hydrated = useSyncExternalStore(subscribeHydration, useGameStore.persist.hasHydrated, () => false);

  useEffect(() => {
    if (!ready || !hydrated) return;
    let isCurrent = true;

    void resolveGoalLink(deliveryId).then(outcome => {
      if (!isCurrent) return;
      if (outcome === "active") router.replace("/gameProgress");
      else setFailure({ deliveryId, reason: outcome });
    });
    return () => { isCurrent = false; };
  }, [attempt, deliveryId, hydrated, ready, router]);

  const reason = failure?.deliveryId === deliveryId ? failure?.reason : undefined;
  const message = reason === "unavailable" ? "This alert’s game is no longer available."
    : reason === "retry" ? "Could not open this goal alert."
    : "Opening game…";

  return (
    <ShellScreen centerContent>
      <YStack padding="$4" gap="$3">
        <Text role="status" color="$color">
          {message}
        </Text>
        {reason === "retry" ? <ShellActionButton label="Retry" onPress={() => {
          setFailure(undefined);
          setAttempt(previous => previous + 1);
        }} /> : null}
        {reason ? <ShellActionButton variant={reason === "retry" ? "surface" : "primary"} label="Back to DONG" onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }} /> : null}
      </YStack>
    </ShellScreen>
  );
}
