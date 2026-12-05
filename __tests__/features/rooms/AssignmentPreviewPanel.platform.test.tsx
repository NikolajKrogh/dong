import React from "react";
import TestRenderer from "react-test-renderer";
import { Text } from "react-native";
import { Checkbox } from "tamagui";
import { actCreate } from "../../../test-utils/render";
import { AssignmentPreviewPanel } from "../../../features/rooms/AssignmentPreviewPanel";
import { AssignmentRequestStatus } from "../../../features/rooms/AssignmentRequestStatus";
import type { AssignmentPreview } from "../../../features/rooms/roomAssignments";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
jest.mock("../../../components/ui", () => ({ ShellActionButton: "ShellActionButton" }));

const participants = ["Alice", "Bob", "Charlie"].map(id => ({ id, displayName: id, membershipType: "registered" as const,
  sessionRole: "member" as const, currentDrinkTotal: 0 }));
const preview: AssignmentPreview = { assignments: { Alice: ["one"], Bob: ["one"] },
  targetsByParticipantId: { Alice: 1, Bob: 1 }, sharingPolicy: "relaxed", requiresSharingConsent: true, expiresAt: "2099-01-01",
  quality: { quality: "best_effort", summaryComplete: false, totalDeviation: null, exactPreferenceAchieved: null, reason: "time_limit" } };
function render() {
  const onCommit = jest.fn();
  const tree = actCreate(<TamaguiTestProvider><AssignmentPreviewPanel preview={preview} participants={participants}
    matches={[{ id: "one", homeTeam: "Home", awayTeam: "Away" }]} isBusy={false} commitBusy={false} onReview={() => {}} onCommit={onCommit} actionLabel="Start" /></TamaguiTestProvider>);
  return { tree, onCommit };
}
function renderedText(tree: TestRenderer.ReactTestRenderer): string {
  return tree.root.findAllByType(Text).map(node => [node.props.children].flat().join("")).join(" ");
}
it("requires consent and resets it when the reviewed preview changes", () => {
  const { tree, onCommit } = render();
  expect(tree.root.findByProps({ label: "Start" }).props.disabled).toBe(true);
  const consent = tree.root.findByType(Checkbox);
  expect(consent.props.checked).toBe(false);
  TestRenderer.act(() => consent.props.onCheckedChange(true));
  expect(consent.props.checked).toBe(true);
  expect(tree.root.findByProps({ label: "Start" }).props.disabled).toBe(false);
  TestRenderer.act(() => tree.root.findByProps({ label: "Start" }).props.onPress());
  expect(onCommit).toHaveBeenCalledWith(true);
  TestRenderer.act(() => tree.update(<TamaguiTestProvider><AssignmentPreviewPanel preview={{ ...preview, expiresAt: "2099-02-01" }} participants={participants}
    matches={[]} isBusy={false} commitBusy={false} onReview={() => {}} onCommit={onCommit} actionLabel="Start" /></TamaguiTestProvider>));
  expect(tree.root.findByProps({ label: "Start" }).props.disabled).toBe(true);
});
it("shows proposed matches, incomplete quality, and on-demand pair overlap", () => {
  const { tree } = render();
  const aliceDisclosure = tree.root.findByProps({ label: "Alice: 1/1 additional matches" });
  expect(aliceDisclosure.props.accessibilityState.expanded).toBe(false);
  TestRenderer.act(() => aliceDisclosure.props.onPress());
  expect(aliceDisclosure.props.accessibilityState.expanded).toBe(true);
  expect(renderedText(tree)).toContain("Home vs Away");
  expect(renderedText(tree)).toContain("sharing summary incomplete");
  TestRenderer.act(() => tree.root.findByProps({ label: "Alice" }).props.onPress());
  TestRenderer.act(() => tree.root.findByProps({ label: "Bob" }).props.onPress());
  expect(renderedText(tree)).toContain("Alice and Bob share 1 additional matches.");
  TestRenderer.act(() => tree.root.findByProps({ label: "Charlie" }).props.onPress());
  expect(tree.root.findByProps({ label: "Alice" }).props["aria-pressed"]).toBe(false);
  expect(tree.root.findByProps({ label: "Bob" }).props["aria-pressed"]).toBe(true);
  expect(tree.root.findByProps({ label: "Charlie" }).props["aria-pressed"]).toBe(true);
  expect(renderedText(tree)).toContain("Bob and Charlie share 0 additional matches.");
});

it("keeps the preview label stable and the retained commit available during recovery", () => {
  const onCommit = jest.fn();
  const tree = actCreate(<TamaguiTestProvider><AssignmentPreviewPanel
    preview={{ ...preview, requiresSharingConsent: false }} participants={participants}
    matches={[]} isBusy commitBusy={false} onReview={() => {}} onCommit={onCommit} actionLabel="Save these assignments"
    status={<AssignmentRequestStatus error="Retry to recover the same request." intent="save" />}
  /></TamaguiTestProvider>);
  expect(tree.root.findByProps({ label: "Preview assignments" }).props.disabled).toBe(true);
  expect(renderedText(tree)).toContain("Retry to recover the same request.");
  const save = tree.root.findByProps({ label: "Save these assignments" });
  expect(save.props.disabled).toBe(false);
  TestRenderer.act(() => save.props.onPress());
  expect(onCommit).toHaveBeenCalledWith(false);
});
