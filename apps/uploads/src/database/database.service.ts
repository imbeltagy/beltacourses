import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { UPLOADS_DATABASE_URL } from "./database.constants";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly client: PrismaClient;

  constructor() {
    if (!UPLOADS_DATABASE_URL) {
      throw new Error(
        "Missing required environment variables: UPLOADS_DATABASE_URL",
      );
    }
    // The driver ignores `?schema=`, which the migrations follow.
    const schema =
      new URL(UPLOADS_DATABASE_URL).searchParams.get("schema") ?? undefined;
    this.client = new PrismaClient({
      adapter: new PrismaPg(
        { connectionString: UPLOADS_DATABASE_URL },
        { schema },
      ),
    });
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
