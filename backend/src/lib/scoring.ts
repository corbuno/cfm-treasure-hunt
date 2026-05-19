import { Metal } from './types';

export function calculatePoints(
  metal: Metal,
  monthlySavings: number,
  savingsPercentage: number,
  immediateImplementation: boolean,
  ongoingGovernance: boolean
): number {
  const metalPoints = getMetalPoints(metal);
  const savingsPoints = getSavingsPoints(monthlySavings);
  const percentagePoints = getSavingsPercentagePoints(savingsPercentage);
  const bonusPoints = getBonusPoints(immediateImplementation, ongoingGovernance);

  return metalPoints + savingsPoints + percentagePoints + bonusPoints;
}

function getMetalPoints(metal: Metal): number {
  switch (metal) {
    case 'bronze': return 1;
    case 'silver': return 2;
    case 'gold': return 3;
  }
}

function getSavingsPoints(monthlySavings: number): number {
  if (monthlySavings > 1000) return 3;
  if (monthlySavings >= 100) return 2;
  return 1;
}

function getSavingsPercentagePoints(savingsPercentage: number): number {
  if (savingsPercentage > 10) return 3;
  if (savingsPercentage >= 5) return 2;
  if (savingsPercentage >= 1) return 1;
  return 0;
}

function getBonusPoints(immediateImplementation: boolean, ongoingGovernance: boolean): number {
  let bonus = 0;
  if (immediateImplementation) bonus += 1;
  if (ongoingGovernance) bonus += 1;
  return bonus;
}
