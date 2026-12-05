import React from "react";
import { TaskPageHeader } from "../../components/ui/TaskPageHeader";

type PreferencesHeaderProps = {
  title: string;
  onBack: () => void;
};

export default function PreferencesHeader({ title, onBack }: PreferencesHeaderProps): React.JSX.Element {
  return <TaskPageHeader title={title} onBack={onBack} />;
}
