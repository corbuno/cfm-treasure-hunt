import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import * as db from '../lib/dynamo';
import * as response from '../lib/response';
import { isAdmin } from '../lib/auth';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const eventId = event.pathParameters?.eventId;

    if (method === 'OPTIONS') {
      return response.success({});
    }

    // GET /events
    if (method === 'GET' && !eventId) {
      const events = await db.listEvents();
      return response.success(events);
    }

    // GET /events/:eventId
    if (method === 'GET' && eventId) {
      const item = await db.getEvent(eventId);
      if (!item) return response.notFound('Event not found');
      return response.success(item);
    }

    // Admin-only operations
    if (!isAdmin(event)) {
      const headers = event.headers || {};
      const authHeader = headers['Authorization'] || headers['authorization'] || '';
      console.log('AUTH FAILED - authHeader:', authHeader, '- expected token: admin:' + process.env.ADMIN_PASSWORD);
      return response.unauthorized('Admin access required');
    }

    // POST /events
    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      if (!body.name) return response.badRequest('Name is required');

      const newEvent = {
        eventId: uuidv4(),
        name: body.name,
        description: body.description || '',
        date: body.date || '',
        status: 'active',
        createdAt: new Date().toISOString(),
      };

      await db.createEvent(newEvent);
      return response.created(newEvent);
    }

    // PUT /events/:eventId
    if (method === 'PUT' && eventId) {
      const body = JSON.parse(event.body || '{}');
      const existing = await db.getEvent(eventId);
      if (!existing) return response.notFound('Event not found');

      const updates: Record<string, unknown> = {};
      if (body.name) updates.name = body.name;
      if (body.description !== undefined) updates.description = body.description;
      if (body.date !== undefined) updates.date = body.date;
      if (body.status) updates.status = body.status;

      await db.updateEvent(eventId, updates);
      return response.success({ ...existing, ...updates });
    }

    // DELETE /events/:eventId
    if (method === 'DELETE' && eventId) {
      await db.deleteEvent(eventId);
      return response.success({ message: 'Event deleted' });
    }

    return response.badRequest('Invalid request');
  } catch (err) {
    console.error(err);
    return response.serverError();
  }
}
