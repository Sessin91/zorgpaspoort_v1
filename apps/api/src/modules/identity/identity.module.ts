import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { IdentityController } from "./identity.controller";
import { IdentityService } from "./identity.service";
import { Identity } from "../../database/entities/identity.entity";
import { ShareLink } from "../../database/entities/share-link.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Identity, ShareLink])],
  controllers: [IdentityController],
  providers: [IdentityService],
  exports: [IdentityService],
})
export class IdentityModule {}
