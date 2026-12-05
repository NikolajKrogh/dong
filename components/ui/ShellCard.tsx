import React from "react";
import { Platform } from "react-native";
import { GetProps, YStack, styled } from "tamagui";

const noDepth = {
  ...(Platform.OS === "web" ? { boxShadow: "none" } : { shadowOpacity: 0 }),
  elevation: 0,
} as const;

const raisedDepth = {
  ...(Platform.OS === "web" ? { boxShadow: "0px 1px 2px rgba(0,0,0,0.2)" } : { shadowOpacity: 0.2 }),
  elevation: 3,
} as const;

const ShellCardFrame = styled(YStack, {
  backgroundColor: "$surface",
  borderRadius: "$3",
  padding: "$4",
  width: "100%",
  minWidth: 0,
  borderWidth: 1,
  borderColor: "$borderColor",
  ...(Platform.OS === "web" ? { boxShadow: "0px 1px 2px rgba(0,0,0,0.1)" } : {
    shadowColor: "$borderColor",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  }),
  elevation: 2,

  variants: {
    variant: {
      flat: {
        ...noDepth,
        backgroundColor: "transparent",
        borderWidth: 0,
      },
      outlined: noDepth,
      raised: raisedDepth,
    },
    compact: {
      true: {
        padding: "$3",
      },
    },
    widthMode: {
      content: {
        maxWidth: 720,
        alignSelf: "center",
      },
      wide: {
        maxWidth: 960,
        alignSelf: "center",
      },
    },
  } as const,
});

type ShellCardProps = GetProps<typeof ShellCardFrame> & {
  /** Existing callers can keep using elevated. An explicit variant takes precedence. */
  elevated?: boolean;
};

export function ShellCard({ variant, elevated, ...props }: ShellCardProps): React.JSX.Element {
  const legacyVariant = elevated === undefined ? undefined : elevated ? "raised" : "outlined";
  return <ShellCardFrame variant={variant ?? legacyVariant} {...props} />;
}
