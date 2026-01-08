import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EvidenceController } from "./evidence.controller";
import { EvidenceService } from "./evidence.service";
import { EvidenceLedger } from "../../database/entities/evidence-ledger.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";
import { CompetenceState } from "../../database/entities/competence-state.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EvidenceLedger,
      CompetenceDefinition,
      CompetenceState,
    ]),
  ],
  controllers: [EvidenceController],
  providers: [EvidenceService],
  exports: [EvidenceService],
})
export class EvidenceModule {}
