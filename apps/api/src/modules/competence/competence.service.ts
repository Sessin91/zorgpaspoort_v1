import { Injectable, ForbiddenException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";
import { CompetenceState } from "../../database/entities/competence-state.entity";
import { IdentityType } from "../../database/entities/identity.entity";

@Injectable()
export class CompetenceService {
  constructor(
    @InjectRepository(CompetenceDefinition)
    private readonly definitionRepository: Repository<CompetenceDefinition>,
    @InjectRepository(CompetenceState)
    private readonly stateRepository: Repository<CompetenceState>,
  ) {}

  async getDefinitions(sector?: string) {
    const queryBuilder = this.definitionRepository
      .createQueryBuilder("definition")
      .where("definition.isActive = :isActive", { isActive: true });

    if (sector) {
      queryBuilder.andWhere("definition.sector = :sector", { sector });
    }

    queryBuilder.orderBy("definition.name", "ASC");

    return queryBuilder.getMany();
  }

  async getStates(identityId: string, status?: string) {
    const queryBuilder = this.stateRepository
      .createQueryBuilder("state")
      .where("state.identityId = :identityId", { identityId })
      .leftJoinAndSelect("state.definition", "definition");

    if (status) {
      queryBuilder.andWhere("state.status = :status", { status });
    }

    queryBuilder.orderBy("definition.name", "ASC");

    return queryBuilder.getMany();
  }

  async getStatesByIdentity(
    identityId: string,
    requester: { id: string; type: IdentityType },
    status?: string,
  ) {
    // Only ORG_ADMIN can view other users' states
    // In full implementation, also check org membership
    if (
      requester.type !== IdentityType.ORG_ADMIN &&
      requester.id !== identityId
    ) {
      throw new ForbiddenException(
        "Not authorized to view this user's competence states",
      );
    }

    return this.getStates(identityId, status);
  }

  async getExpiringCompetences(identityId: string, daysThreshold: number) {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

    return this.stateRepository
      .createQueryBuilder("state")
      .where("state.identityId = :identityId", { identityId })
      .andWhere("state.status = :status", { status: "VALID" })
      .andWhere("state.validUntil <= :thresholdDate", { thresholdDate })
      .leftJoinAndSelect("state.definition", "definition")
      .orderBy("state.validUntil", "ASC")
      .getMany();
  }
}
