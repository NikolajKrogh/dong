import { TeamCrest } from "../football-matches/TeamBadge";
import type { SavedMatchTeam } from "../../types/footballMatch";

interface HistoryTeamBadgeProps {
  teamName: string;
  team?: SavedMatchTeam;
  size?: number;
}

export default function HistoryTeamBadge({ teamName, team, size = 34 }: HistoryTeamBadgeProps) {
  return <TeamCrest teamName={teamName} team={team} size={size} />;
}
