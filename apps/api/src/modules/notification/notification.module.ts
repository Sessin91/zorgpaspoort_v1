import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NotificationController } from "./notification.controller";
import { NotificationService } from "./notification.service";
import { Notification } from "../../database/entities/notification.entity";
import { CompetenceState } from "../../database/entities/competence-state.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, CompetenceState, CompetenceDefinition]),
  ],
  controllers: [NotificationController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
