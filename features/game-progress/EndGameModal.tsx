import { isWideLayout as isWideViewport } from "../../styles/responsive";
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from "react-native";
import { useColors } from "../../styles/theme";
import { androidElevationFallback, hexWithAlpha } from "../../styles/shadows";
import { MotionModal } from "../../platform/animation/MotionModal";

/**
 * Props for the EndGameModal component.
 * @interface
 */
interface EndGameModalProps {
  /** Whether the modal is visible. */
  isVisible: boolean;
  /** Called when user cancels closing/end action. */
  onCancel: () => void;
  /** Called when user confirms ending the game. */
  onConfirm: () => void;
}

/**
 * Confirmation modal for ending the active game session.
 * @component
 * @param {EndGameModalProps} props Component props.
 * @returns {React.ReactElement | null} Modal element or null if hidden.
 * @description Presents a themed overlay with contextual text and two actions (Cancel / End Game). No side-effects; parent handles state persistence & history saving.
 */
const EndGameModal: React.FC<EndGameModalProps> = ({
  isVisible,
  onCancel,
  onConfirm,
}) => {
  const colors = useColors();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isWideLayout = isWideViewport(screenWidth);
  const modalStyles = React.useMemo(
    () => createStyles(colors, screenWidth, screenHeight, isWideLayout),
    [colors, isWideLayout, screenHeight, screenWidth],
  );

  return (
    // No SafeAreaView wrapper here. A Modal renders into its own root view, so an
    // outer wrapper contributes nothing to it -- but it is still a laid-out sibling
    // of the screen's content, and react-native-safe-area-context's SafeAreaView
    // applies real inset padding on Android (unlike react-native's, which is a bare
    // View there). That empty box was eating top+bottom insets of vertical space
    // from the game screen, clipping the match list and hiding the footer.
    <MotionModal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onCancel}
      statusBarTranslucent={true}
    >
      <TouchableOpacity
        style={modalStyles.overlayTouchable}
        activeOpacity={1}
        onPress={onCancel}
      >
        <View style={modalStyles.centeredView}>
          <View style={modalStyles.modalContainer}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
              style={{ width: "100%" }}
            >
              <Text style={modalStyles.modalTitle}>End Game</Text>
              <Text style={modalStyles.modalText}>
                Are you sure you want to end the current game? This finalizes
                the shared results for everyone in the room.
              </Text>
              <View style={modalStyles.modalButtons}>
                <TouchableOpacity
                  style={[modalStyles.button, modalStyles.buttonCancel]}
                  onPress={onCancel}
                >
                  <Text style={modalStyles.textStyle}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="EndGameConfirmButton"
                  style={[modalStyles.button, modalStyles.buttonConfirm]}
                  onPress={onConfirm}
                >
                  <Text style={modalStyles.textStyle}>End Game</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </MotionModal>
  );
};

const createStyles = (
  colors: ReturnType<typeof useColors>,
  screenWidth: number,
  screenHeight: number,
  isWideLayout: boolean,
) =>
  StyleSheet.create({
    overlayTouchable: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.backgroundModalOverlay,
    },
    centeredView: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 16,
    },
    modalContainer: {
      width: Math.min(
        screenWidth - 32,
        isWideLayout ? 520 : screenWidth * 0.85,
      ),
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      alignItems: "center",
      boxShadow: `0px 2px 4px ${hexWithAlpha(colors.black, 0.25)}`,
      ...androidElevationFallback(5),
      maxHeight: Math.min(screenHeight * 0.7, 420),
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "bold",
      marginBottom: 15,
      textAlign: "center",
      color: colors.textPrimary,
    },
    modalText: {
      marginBottom: 20,
      textAlign: "center",
      color: colors.textSecondary,
    },
    modalButtons: {
      flexDirection: isWideLayout ? "row" : "column",
      justifyContent: "space-around",
      width: "100%",
    },
    button: {
      borderRadius: 20,
      padding: 10,
      boxShadow: Platform.OS === "android" ? `0px 2px 4px ${hexWithAlpha(colors.black, 0.2)}` : undefined,
      ...androidElevationFallback(2),
      marginHorizontal: isWideLayout ? 5 : 0,
      marginTop: isWideLayout ? 0 : 8,
      minWidth: 120,
      width: isWideLayout ? undefined : "100%",
    },
    buttonCancel: {
      backgroundColor: colors.secondary,
    },
    buttonConfirm: {
      backgroundColor: colors.danger,
    },
    textStyle: {
      color: colors.white,
      fontWeight: "bold",
      textAlign: "center",
    },
  });

export default EndGameModal;
