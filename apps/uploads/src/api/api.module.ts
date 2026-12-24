import { Module } from "@nestjs/common";
import { ApiAdapter } from "./api.adapter";

@Module({
  providers: [ApiAdapter],
  exports: [ApiAdapter],
})
export class ApiModule {}
