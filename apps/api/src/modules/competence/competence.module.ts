import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CompetenceController } from "./competence.controller";
import { CompetenceService } from "./competence.service";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";
import { CompetenceState } from "../../database/entities/competence-state.entity";

@Module({
  imports: [TypeOrmModule.forFeature([CompetenceDefinition, CompetenceState])],
  controllers: [CompetenceController],
  providers: [CompetenceService],
  exports: [CompetenceService],
})
export class CompetenceModule {}
