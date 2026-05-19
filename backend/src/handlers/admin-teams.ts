import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { isAdmin } from '../lib/auth';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const teamId = event.pathParameters?.teamId;

    if (method === 'OPTIONS') {
      return response.success({});
    }

    if (!isAdmin(event)) {
      return response.unauthorized('Admin access required');
    }

    // GET /admin/teams
    if (method === 'GET' && !teamId) {
      const teams = await db.listTeams();
      // Remove password hashes from response
      const safeTeams = teams.map(t => {
        const { passwordHash, ...safe } = t as Record<string, unknown>;
        return safe;
      });
      return response.success(safeTeams);
    }

    // GET /admin/teams/:teamId
    if (method === 'GET' && teamId) {
      const team = await db.getTeam(teamId) as Record<string, unknown> | undefined;
      if (!team) return response.notFound('Team not found');
      const { passwordHash, ...safe } = team;
      return response.success(safe);
    }

    // PUT /admin/teams/:teamId
    if (method === 'PUT' && teamId) {
      const body = JSON.parse(event.body || '{}');
      const updates: Record<string, unknown> = {};
      if (body.name) updates.name = body.name;
      if (body.company) updates.company = body.company;
      if (body.department !== undefined) updates.department = body.department;
      if (body.description !== undefined) updates.description = body.description;
      if (body.monthlySpendings !== undefined) updates.monthlySpendings = body.monthlySpendings;
      if (body.eventId !== undefined) updates.eventId = body.eventId;

      if (Object.keys(updates).length === 0) {
        return response.badRequest('No fields to update');
      }

      await db.updateTeam(teamId, updates);
      const team = await db.getTeam(teamId) as Record<string, unknown> | undefined;
      if (!team) return response.notFound('Team not found');
      const { passwordHash, ...safe } = team;
      return response.success(safe);
    }

    // DELETE /admin/teams/:teamId
    if (method === 'DELETE' && teamId) {
      // Delete all treasures for this team
      const treasures = await db.listTreasuresByTeam(teamId);
      for (const treasure of treasures) {
        await db.deleteTreasure(treasure.treasureId as string, teamId);
      }
      // Delete the team
      await db.deleteTeam(teamId);
      return response.success({ message: 'Team and all its treasures deleted' });
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
