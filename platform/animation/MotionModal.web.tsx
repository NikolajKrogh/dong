import React, { useState } from "react";
import { Modal, type ModalProps } from "react-native";

import { useReducedMotion } from "./useReducedMotion";

export function MotionModal({
  visible = true,
  animationType,
  ...props
}: ModalProps): React.JSX.Element {
  const preferredAnimation = useReducedMotion() ? "none" : animationType;
  const [transition, setTransition] = useState({ visible, animation: preferredAnimation });

  // Changing animationType during an RNW transition can cancel animationend
  // and strand its focus trap. Sample the preference on each visibility change.
  if (transition.visible !== visible) {
    setTransition({ visible, animation: preferredAnimation });
  }

  return <Modal {...props} visible={visible} animationType={transition.animation} />;
}
