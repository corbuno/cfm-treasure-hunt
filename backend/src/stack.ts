import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import * as path from 'path';

export class CfmTreasureHuntStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Tags applied to all resources in this stack
    cdk.Tags.of(this).add('Project', 'CFM Treasure Hunt');
    cdk.Tags.of(this).add('Environment', 'prod');
    cdk.Tags.of(this).add('Owner', 'corbuno');
    cdk.Tags.of(this).add('auto-delete', 'no');

    // DynamoDB Tables
    const eventsTable = new dynamodb.Table(this, 'EventsTable', {
      partitionKey: { name: 'eventId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const teamsTable = new dynamodb.Table(this, 'TeamsTable', {
      partitionKey: { name: 'teamId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const treasuresTable = new dynamodb.Table(this, 'TreasuresTable', {
      partitionKey: { name: 'treasureId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'teamId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    treasuresTable.addGlobalSecondaryIndex({
      indexName: 'teamId-index',
      partitionKey: { name: 'teamId', type: dynamodb.AttributeType.STRING },
    });

    treasuresTable.addGlobalSecondaryIndex({
      indexName: 'eventId-index',
      partitionKey: { name: 'eventId', type: dynamodb.AttributeType.STRING },
    });

    // Environment variables for Lambdas
    const lambdaEnv = {
      EVENTS_TABLE: eventsTable.tableName,
      TEAMS_TABLE: teamsTable.tableName,
      TREASURES_TABLE: treasuresTable.tableName,
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'cfm123',
    };

    const nodeJsFunctionProps = {
      runtime: Runtime.NODEJS_20_X,
      environment: lambdaEnv,
      timeout: cdk.Duration.seconds(30),
      bundling: {
        minify: true,
        sourceMap: false,
      },
    };

    // Lambda Functions
    const eventsLambda = new NodejsFunction(this, 'EventsFunction', {
      ...nodeJsFunctionProps,
      entry: path.join(__dirname, 'handlers/events.ts'),
      handler: 'handler',
    });

    const teamsLambda = new NodejsFunction(this, 'TeamsFunction', {
      ...nodeJsFunctionProps,
      entry: path.join(__dirname, 'handlers/teams.ts'),
      handler: 'handler',
    });

    const treasuresLambda = new NodejsFunction(this, 'TreasuresFunction', {
      ...nodeJsFunctionProps,
      entry: path.join(__dirname, 'handlers/treasures.ts'),
      handler: 'handler',
    });

    const leaderboardLambda = new NodejsFunction(this, 'LeaderboardFunction', {
      ...nodeJsFunctionProps,
      entry: path.join(__dirname, 'handlers/leaderboard.ts'),
      handler: 'handler',
    });

    const adminTeamsLambda = new NodejsFunction(this, 'AdminTeamsFunction', {
      ...nodeJsFunctionProps,
      entry: path.join(__dirname, 'handlers/admin-teams.ts'),
      handler: 'handler',
    });

    // Grant DynamoDB permissions
    eventsTable.grantReadWriteData(eventsLambda);
    teamsTable.grantReadWriteData(teamsLambda);
    eventsTable.grantReadData(teamsLambda); // Teams Lambda needs to read events for join-event
    treasuresTable.grantReadWriteData(treasuresLambda);
    treasuresTable.grantReadData(leaderboardLambda);
    teamsTable.grantReadData(leaderboardLambda);
    eventsTable.grantReadData(leaderboardLambda);

    // Admin teams Lambda needs read/write on teams and treasures
    teamsTable.grantReadWriteData(adminTeamsLambda);
    treasuresTable.grantReadWriteData(adminTeamsLambda);

    // API Gateway
    const api = new apigateway.RestApi(this, 'TreasureHuntApi', {
      restApiName: 'CFM Treasure Hunt API',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // Events routes
    const eventsResource = api.root.addResource('events');
    eventsResource.addMethod('GET', new apigateway.LambdaIntegration(eventsLambda));
    eventsResource.addMethod('POST', new apigateway.LambdaIntegration(eventsLambda));

    const eventResource = eventsResource.addResource('{eventId}');
    eventResource.addMethod('GET', new apigateway.LambdaIntegration(eventsLambda));
    eventResource.addMethod('PUT', new apigateway.LambdaIntegration(eventsLambda));
    eventResource.addMethod('DELETE', new apigateway.LambdaIntegration(eventsLambda));

    // Teams routes
    const teamsResource = api.root.addResource('teams');
    const registerResource = teamsResource.addResource('register');
    registerResource.addMethod('POST', new apigateway.LambdaIntegration(teamsLambda));

    const loginResource = teamsResource.addResource('login');
    loginResource.addMethod('POST', new apigateway.LambdaIntegration(teamsLambda));

    const adminLoginResource = teamsResource.addResource('admin-login');
    adminLoginResource.addMethod('POST', new apigateway.LambdaIntegration(teamsLambda));

    const joinEventResource = teamsResource.addResource('join-event');
    joinEventResource.addMethod('POST', new apigateway.LambdaIntegration(teamsLambda));

    const meResource = teamsResource.addResource('me');
    meResource.addMethod('GET', new apigateway.LambdaIntegration(teamsLambda));
    meResource.addMethod('PUT', new apigateway.LambdaIntegration(teamsLambda));

    // Treasures routes
    const treasuresResource = api.root.addResource('treasures');
    treasuresResource.addMethod('GET', new apigateway.LambdaIntegration(treasuresLambda));
    treasuresResource.addMethod('POST', new apigateway.LambdaIntegration(treasuresLambda));

    const treasureResource = treasuresResource.addResource('{treasureId}');
    treasureResource.addMethod('GET', new apigateway.LambdaIntegration(treasuresLambda));
    treasureResource.addMethod('PUT', new apigateway.LambdaIntegration(treasuresLambda));
    treasureResource.addMethod('DELETE', new apigateway.LambdaIntegration(treasuresLambda));

    // Leaderboard routes
    const leaderboardResource = api.root.addResource('leaderboard');
    const leaderboardEventResource = leaderboardResource.addResource('{eventId}');
    leaderboardEventResource.addMethod('GET', new apigateway.LambdaIntegration(leaderboardLambda));

    // Admin teams routes
    const adminResource = api.root.addResource('admin');
    const adminTeamsResource = adminResource.addResource('teams');
    adminTeamsResource.addMethod('GET', new apigateway.LambdaIntegration(adminTeamsLambda));

    const adminTeamResource = adminTeamsResource.addResource('{teamId}');
    adminTeamResource.addMethod('GET', new apigateway.LambdaIntegration(adminTeamsLambda));
    adminTeamResource.addMethod('PUT', new apigateway.LambdaIntegration(adminTeamsLambda));
    adminTeamResource.addMethod('DELETE', new apigateway.LambdaIntegration(adminTeamsLambda));

    // Frontend hosting
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
      ],
    });

    new s3deploy.BucketDeployment(this, 'DeployWebsite', {
      sources: [s3deploy.Source.asset(path.join(__dirname, '../../frontend/dist'))],
      destinationBucket: websiteBucket,
      distribution,
      distributionPaths: ['/*'],
    });

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
    new cdk.CfnOutput(this, 'DistributionUrl', { value: `https://${distribution.distributionDomainName}` });
  }
}
