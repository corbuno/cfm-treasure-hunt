import { createHash } from 'crypto';
import { APIGatewayProxyEvent } from 'aws-lambda';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'cfm123';

export function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function isAdmin(event: APIGatewayProxyEvent): boolean {
  const headers = event.headers || {};
  const authHeader = headers['Authorization'] || headers['authorization'] || headers['AUTHORIZATION'] || '';
  if (!authHeader) return false;
  const token = authHeader.replace(/^Bearer\s+/i, '');
  const adminPassword = ADMIN_PASSWORD;
  // Accept both "admin:password" and "admin:password" formats
  return token === `admin:${adminPassword}`;
}

export function getTeamAuth(event: APIGatewayProxyEvent): { teamId: string } | null {
  const headers = event.headers || {};
  const authHeader = headers['Authorization'] || headers['authorization'] || headers['AUTHORIZATION'];
  if (!authHeader) return null;
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (token.startsWith('team:')) {
    const teamId = token.substring(5);
    return { teamId };
  }
  return null;
}
