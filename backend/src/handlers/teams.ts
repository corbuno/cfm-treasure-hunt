import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { hashPassword, verifyPassword, getTeamAuth } from '../lib/auth';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const path = event.resource;

    if (method === 'OPTIONS') {
      return response.success({});
    }

    // POST /teams/admin-login
    if (method === 'POST' && path.includes('/admin-login')) {
      const body = JSON.parse(event.body || '{}');
      const adminPassword = process.env.ADMIN_PASSWORD || 'cfm123';
      console.log('ADMIN LOGIN ATTEMPT - received password:', JSON.stringify(body.password), '- expected:', adminPassword, '- match:', body.password === adminPassword);
      if (!body.password || body.password !== adminPassword) {
        return response.unauthorized('Invalid admin password');
      }
      return response.success({ token: `admin:${adminPassword}`, role: 'admin' });
    }

    // POST /teams/register
    if (method === 'POST' && path.includes('/register')) {
      const body = JSON.parse(event.body || '{}');
      if (!body.username || !body.password || !body.name || !body.company) {
        return response.badRequest('username, password, name, and company are required');
      }

      const existing = await db.getTeamByUsername(body.username);
      if (existing) {
        return response.badRequest('Username already taken');
      }

      const team = {
        teamId: uuidv4(),
        company: body.company,
        department: body.department || '',
        name: body.name,
        description: body.description || '',
        monthlySpendings: body.monthlySpendings || 0,
        username: body.username,
        passwordHash: hashPassword(body.password),
        createdAt: new Date().toISOString(),
      };

      await db.createTeam(team);
      const { passwordHash, ...safeTeam } = team;
      return response.created({ ...safeTeam, token: `team:${team.teamId}` });
    }

    // POST /teams/login
    if (method === 'POST' && path.includes('/login')) {
      const body = JSON.parse(event.body || '{}');
      if (!body.username || !body.password) {
        return response.badRequest('username and password are required');
      }

      const team = await db.getTeamByUsername(body.username) as Record<string, unknown> | undefined;
      if (!team || !verifyPassword(body.password, team.passwordHash as string)) {
        return response.unauthorized('Invalid credentials');
      }

      const { passwordHash, ...safeTeam } = team;
      return response.success({ ...safeTeam, token: `team:${team.teamId}` });
    }

    // POST /teams/join-event
    if (method === 'POST' && path.includes('/join-event')) {
      const auth = getTeamAuth(event);
      if (!auth) return response.unauthorized();

      const body = JSON.parse(event.body || '{}');
      if (!body.eventId) return response.badRequest('eventId is required');

      const eventItem = await db.getEvent(body.eventId);
      if (!eventItem) return response.notFound('Event not found');

      await db.updateTeam(auth.teamId, { eventId: body.eventId });
      return response.success({ message: 'Joined event', eventId: body.eventId });
    }

    // GET /teams/me
    if (method === 'GET' && path.includes('/me')) {
      const auth = getTeamAuth(event);
      if (!auth) return response.unauthorized();

      const team = await db.getTeam(auth.teamId) as Record<string, unknown> | undefined;
      if (!team) return response.notFound('Team not found');

      const { passwordHash, ...safeTeam } = team;
      return response.success(safeTeam);
    }

    // PUT /teams/me
    if (method === 'PUT' && path.includes('/me')) {
      const auth = getTeamAuth(event);
      if (!auth) return response.unauthorized();

      const body = JSON.parse(event.body || '{}');
      const updates: Record<string, unknown> = {};
      if (body.name) updates.name = body.name;
      if (body.company) updates.company = body.company;
      if (body.department !== undefined) updates.department = body.department;
      if (body.description !== undefined) updates.description = body.description;
      if (body.monthlySpendings !== undefined) updates.monthlySpendings = body.monthlySpendings;

      if (Object.keys(updates).length === 0) {
        return response.badRequest('No fields to update');
      }

      await db.updateTeam(auth.teamId, updates);
      const team = await db.getTeam(auth.teamId) as Record<string, unknown> | undefined;
      if (!team) return response.notFound('Team not found');

      const { passwordHash, ...safeTeam } = team;
      return response.success(safeTeam);
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
