import React from "react";
import TestRenderer from "react-test-renderer";
import { actCreate } from "../../../test-utils/render";

const mockGetHardcodedTeamLogoOnly = jest.fn();
const mockGetTeamLogo = jest.fn();

jest.mock("react-native", () => ({
  Image: "Image",
  Platform: {
    OS: "web",
    select: (options: Record<string, unknown>) => options.web ?? options.default,
  },
  Text: "Text",
  View: "View",
  StyleSheet: {
    create: (styles: object) => styles,
  },
}));

jest.mock("../../../features/football-matches/teamLogos", () => ({
  getHardcodedTeamLogoOnly: mockGetHardcodedTeamLogoOnly,
  getTeamLogo: mockGetTeamLogo,
}));

jest.mock("../../../styles/theme", () => ({
  useColors: () => ({
    backgroundLight: "#f8f9fa",
    borderSubtle: "#e9ecef",
    textSecondary: "#333333",
  }),
}));

describe("HistoryTeamBadge", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHardcodedTeamLogoOnly.mockReturnValue(null);
    mockGetTeamLogo.mockResolvedValue(null);
  });

  it("shows initials when no hardcoded or cached logo is available", () => {
    const HistoryTeamBadge =
      require("../../../features/history/HistoryTeamBadge").default;

    const renderer = actCreate(
      React.createElement(HistoryTeamBadge, { teamName: "Manchester United" }),
    );

    expect(JSON.stringify(renderer.toJSON())).toContain("MU");
    expect(renderer.root.findByProps({ testID: "team-crest" }).props.style).toContainEqual({ width: 34, height: 34 });
  });

  it("replaces a failed cached logo with initials in the same badge size", async () => {
    mockGetTeamLogo.mockResolvedValue("https://example.test/logo.png");
    const HistoryTeamBadge =
      require("../../../features/history/HistoryTeamBadge").default;

    const renderer = actCreate(
      React.createElement(HistoryTeamBadge, { teamName: "Manchester United" }),
    );
    await TestRenderer.act(async () => {
      await Promise.resolve();
    });

    const badgeView = renderer.root.findByProps({ testID: "team-crest" });
    const badgeStyle = badgeView.props.style;
    const image = renderer.root.findByType("Image" as React.ElementType);
    TestRenderer.act(() => image.props.onError());

    expect(JSON.stringify(renderer.toJSON())).toContain("MU");
    expect(renderer.root.findByProps({ testID: "team-crest" }).props.style).toEqual(badgeStyle);
  });

  it("tries a new provider crest after the previous URL failed", () => {
    const HistoryTeamBadge = require("../../../features/history/HistoryTeamBadge").default;
    const renderBadge = (logoUrl: string) => React.createElement(HistoryTeamBadge, {
      teamName: "Club Atlético Independiente",
      team: { name: "Club Atlético Independiente", shortName: null, sourceTeamId: null, logoUrl },
    });
    const renderer = actCreate(renderBadge("https://example.test/failed.png"));
    TestRenderer.act(() => renderer.root.findByType("Image" as React.ElementType).props.onError());
    expect(renderer.root.findByProps({ testID: "team-crest-fallback" })).toBeDefined();
    TestRenderer.act(() => renderer.update(renderBadge("https://example.test/replacement.png")));
    expect(renderer.root.findByType("Image" as React.ElementType).props.source).toEqual({
      uri: "https://example.test/replacement.png",
    });
  });
});
