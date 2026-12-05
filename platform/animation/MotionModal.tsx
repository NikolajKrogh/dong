import React from "react";
import { Modal, type ModalProps } from "react-native";

import { useReducedMotion } from "./useReducedMotion";

export function MotionModal({ animationType, ...props }: ModalProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  return <Modal {...props} animationType={reduceMotion ? "none" : animationType} />;
}
