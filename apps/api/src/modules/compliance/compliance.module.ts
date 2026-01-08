import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ComplianceController } from "./compliance.controller";
import { ComplianceService } from "./compliance.service";
import { CompetenceState } from "../../database/entities/competence-state.entity";
import { OrgMembership } from "../../database/entities/org-membership.entity";
import { FunctionProfile } from "../../database/entities/function-profile.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";
import { OrganizationModule } from "../organization/organization.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompetenceState,
      OrgMembership,
      FunctionProfile,
      CompetenceDefinition,
    ]),
    OrganizationModule,
  ],
  controllers: [ComplianceController],
  providers: [ComplianceService],
  exports: [ComplianceService],
})
export class ComplianceModule {}
