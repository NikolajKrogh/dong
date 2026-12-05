import React from "react";
import { act } from "react-test-renderer";
import { actCreate } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import HistoryHeader from "../../../features/history/HistoryHeader";

it.each([true, false])("preserves History actions with showSortButton=%s", (showSortButton) => {
  const onBack = jest.fn();
  const onOpenSortModal = jest.fn();
  const renderer = actCreate(
    <TamaguiTestProvider>
      <HistoryHeader
        title="Game History"
        onBack={onBack}
        showSortButton={showSortButton}
        sortDirection="desc"
        onOpenSortModal={onOpenSortModal}
      />
    </TamaguiTestProvider>,
  );
  const back = renderer.root.findAllByProps({ testID: "HistoryHeaderBackButton" })[0];
  const sort = renderer.root.findAllByProps({ testID: "HistoryHeaderSortButton" });

  act(() => back.props.onPress());
  expect(onBack).toHaveBeenCalledTimes(1);

  if (showSortButton) {
    act(() => sort[0].props.onPress());
    expect(onOpenSortModal).toHaveBeenCalledTimes(1);
  } else {
    expect(sort).toHaveLength(0);
  }
  act(() => renderer.unmount());
});
