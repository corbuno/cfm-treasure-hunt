import * as cdk from 'aws-cdk-lib';
import { CfmTreasureHuntStack } from './stack';

const app = new cdk.App();
new CfmTreasureHuntStack(app, 'CfmTreasureHuntStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'eu-north-1',
  },
});
