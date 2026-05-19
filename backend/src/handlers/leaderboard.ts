import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { LeaderboardEntry } from '../lib/types';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;

    if (method === 'OPTIONS') {
      return response.success({});
    }

    const eventId = event.pathParameters?.eventId;
    if (!eventId) return response.badRequest('eventId is required');

    // GET /leaderboard/:eventId
    if (method === 'GET') {
      const treasures = await db.listTreasuresByEvent(eventId);

      // Group treasures by team
      const teamScores: Record<string, { totalPoints: number; treasureCount: number; teamId: string; savingsPercentages: number[] }> = {};

      for (const treasure of treasures) {
        const teamId = treasure.teamId as string;
        if (!teamScores[teamId]) {
          teamScores[teamId] = { totalPoints: 0, treasureCount: 0, teamId, savingsPercentages: [] };
        }
        teamScores[teamId].totalPoints += (treasure.points as number) || 0;
        teamScores[teamId].treasureCount += 1;
        teamScores[teamId].savingsPercentages.push((treasure.savingsPercentage as number) || 0);
      }

      // Fetch team details and build leaderboard
      const leaderboard: LeaderboardEntry[] = [];
      let totalEstimatedSavings = 0;

      for (const [teamId, scores] of Object.entries(teamScores)) {
        const team = await db.getTeam(teamId);
        if (team) {
          const monthlySpendings = (team.monthlySpendings as number) || 0;
          if (monthlySpendings > 0) {
            for (const pct of scores.savingsPercentages) {
              if (pct > 10) totalEstimatedSavings += monthlySpendings * 0.10;
              else if (pct >= 5) totalEstimatedSavings += monthlySpendings * 0.05;
              else if (pct >= 1) totalEstimatedSavings += monthlySpendings * 0.01;
            }
          }
          leaderboard.push({
            teamId,
            teamName: team.name as string,
            company: team.company as string,
            totalPoints: scores.totalPoints,
            treasureCount: scores.treasureCount,
          });
        }
      }

      // Sort by points descending
      leaderboard.sort((a, b) => b.totalPoints - a.totalPoints);

      return response.success({
        entries: leaderboard,
        totalEstimatedSavings: totalEstimatedSavings > 0 ? totalEstimatedSavings : undefined,
      });
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
