import React from "react";
import { Platform } from "react-native";
import { GetProps, YStack, styled } from "tamagui";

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
    elevated: {
      false: {
        ...(Platform.OS === "web" ? { boxShadow: "none" } : { shadowOpacity: 0 }),
        elevation: 0,
      },
      true: {
        ...(Platform.OS === "web" ? { boxShadow: "0px 1px 2px rgba(0,0,0,0.2)" } : { shadowOpacity: 0.2 }),
        elevation: 3,
      },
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

type ShellCardProps = GetProps<typeof ShellCardFrame>;

export function ShellCard({ children, ...props }: ShellCardProps) {
  return <ShellCardFrame {...props}>{children}</ShellCardFrame>;
}
