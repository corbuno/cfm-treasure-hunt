# Product: CFM Treasure Hunt

A web application for teams participating in a FinOps / Cloud Financial Management treasure hunt workshop.

## Core Concept

Teams compete to find the most valuable CFM improvement opportunities ("treasures"). Each treasure is scored based on metal tier, savings percentage, and bonus criteria. A live leaderboard ranks teams by total points.

Teams follow the top-down approach from CFM TIPs for their specific services: identify idle resources first → address underutilized resources → rightsize → evaluate commitment-based pricing. Teams use Cost Explorer, Cost Optimization Hub, and Trusted Advisor as their discovery tools.

## User Roles

- **Admin**: Creates/manages events, views and manages all teams
- **Team**: Registers, joins an event, records treasures, views leaderboard
- **Guest**: Views events and leaderboard (read-only)

## Use Cases

- Admin can create, edit, and delete events
- Guest can create a team profile (company, department, name, description, username, password)
- Team can join an event
- Team can enter new treasure (name, description, metal, savings %, immediate implementation, ongoing governance)
- Team can edit/delete their own treasures
- Team can export all treasures as CSV
- All users can view the leaderboard

## Treasure Categories

- **🥉 Bronze — Commitments & Foundational Wins**: Savings Plans/RI opportunities, setting up AWS Budgets, enabling Cost Anomaly Detection, fixing missing cost allocation tags
- **🥈 Silver — Quick Wins & Waste Elimination**: Identifying idle resources, rightsizing underutilized instances, implementing scheduling for non-production workloads
- **🥇 Gold — Architecture & Service Optimization**: Optimizing storage tiers, tuning Lambda settings, database engine optimization, implementing governance guardrails

## Scoring Rules

- **Team Score** = sum of all treasure points
- **One Treasure** = Metal points + Savings points + Bonus points

| Criterion | Tier 1 (1pt) | Tier 2 (2pt) | Tier 3 (3pt) |
|-----------|-------------|-------------|-------------|
| Metal | Bronze | Silver | Gold |
| Savings % | 1–5% of team usage | 5–10% of team usage | >10% of team usage |

- **Bonus**: +1pt for immediate implementation (quick wins), +1pt for ongoing governance (lasting impact)
