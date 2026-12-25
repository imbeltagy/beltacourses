/** Import first: the constants files read the environment when they load. */
export const ACCESS_SECRET = 's'.repeat(32);
export const DOMAIN = 'http://api.test';

process.env.ACCESS_TOKEN_SECRET = ACCESS_SECRET;
process.env.API_DOMAIN = DOMAIN;
