import React from "react";
import { Platform, StyleSheet } from "react-native";
import { darkTheme, lightTheme } from "../../../styles/tamaguiThemes";
import { actCreate } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import { ShellCard } from "../../../components/ui/ShellCard";

describe("ShellCard primitive", () => {
  it.each([
    { name: "default", props: {}, theme: "light" },
    { name: "elevated", props: { elevated: true }, theme: "light" },
    { name: "compact", props: { compact: true }, theme: "light" },
    { name: "dark theme", props: {}, theme: "dark" },
  ] as const)("keeps its content in the $name card", ({ props, theme }) => {
    const tree = actCreate(
      <TamaguiTestProvider theme={theme}>
        <ShellCard {...props}><span>Card content</span></ShellCard>
      </TamaguiTestProvider>,
    );
    expect(tree.root.findAllByType("span").some(node => node.props.children === "Card content")).toBe(true);
  });

  it.each(["light", "dark"] as const)("resolves surface depth and colors in the %s theme", theme => {
    const palette = theme === "light" ? lightTheme : darkTheme;
    const isWeb = Platform.OS === "web";
    const surface = isWeb ? "var(--surface)" : palette.surface;
    const border = isWeb ? "var(--borderColor)" : palette.borderColor;
    const tree = actCreate(
      <TamaguiTestProvider theme={theme}>
        <ShellCard disableClassName testID="default" />
        <ShellCard disableClassName testID="flat" variant="flat" />
        <ShellCard disableClassName testID="outlined" variant="outlined" />
        <ShellCard disableClassName testID="raised" variant="raised" />
        <ShellCard disableClassName testID="legacy-raised" elevated />
        <ShellCard disableClassName testID="legacy-outlined" elevated={false} />
        <ShellCard disableClassName testID="selected" variant="raised" borderColor="red" borderWidth={2} />
      </TamaguiTestProvider>,
    );
    const styleFor = (testID: string) => {
      const card = tree.root.findAll(node => typeof node.type === "string" &&
        (node.props.testID ?? node.props["data-testid"]) === testID)[0];
      return StyleSheet.flatten(card.props.style);
    };

    const outlineWidth = isWeb ? "1px" : 1;
    const noDepth = isWeb ? { boxShadow: "none" } : { shadowRadius: 0 };
    expect(styleFor("default")).toMatchObject({ backgroundColor: surface, borderTopWidth: outlineWidth });
    expect(styleFor("flat")).toMatchObject({ backgroundColor: "transparent", borderTopWidth: isWeb ? "0px" : 0, ...noDepth });
    expect(styleFor("outlined")).toMatchObject({
      backgroundColor: surface, borderTopColor: border, borderTopWidth: outlineWidth, ...noDepth,
    });
    expect(styleFor("raised")).toMatchObject({ backgroundColor: surface, borderTopWidth: outlineWidth });
    const depthProperty = isWeb ? "boxShadow" : "shadowRadius";
    expect(styleFor("raised")[depthProperty]).toBeDefined();
    expect(styleFor("raised")[depthProperty]).not.toEqual(styleFor("default")[depthProperty]);
    expect(styleFor("legacy-raised")).toEqual(styleFor("raised"));
    expect(styleFor("legacy-outlined")).toEqual(styleFor("outlined"));
    expect(styleFor("selected")).toMatchObject({
      borderTopColor: "red",
      borderTopWidth: isWeb ? "2px" : 2,
      [depthProperty]: styleFor("raised")[depthProperty],
    });
  });
});
