import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { LeaderboardEntry } from '../lib/types';
import { isAdmin } from '../lib/auth';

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
      const includeTreasures = event.queryStringParameters?.treasures === 'true' && isAdmin(event);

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
      const teamNames: Record<string, string> = {};
      const teamSpendings: Record<string, number> = {};
      let totalEstimatedSavings = 0;

      for (const [teamId, scores] of Object.entries(teamScores)) {
        const team = await db.getTeam(teamId);
        if (team) {
          const monthlySpendings = (team.monthlySpendings as number) || 0;
          teamSpendings[teamId] = monthlySpendings;
          if (monthlySpendings > 0) {
            for (const pct of scores.savingsPercentages) {
              if (pct > 10) totalEstimatedSavings += monthlySpendings * 0.10;
              else if (pct >= 5) totalEstimatedSavings += monthlySpendings * 0.05;
              else if (pct >= 1) totalEstimatedSavings += monthlySpendings * 0.01;
            }
          }
          teamNames[teamId] = team.name as string;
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

      const result: Record<string, unknown> = {
        entries: leaderboard,
        totalEstimatedSavings: totalEstimatedSavings > 0 ? totalEstimatedSavings : undefined,
      };

      // Include full treasure list for admin
      if (includeTreasures) {
        result.treasures = treasures.map(t => {
          const teamId = t.teamId as string;
          const monthlySpendings = teamSpendings[teamId] || 0;
          const pct = (t.savingsPercentage as number) || 0;
          let estimatedSavings = 0;
          if (monthlySpendings > 0) {
            if (pct > 10) estimatedSavings = monthlySpendings * 0.10;
            else if (pct >= 5) estimatedSavings = monthlySpendings * 0.05;
            else if (pct >= 1) estimatedSavings = monthlySpendings * 0.01;
          }
          return {
            ...t,
            teamName: teamNames[teamId] || 'Unknown',
            estimatedSavings: estimatedSavings > 0 ? Math.round(estimatedSavings) : undefined,
          };
        });
      }

      return response.success(result);
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
