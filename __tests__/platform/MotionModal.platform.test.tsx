import React from "react";
import { Modal } from "react-native";
import { act } from "react-test-renderer";

import { MotionModal } from "../../platform/animation/MotionModal";
import { actCreate } from "../../test-utils/render";

jest.mock("../../platform/animation/useReducedMotion", () =>
  jest.requireActual("../../platform/animation/useReducedMotion.native.ts"));

const mockRemove = jest.fn();
const mockNativeRead = jest.fn();
let mockSettingChanged: ((reduced: boolean) => void) | undefined;

jest.mock("react-native", () => ({
  Modal: "Modal",
  AccessibilityInfo: {
    isReduceMotionEnabled: () => mockNativeRead(),
    addEventListener: (_event: string, listener: (reduced: boolean) => void) => {
      mockSettingChanged = listener;
      return { remove: mockRemove };
    },
  },
}));

it("follows native reduced motion without replacing the modal callbacks", async () => {
  mockNativeRead.mockResolvedValue(false);
  const onShow = jest.fn();
  const onDismiss = jest.fn();
  const onRequestClose = jest.fn();
  const tree = actCreate(
    <MotionModal animationType="slide" visible onShow={onShow} onDismiss={onDismiss} onRequestClose={onRequestClose} />,
  );
  const modal = () => tree.root.findByType(Modal).props;
  expect(modal().animationType).toBe("none");
  await act(async () => {});
  expect(modal().animationType).toBe("slide");
  act(() => mockSettingChanged?.(true));
  expect(modal()).toMatchObject({
    animationType: "none",
    visible: true,
    onShow,
    onDismiss,
    onRequestClose,
  });
  act(() => mockSettingChanged?.(false));
  expect(modal().animationType).toBe("slide");
  act(() => tree.unmount());
  expect(mockRemove).toHaveBeenCalledTimes(1);
});
