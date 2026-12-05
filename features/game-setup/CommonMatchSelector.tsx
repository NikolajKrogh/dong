import { teamLogoDetails } from "../football-matches/teamLogoDetails";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { isWideLayout as isWideViewport } from "../../styles/responsive";
import createSetupGameStyles from "./setupGameStyles";
import { useColors } from "../../styles/theme";
import { Match } from "../../store/gameStore";
import { TeamBadge } from "../football-matches/TeamBadge";
import { MotionModal } from "../../platform/animation/MotionModal";

/**
 * Props for common match selector.
 * @description Supplies match list plus currently selected common match ID and a selection callback.
 * @property matches Array of all configured matches available for selection.
 * @property selectedCommonMatch ID of the match currently marked as common, or null if none selected.
 * @property handleSelectCommonMatch Callback invoked with a match ID when user selects/changes the common match.
 */
interface CommonMatchSelectorProps {
  matches: Match[];
  readOnly?: boolean;
  selectedCommonMatch: string | null;
  handleSelectCommonMatch: (matchId: string) => void;
}

/**
 * Common match selector.
 * @description Lets user pick a single shared (all players) match; includes info modal when needed.
 * @param {CommonMatchSelectorProps} props Component props.
 * @returns {React.ReactElement} Component element.
 */
const CommonMatchSelector: React.FC<CommonMatchSelectorProps> = ({
  matches,
  readOnly = false,
  selectedCommonMatch,
  handleSelectCommonMatch,
}) => {
  const { width } = useWindowDimensions();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const colors = useColors();
  const styles = React.useMemo(() => createSetupGameStyles(colors), [colors]);
  const isWideLayout = isWideViewport(width);

  /** Toggle info modal visibility. */
  const toggleModal = () => {
    setIsModalVisible(!isModalVisible);
  };

  /** Informational copy for concept explanation. */
  const commonMatchInfo =
    "The common match is the game that's shown on TV and applies to all participants in the game. Regardless of which other matches players choose individually, everyone must drink one beer when a goal is scored in the common match.";

  return (
    <View style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Select Common Match</Text>
        <TouchableOpacity onPress={toggleModal}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Info Modal - Using same style as AssignmentSection */}
      <MotionModal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={toggleModal}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalText}>{commonMatchInfo}</Text>
            <TouchableOpacity
              style={[styles.button, styles.buttonCancel]}
              onPress={toggleModal}
            >
              <Text style={styles.textStyle}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </MotionModal>

      {matches.length === 0 ? (
        <View style={styles.emptyListContainer}>
          <Ionicons
            name="football-outline"
            size={48}
            color={colors.textMuted}
          />
          <Text style={styles.emptyListTitleText}>No matches available</Text>
          <Text style={styles.emptyListSubtitleText}>
            Return to the previous step to add some matches first.
          </Text>
        </View>
      ) : (
        <View
          testID="CommonMatchList"
          style={[
            styles.commonMatchList,
            isWideLayout && styles.commonMatchListWide,
          ]}
        >
          {matches.map((item) => {
            const isSelected = selectedCommonMatch === item.id;

            return (
              <View
                key={item.id}
                testID="CommonMatchCard"
                style={[
                  styles.matchItemWrapper,
                  isWideLayout && styles.commonMatchCardWide,
                ]}
              >
                <TouchableOpacity
                  testID={`common-match-option-${item.id}`}
                  disabled={readOnly}
                  accessibilityState={{ disabled: readOnly }}
                  onPress={() => handleSelectCommonMatch(item.id)}
                  activeOpacity={0.6}
                  style={[
                    styles.matchCard,
                    isSelected && styles.selectedMatchCard,
                  ]}
                >
                  <LinearGradient
                    colors={[
                      isSelected ? colors.primaryLight : colors.primaryLighter,
                      colors.surface,
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.matchCardGradient}
                  >
                    {/* Teams container */}
                    <View style={styles.matchTeamsContainer}>
                      {/* Home team column */}
                      <View style={styles.matchTeamColumn}>
                        <View style={styles.logoContainer}>
                          <TeamBadge teamName={item.homeTeam} team={teamLogoDetails(item.catalogSnapshot?.homeTeam, item.homeTeamDetails)} style={styles.teamLogo} />
                        </View>
                        <Text
                          style={styles.teamName}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {item.homeTeam}
                        </Text>
                      </View>

                      {/* VS column */}
                      <View style={styles.vsDivider}>
                        <Text style={styles.vsText}>VS</Text>
                      </View>

                      {/* Away team column */}
                      <View style={styles.matchTeamColumn}>
                        <View style={styles.logoContainer}>
                          <TeamBadge teamName={item.awayTeam} team={teamLogoDetails(item.catalogSnapshot?.awayTeam, item.awayTeamDetails)} style={styles.teamLogo} />
                        </View>
                        <Text
                          style={styles.teamName}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {item.awayTeam}
                        </Text>
                      </View>
                    </View>

                    {/* Selection indicator */}
                    {isSelected && (
                      <View style={styles.selectedRibbon}>
                        <Text style={styles.selectedRibbonText}>COMMON</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

export default CommonMatchSelector;
