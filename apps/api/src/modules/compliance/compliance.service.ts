import { Injectable, ForbiddenException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In, LessThanOrEqual } from "typeorm";
import {
  CompetenceState,
  CompetenceStatus,
} from "../../database/entities/competence-state.entity";
import {
  OrgMembership,
  OrgRole,
} from "../../database/entities/org-membership.entity";
import { FunctionProfile } from "../../database/entities/function-profile.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";

@Injectable()
export class ComplianceService {
  constructor(
    @InjectRepository(CompetenceState)
    private readonly stateRepository: Repository<CompetenceState>,
    @InjectRepository(OrgMembership)
    private readonly membershipRepository: Repository<OrgMembership>,
    @InjectRepository(FunctionProfile)
    private readonly profileRepository: Repository<FunctionProfile>,
    @InjectRepository(CompetenceDefinition)
    private readonly definitionRepository: Repository<CompetenceDefinition>,
  ) {}

  async getDashboard(orgId: string, userId: string) {
    await this.checkOrgAccess(orgId, userId);

    const members = await this.membershipRepository.find({
      where: { organizationId: orgId },
    });

    const memberIds = members.map((m) => m.identityId);

    const states = await this.stateRepository.find({
      where: { identityId: In(memberIds) },
      relations: ["definition"],
    });

    const summary = {
      totalMembers: members.length,
      totalCompetences: states.length,
      valid: states.filter((s) => s.status === CompetenceStatus.VALID).length,
      expired: states.filter((s) => s.status === CompetenceStatus.EXPIRED)
        .length,
      pending: states.filter((s) => s.status === CompetenceStatus.PENDING)
        .length,
      revoked: states.filter((s) => s.status === CompetenceStatus.REVOKED)
        .length,
    };

    return {
      summary,
      compliancePercentage:
        summary.totalCompetences > 0
          ? (summary.valid / summary.totalCompetences) * 100
          : 0,
    };
  }

  async getMatrix(orgId: string, userId: string, teamId?: string) {
    await this.checkOrgAccess(orgId, userId);

    const whereClause: any = { organizationId: orgId };
    if (teamId) {
      whereClause.teamId = teamId;
    }

    const members = await this.membershipRepository.find({
      where: whereClause,
      relations: ["identity"],
    });

    const definitions = await this.definitionRepository.find({
      where: { isActive: true },
      order: { name: "ASC" },
    });

    const memberIds = members.map((m) => m.identityId);

    const states = await this.stateRepository.find({
      where: { identityId: In(memberIds) },
    });

    // Build matrix
    const matrix = members.map((member) => {
      const memberStates = states.filter(
        (s) => s.identityId === member.identityId,
      );
      const competenceMap: Record<
        string,
        { status: CompetenceStatus; validUntil: Date | null }
      > = {};

      for (const state of memberStates) {
        competenceMap[state.definitionId] = {
          status: state.status,
          validUntil: state.validUntil,
        };
      }

      return {
        member: {
          id: member.identityId,
          displayName: member.identity?.displayName,
        },
        competences: definitions.map((def) => ({
          definitionId: def.id,
          name: def.name,
          status: competenceMap[def.id]?.status || "NOT_STARTED",
          validUntil: competenceMap[def.id]?.validUntil,
        })),
      };
    });

    return {
      definitions: definitions.map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
      })),
      members: matrix,
    };
  }

  async getExpiryAlerts(orgId: string, userId: string, daysThreshold: number) {
    await this.checkOrgAccess(orgId, userId);

    const members = await this.membershipRepository.find({
      where: { organizationId: orgId },
      relations: ["identity"],
    });

    const memberIds = members.map((m) => m.identityId);

    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

    const expiringStates = await this.stateRepository.find({
      where: {
        identityId: In(memberIds),
        status: CompetenceStatus.VALID,
        validUntil: LessThanOrEqual(thresholdDate),
      },
      relations: ["definition", "identity"],
      order: { validUntil: "ASC" },
    });

    // Group by competence for summary
    const groupedAlerts = expiringStates.reduce(
      (acc, state) => {
        const key = state.definitionId;
        if (!acc[key]) {
          acc[key] = {
            competence: state.definition,
            members: [],
            count: 0,
          };
        }
        acc[key].members.push({
          identityId: state.identityId,
          displayName: state.identity?.displayName,
          validUntil: state.validUntil,
        });
        acc[key].count++;
        return acc;
      },
      {} as Record<string, any>,
    );

    const alerts = Object.values(groupedAlerts).map((group: any) => ({
      message: `${group.count} member(s) losing ${group.competence.name} authorization within ${daysThreshold} days`,
      competence: group.competence.name,
      competenceId: group.competence.id,
      affectedCount: group.count,
      members: group.members,
    }));

    return {
      threshold: daysThreshold,
      totalAlerts: alerts.length,
      alerts,
    };
  }

  private async checkOrgAccess(orgId: string, userId: string) {
    const membership = await this.membershipRepository.findOne({
      where: { organizationId: orgId, identityId: userId },
    });

    if (!membership) {
      throw new ForbiddenException("Not a member of this organization");
    }

    // Only ADMIN and VIEWER can access compliance data
    if (membership.role === OrgRole.EMPLOYEE) {
      throw new ForbiddenException(
        "Insufficient permissions to view compliance data",
      );
    }

    return membership;
  }
}
