import { useRouter } from "expo-router";
import React from "react";
import { TaskPageHeader } from "../../components/ui/TaskPageHeader";

export default function AuthHeader({
  title = "Sign in or create account",
}: { title?: string }): React.JSX.Element {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return <TaskPageHeader title={title} onBack={handleBack} />;
}
