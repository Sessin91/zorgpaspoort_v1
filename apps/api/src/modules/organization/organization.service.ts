import { Injectable, ForbiddenException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Organization } from "../../database/entities/organization.entity";
import { Team } from "../../database/entities/team.entity";
import {
  OrgMembership,
  OrgRole,
  ValidatorLevel,
} from "../../database/entities/org-membership.entity";
import { FunctionProfile } from "../../database/entities/function-profile.entity";
import {
  Identity,
  IdentityType,
} from "../../database/entities/identity.entity";

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepository: Repository<Organization>,
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    @InjectRepository(OrgMembership)
    private readonly membershipRepository: Repository<OrgMembership>,
    @InjectRepository(FunctionProfile)
    private readonly profileRepository: Repository<FunctionProfile>,
    @InjectRepository(Identity)
    private readonly identityRepository: Repository<Identity>,
  ) {}

  async create(userId: string, createDto: any) {
    const organization = this.orgRepository.create({
      name: createDto.name,
      sectorCode: createDto.sectorCode || "ZORG",
      config: createDto.config || {},
    });

    await this.orgRepository.save(organization);

    // Add creator as admin
    const membership = this.membershipRepository.create({
      identityId: userId,
      organizationId: organization.id,
      role: OrgRole.ADMIN,
      validatorLevel: ValidatorLevel.SENIOR,
      startDate: new Date(),
    });

    await this.membershipRepository.save(membership);

    // Update identity type to ORG_ADMIN
    await this.identityRepository.update(userId, {
      type: IdentityType.ORG_ADMIN,
    });

    return { organization, membership };
  }

  async getByUser(userId: string) {
    const memberships = await this.membershipRepository.find({
      where: { identityId: userId },
      relations: ["organization"],
    });

    return memberships.map((m) => ({
      ...m.organization,
      role: m.role,
      validatorLevel: m.validatorLevel,
    }));
  }

  async getById(orgId: string, userId: string) {
    await this.checkMembership(orgId, userId);

    return this.orgRepository.findOne({
      where: { id: orgId },
      relations: ["teams"],
    });
  }

  async update(orgId: string, userId: string, updateDto: any) {
    await this.checkAdminRole(orgId, userId);

    await this.orgRepository.update(orgId, {
      name: updateDto.name,
      config: updateDto.config,
    });

    return this.getById(orgId, userId);
  }

  async getMembers(orgId: string, userId: string) {
    await this.checkMembership(orgId, userId);

    return this.membershipRepository.find({
      where: { organizationId: orgId },
      relations: ["identity", "team"],
    });
  }

  async inviteMember(orgId: string, adminId: string, inviteDto: any) {
    await this.checkAdminRole(orgId, adminId);

    // In production, send email invite
    // For now, create pending membership
    return {
      message: "Invite sent",
      email: inviteDto.email,
    };
  }

  async acceptInvite(orgId: string, inviteId: string, userId: string) {
    // In production, validate invite token
    const membership = this.membershipRepository.create({
      identityId: userId,
      organizationId: orgId,
      role: OrgRole.EMPLOYEE,
      validatorLevel: ValidatorLevel.NONE,
      startDate: new Date(),
    });

    await this.membershipRepository.save(membership);

    return { message: "Invite accepted", membership };
  }

  async removeMember(orgId: string, memberId: string, adminId: string) {
    await this.checkAdminRole(orgId, adminId);

    await this.membershipRepository.delete({
      id: memberId,
      organizationId: orgId,
    });

    return { message: "Member removed" };
  }

  // Teams
  async createTeam(orgId: string, userId: string, createDto: any) {
    await this.checkAdminRole(orgId, userId);

    const team = this.teamRepository.create({
      organizationId: orgId,
      name: createDto.name,
    });

    await this.teamRepository.save(team);

    return team;
  }

  async getTeams(orgId: string, userId: string) {
    await this.checkMembership(orgId, userId);

    return this.teamRepository.find({
      where: { organizationId: orgId },
    });
  }

  async updateTeam(
    orgId: string,
    teamId: string,
    userId: string,
    updateDto: any,
  ) {
    await this.checkAdminRole(orgId, userId);

    await this.teamRepository.update(
      { id: teamId, organizationId: orgId },
      { name: updateDto.name },
    );

    return this.teamRepository.findOne({ where: { id: teamId } });
  }

  async deleteTeam(orgId: string, teamId: string, userId: string) {
    await this.checkAdminRole(orgId, userId);

    await this.teamRepository.delete({ id: teamId, organizationId: orgId });

    return { message: "Team deleted" };
  }

  // Function Profiles
  async createFunctionProfile(orgId: string, userId: string, createDto: any) {
    await this.checkAdminRole(orgId, userId);

    const profile = this.profileRepository.create({
      organizationId: orgId,
      name: createDto.name,
      requiredCompetences: createDto.requiredCompetences || [],
    });

    await this.profileRepository.save(profile);

    return profile;
  }

  async getFunctionProfiles(orgId: string, userId: string) {
    await this.checkMembership(orgId, userId);

    return this.profileRepository.find({
      where: { organizationId: orgId },
    });
  }

  async updateFunctionProfile(
    orgId: string,
    profileId: string,
    userId: string,
    updateDto: any,
  ) {
    await this.checkAdminRole(orgId, userId);

    await this.profileRepository.update(
      { id: profileId, organizationId: orgId },
      {
        name: updateDto.name,
        requiredCompetences: updateDto.requiredCompetences,
      },
    );

    return this.profileRepository.findOne({ where: { id: profileId } });
  }

  async deleteFunctionProfile(
    orgId: string,
    profileId: string,
    userId: string,
  ) {
    await this.checkAdminRole(orgId, userId);

    await this.profileRepository.delete({
      id: profileId,
      organizationId: orgId,
    });

    return { message: "Profile deleted" };
  }

  async assignToProfile(
    orgId: string,
    profileId: string,
    adminId: string,
    assignDto: any,
  ) {
    await this.checkAdminRole(orgId, adminId);

    // In production, create profile_assignment record
    return {
      message: "User assigned to profile",
      profileId,
      identityId: assignDto.identityId,
    };
  }

  // Helpers
  private async checkMembership(orgId: string, userId: string) {
    const membership = await this.membershipRepository.findOne({
      where: { organizationId: orgId, identityId: userId },
    });

    if (!membership) {
      throw new ForbiddenException("Not a member of this organization");
    }

    return membership;
  }

  private async checkAdminRole(orgId: string, userId: string) {
    const membership = await this.checkMembership(orgId, userId);

    if (membership.role !== OrgRole.ADMIN) {
      throw new ForbiddenException("Admin role required");
    }

    return membership;
  }
}
