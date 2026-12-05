import React from "react";
import { act } from "react-test-renderer";
import { actCreate } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import PreferencesHeader from "../../../features/preferences/PreferencesHeader";

it("names the Back command and exposes the visible Settings heading", () => {
  const onBack = jest.fn();
  const tree = actCreate(
    <TamaguiTestProvider>
      <PreferencesHeader title="Settings" onBack={onBack} />
    </TamaguiTestProvider>,
  );
  const button = tree.root.findAllByProps({ accessibilityRole: "button", accessibilityLabel: "Back" })[0];
  act(() => button.props.onPress());
  expect(onBack).toHaveBeenCalledTimes(1);
  expect(tree.root.findAllByProps({ accessibilityRole: "header", children: "Settings" }).length).toBeGreaterThan(0);
  act(() => tree.unmount());
});
