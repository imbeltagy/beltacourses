import { PrismaPg } from '@prisma/adapter-pg';

/** `name` is the environment variable that holds the `url`. */
export function createPgAdapter(
  name: string,
  url: string | undefined,
): PrismaPg {
  if (!url) {
    throw new Error(`Missing required environment variables: ${name}`);
  }
  // The driver ignores `?schema=`, which the migrations follow.
  const schema = new URL(url).searchParams.get('schema') ?? undefined;
  return new PrismaPg(
    {
      connectionString: url,
      // For raw queries, which name no schema.
      options: schema && `-c search_path=${schema}`,
    },
    { schema },
  );
}
