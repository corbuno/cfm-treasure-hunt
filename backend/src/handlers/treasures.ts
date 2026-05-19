import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { getTeamAuth } from '../lib/auth';
import { calculatePoints } from '../lib/scoring';
import { Metal } from '../lib/types';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const treasureId = event.pathParameters?.treasureId;

    if (method === 'OPTIONS') {
      return response.success({});
    }

    const auth = getTeamAuth(event);
    if (!auth) return response.unauthorized();

    // GET /treasures (list team's treasures)
    if (method === 'GET' && !treasureId) {
      const treasures = await db.listTreasuresByTeam(auth.teamId);
      return response.success(treasures);
    }

    // GET /treasures/:treasureId
    if (method === 'GET' && treasureId) {
      const treasure = await db.getTreasure(treasureId, auth.teamId);
      if (!treasure) return response.notFound('Treasure not found');
      return response.success(treasure);
    }

    // POST /treasures
    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      if (!body.name || !body.metal || !body.eventId) {
        return response.badRequest('name, metal, and eventId are required');
      }

      const validMetals: Metal[] = ['bronze', 'silver', 'gold'];
      if (!validMetals.includes(body.metal)) {
        return response.badRequest('metal must be bronze, silver, or gold');
      }

      const points = calculatePoints(
        body.metal,
        body.monthlySavings || 0,
        body.savingsPercentage || 0,
        body.immediateImplementation || false,
        body.ongoingGovernance || false
      );

      const treasure = {
        treasureId: uuidv4(),
        eventId: body.eventId,
        teamId: auth.teamId,
        name: body.name,
        description: body.description || '',
        metal: body.metal,
        monthlySavings: body.monthlySavings || 0,
        savingsPercentage: body.savingsPercentage || 0,
        immediateImplementation: body.immediateImplementation || false,
        ongoingGovernance: body.ongoingGovernance || false,
        consoleLink: body.consoleLink || '',
        cfmTipsLink: body.cfmTipsLink || '',
        points,
        createdAt: new Date().toISOString(),
      };

      await db.createTreasure(treasure);
      return response.created(treasure);
    }

    // PUT /treasures/:treasureId
    if (method === 'PUT' && treasureId) {
      const existing = await db.getTreasure(treasureId, auth.teamId);
      if (!existing) return response.notFound('Treasure not found');

      const body = JSON.parse(event.body || '{}');
      const metal = body.metal || existing.metal;
      const monthlySavings = body.monthlySavings ?? existing.monthlySavings;
      const savingsPercentage = body.savingsPercentage ?? existing.savingsPercentage;
      const immediateImplementation = body.immediateImplementation ?? existing.immediateImplementation;
      const ongoingGovernance = body.ongoingGovernance ?? existing.ongoingGovernance;

      const points = calculatePoints(metal, monthlySavings, savingsPercentage, immediateImplementation, ongoingGovernance);

      const updates: Record<string, unknown> = {};
      if (body.name) updates.name = body.name;
      if (body.description !== undefined) updates.description = body.description;
      if (body.metal) updates.metal = body.metal;
      if (body.monthlySavings !== undefined) updates.monthlySavings = body.monthlySavings;
      if (body.savingsPercentage !== undefined) updates.savingsPercentage = body.savingsPercentage;
      if (body.immediateImplementation !== undefined) updates.immediateImplementation = body.immediateImplementation;
      if (body.ongoingGovernance !== undefined) updates.ongoingGovernance = body.ongoingGovernance;
      if (body.consoleLink !== undefined) updates.consoleLink = body.consoleLink;
      if (body.cfmTipsLink !== undefined) updates.cfmTipsLink = body.cfmTipsLink;
      updates.points = points;

      await db.updateTreasure(treasureId, auth.teamId, updates);
      return response.success({ ...existing, ...updates });
    }

    // DELETE /treasures/:treasureId
    if (method === 'DELETE' && treasureId) {
      const existing = await db.getTreasure(treasureId, auth.teamId);
      if (!existing) return response.notFound('Treasure not found');

      await db.deleteTreasure(treasureId, auth.teamId);
      return response.success({ message: 'Treasure deleted' });
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
