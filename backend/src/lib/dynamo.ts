import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const EVENTS_TABLE = process.env.EVENTS_TABLE!;
const TEAMS_TABLE = process.env.TEAMS_TABLE!;
const TREASURES_TABLE = process.env.TREASURES_TABLE!;

// Events
export async function createEvent(event: Record<string, unknown>) {
  await docClient.send(new PutCommand({ TableName: EVENTS_TABLE, Item: event }));
}

export async function getEvent(eventId: string) {
  const result = await docClient.send(new GetCommand({ TableName: EVENTS_TABLE, Key: { eventId } }));
  return result.Item;
}

export async function listEvents() {
  const result = await docClient.send(new ScanCommand({ TableName: EVENTS_TABLE }));
  return result.Items || [];
}

export async function updateEvent(eventId: string, updates: Record<string, unknown>) {
  const expressions: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};

  Object.entries(updates).forEach(([key, value], i) => {
    expressions.push(`#k${i} = :v${i}`);
    names[`#k${i}`] = key;
    values[`:v${i}`] = value;
  });

  await docClient.send(new UpdateCommand({
    TableName: EVENTS_TABLE,
    Key: { eventId },
    UpdateExpression: `SET ${expressions.join(', ')}`,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  }));
}

export async function deleteEvent(eventId: string) {
  await docClient.send(new DeleteCommand({ TableName: EVENTS_TABLE, Key: { eventId } }));
}

// Teams
export async function createTeam(team: Record<string, unknown>) {
  await docClient.send(new PutCommand({ TableName: TEAMS_TABLE, Item: team }));
}

export async function getTeam(teamId: string) {
  const result = await docClient.send(new GetCommand({ TableName: TEAMS_TABLE, Key: { teamId } }));
  return result.Item;
}

export async function getTeamByUsername(username: string) {
  const result = await docClient.send(new ScanCommand({
    TableName: TEAMS_TABLE,
    FilterExpression: 'username = :username',
    ExpressionAttributeValues: { ':username': username },
  }));
  return result.Items?.[0];
}

export async function updateTeam(teamId: string, updates: Record<string, unknown>) {
  const expressions: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};

  Object.entries(updates).forEach(([key, value], i) => {
    expressions.push(`#k${i} = :v${i}`);
    names[`#k${i}`] = key;
    values[`:v${i}`] = value;
  });

  await docClient.send(new UpdateCommand({
    TableName: TEAMS_TABLE,
    Key: { teamId },
    UpdateExpression: `SET ${expressions.join(', ')}`,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  }));
}

export async function listTeams() {
  const result = await docClient.send(new ScanCommand({ TableName: TEAMS_TABLE }));
  return result.Items || [];
}

export async function deleteTeam(teamId: string) {
  await docClient.send(new DeleteCommand({ TableName: TEAMS_TABLE, Key: { teamId } }));
}

// Treasures
export async function createTreasure(treasure: Record<string, unknown>) {
  await docClient.send(new PutCommand({ TableName: TREASURES_TABLE, Item: treasure }));
}

export async function getTreasure(treasureId: string, teamId: string) {
  const result = await docClient.send(new GetCommand({
    TableName: TREASURES_TABLE,
    Key: { treasureId, teamId },
  }));
  return result.Item;
}

export async function listTreasuresByTeam(teamId: string) {
  const result = await docClient.send(new QueryCommand({
    TableName: TREASURES_TABLE,
    IndexName: 'teamId-index',
    KeyConditionExpression: 'teamId = :teamId',
    ExpressionAttributeValues: { ':teamId': teamId },
  }));
  return result.Items || [];
}

export async function listTreasuresByEvent(eventId: string) {
  const result = await docClient.send(new QueryCommand({
    TableName: TREASURES_TABLE,
    IndexName: 'eventId-index',
    KeyConditionExpression: 'eventId = :eventId',
    ExpressionAttributeValues: { ':eventId': eventId },
  }));
  return result.Items || [];
}

export async function updateTreasure(treasureId: string, teamId: string, updates: Record<string, unknown>) {
  const expressions: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};

  Object.entries(updates).forEach(([key, value], i) => {
    expressions.push(`#k${i} = :v${i}`);
    names[`#k${i}`] = key;
    values[`:v${i}`] = value;
  });

  await docClient.send(new UpdateCommand({
    TableName: TREASURES_TABLE,
    Key: { treasureId, teamId },
    UpdateExpression: `SET ${expressions.join(', ')}`,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  }));
}

export async function deleteTreasure(treasureId: string, teamId: string) {
  await docClient.send(new DeleteCommand({
    TableName: TREASURES_TABLE,
    Key: { treasureId, teamId },
  }));
}
