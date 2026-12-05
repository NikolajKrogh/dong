import React from "react";
import { act } from "react-test-renderer";
import { actCreate } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import GoalNotificationScreen from "../../../features/game-progress/GoalNotificationScreen";
import {
  GoalNotificationRequestError, invokeGoalNotification, readNotificationIdentity,
} from "../../../features/game-progress/goalNotificationClient";

const mockRouter = { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn() };
const mockDeliveryId = "00000000-0000-4000-8000-000000000001";

jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ deliveryId: mockDeliveryId }),
}));
jest.mock("../../../components/ui", () => ({ ShellActionButton: "Action", ShellScreen: "Screen" }));
jest.mock("../../../platform/navigation/useNavigationReady", () => ({ useNavigationReady: () => true }));
jest.mock("../../../store/gameStore", () => ({
  useGameStore: { persist: { onFinishHydration: () => () => {}, hasHydrated: () => true } },
}));
jest.mock("../../../features/game-progress/goalNotificationClient", () => ({
  ...jest.requireActual("../../../features/game-progress/goalNotificationClient"),
  invokeGoalNotification: jest.fn(),
  readNotificationIdentity: jest.fn(),
}));

const identity = { owner: "fixture", proof: { kind: "solo" as const, grantToken: "fixture" } };
const invoke = jest.mocked(invokeGoalNotification);
const readIdentity = jest.mocked(readNotificationIdentity);
let tree: ReturnType<typeof actCreate>;

async function render() {
  tree = actCreate(<TamaguiTestProvider><GoalNotificationScreen /></TamaguiTestProvider>);
  await act(async () => {});
}

function actions() {
  return tree.root.findAllByType("Action" as React.ElementType);
}

beforeEach(() => {
  jest.resetAllMocks();
  readIdentity.mockResolvedValue(identity);
});
afterEach(() => { act(() => tree?.unmount()); });

it("retries a temporary service failure and opens the game when the retry succeeds", async () => {
  invoke.mockRejectedValueOnce(new GoalNotificationRequestError("unavailable", 503));
  invoke.mockResolvedValueOnce({ status: "active" });
  await render();
  expect(actions().map(action => action.props.label)).toEqual(["Retry", "Back to DONG"]);
  await act(async () => { actions()[0].props.onPress(); });
  expect(invoke).toHaveBeenCalledTimes(2);
  expect(mockRouter.replace).toHaveBeenCalledWith("/gameProgress");
});

it("sends an expired alert opened directly back Home", async () => {
  invoke.mockResolvedValue({ status: "unavailable" });
  await render();
  expect(actions().map(action => action.props.label)).toEqual(["Back to DONG"]);
  act(() => actions()[0].props.onPress());
  expect(mockRouter.replace).toHaveBeenCalledWith("/");
});

it("returns to the existing caller after access is rejected", async () => {
  mockRouter.canGoBack.mockReturnValue(true);
  invoke.mockRejectedValue(new GoalNotificationRequestError("unavailable", 401));
  await render();
  expect(actions().map(action => action.props.label)).toEqual(["Back to DONG"]);
  act(() => actions()[0].props.onPress());
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});
