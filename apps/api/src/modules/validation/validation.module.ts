import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ValidationController } from "./validation.controller";
import { ValidationService } from "./validation.service";
import { EvidenceLedger } from "../../database/entities/evidence-ledger.entity";
import { CompetenceState } from "../../database/entities/competence-state.entity";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([EvidenceLedger, CompetenceState]),
    AuthModule,
  ],
  controllers: [ValidationController],
  providers: [ValidationService],
  exports: [ValidationService],
})
export class ValidationModule {}
