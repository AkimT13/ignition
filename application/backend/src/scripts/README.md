# Seed Scripts

This folder contains scripts to seed and clear demo/test data for local development.

## What gets seeded

- 2 users
- 2 organizations
- 1 org membership
- 3 hackathons

All seeded records are tagged with the prefix `seed_v1_`.

## Clear behavior

`clearSeededTestData.ts` only deletes rows linked to the `seed_v1_` prefix.
It is designed to avoid touching non-seeded data.

## Seeding & Clearing

### On localhost

From `application/backend`:

```bash
npm run seed:test-data
npm run clear:test-data
```

## From inside the docker container

```bash
npm run seed:test-data:dist
npm run clear:test-data:dist
```
