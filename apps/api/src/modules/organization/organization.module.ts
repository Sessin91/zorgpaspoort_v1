import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { OrganizationController } from "./organization.controller";
import { OrganizationService } from "./organization.service";
import { Organization } from "../../database/entities/organization.entity";
import { Team } from "../../database/entities/team.entity";
import { OrgMembership } from "../../database/entities/org-membership.entity";
import { FunctionProfile } from "../../database/entities/function-profile.entity";
import { Identity } from "../../database/entities/identity.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      Team,
      OrgMembership,
      FunctionProfile,
      Identity,
    ]),
  ],
  controllers: [OrganizationController],
  providers: [OrganizationService],
  exports: [OrganizationService],
})
export class OrganizationModule {}
