import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { OrganizationService } from "./organization.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("organizations")
@Controller("organizations")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @Post()
  @ApiOperation({ summary: "Create a new organization" })
  @ApiResponse({ status: 201, description: "Organization created" })
  async create(@Request() req, @Body() createDto: any) {
    return this.organizationService.create(req.user.id, createDto);
  }

  @Get("my-orgs")
  @ApiOperation({ summary: "Get organizations for current user" })
  @ApiResponse({ status: 200, description: "List of organizations" })
  async getMyOrganizations(@Request() req) {
    return this.organizationService.getByUser(req.user.id);
  }

  @Get(":orgId")
  @ApiOperation({ summary: "Get organization details" })
  @ApiResponse({ status: 200, description: "Organization details" })
  async getById(@Request() req, @Param("orgId") orgId: string) {
    return this.organizationService.getById(orgId, req.user.id);
  }

  @Patch(":orgId")
  @ApiOperation({ summary: "Update organization" })
  @ApiResponse({ status: 200, description: "Organization updated" })
  async update(
    @Request() req,
    @Param("orgId") orgId: string,
    @Body() updateDto: any,
  ) {
    return this.organizationService.update(orgId, req.user.id, updateDto);
  }

  @Get(":orgId/members")
  @ApiOperation({ summary: "Get organization members" })
  @ApiResponse({ status: 200, description: "List of members" })
  async getMembers(@Request() req, @Param("orgId") orgId: string) {
    return this.organizationService.getMembers(orgId, req.user.id);
  }

  @Post(":orgId/invite")
  @ApiOperation({ summary: "Invite member to organization" })
  @ApiResponse({ status: 201, description: "Invite sent" })
  async inviteMember(
    @Request() req,
    @Param("orgId") orgId: string,
    @Body() inviteDto: any,
  ) {
    return this.organizationService.inviteMember(orgId, req.user.id, inviteDto);
  }

  @Post(":orgId/invites/:inviteId/accept")
  @ApiOperation({ summary: "Accept organization invite" })
  @ApiResponse({ status: 200, description: "Invite accepted" })
  async acceptInvite(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("inviteId") inviteId: string,
  ) {
    return this.organizationService.acceptInvite(orgId, inviteId, req.user.id);
  }

  @Delete(":orgId/members/:memberId")
  @ApiOperation({ summary: "Remove member from organization" })
  @ApiResponse({ status: 200, description: "Member removed" })
  async removeMember(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("memberId") memberId: string,
  ) {
    return this.organizationService.removeMember(orgId, memberId, req.user.id);
  }

  // Teams
  @Post(":orgId/teams")
  @ApiOperation({ summary: "Create team in organization" })
  @ApiResponse({ status: 201, description: "Team created" })
  async createTeam(
    @Request() req,
    @Param("orgId") orgId: string,
    @Body() createDto: any,
  ) {
    return this.organizationService.createTeam(orgId, req.user.id, createDto);
  }

  @Get(":orgId/teams")
  @ApiOperation({ summary: "Get teams in organization" })
  @ApiResponse({ status: 200, description: "List of teams" })
  async getTeams(@Request() req, @Param("orgId") orgId: string) {
    return this.organizationService.getTeams(orgId, req.user.id);
  }

  @Patch(":orgId/teams/:teamId")
  @ApiOperation({ summary: "Update team" })
  @ApiResponse({ status: 200, description: "Team updated" })
  async updateTeam(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("teamId") teamId: string,
    @Body() updateDto: any,
  ) {
    return this.organizationService.updateTeam(
      orgId,
      teamId,
      req.user.id,
      updateDto,
    );
  }

  @Delete(":orgId/teams/:teamId")
  @ApiOperation({ summary: "Delete team" })
  @ApiResponse({ status: 200, description: "Team deleted" })
  async deleteTeam(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("teamId") teamId: string,
  ) {
    return this.organizationService.deleteTeam(orgId, teamId, req.user.id);
  }

  // Function Profiles
  @Post(":orgId/profiles")
  @ApiOperation({ summary: "Create function profile" })
  @ApiResponse({ status: 201, description: "Profile created" })
  async createProfile(
    @Request() req,
    @Param("orgId") orgId: string,
    @Body() createDto: any,
  ) {
    return this.organizationService.createFunctionProfile(
      orgId,
      req.user.id,
      createDto,
    );
  }

  @Get(":orgId/profiles")
  @ApiOperation({ summary: "Get function profiles" })
  @ApiResponse({ status: 200, description: "List of profiles" })
  async getProfiles(@Request() req, @Param("orgId") orgId: string) {
    return this.organizationService.getFunctionProfiles(orgId, req.user.id);
  }

  @Patch(":orgId/profiles/:profileId")
  @ApiOperation({ summary: "Update function profile" })
  @ApiResponse({ status: 200, description: "Profile updated" })
  async updateProfile(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("profileId") profileId: string,
    @Body() updateDto: any,
  ) {
    return this.organizationService.updateFunctionProfile(
      orgId,
      profileId,
      req.user.id,
      updateDto,
    );
  }

  @Delete(":orgId/profiles/:profileId")
  @ApiOperation({ summary: "Delete function profile" })
  @ApiResponse({ status: 200, description: "Profile deleted" })
  async deleteProfile(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("profileId") profileId: string,
  ) {
    return this.organizationService.deleteFunctionProfile(
      orgId,
      profileId,
      req.user.id,
    );
  }

  @Post(":orgId/profiles/:profileId/assign")
  @ApiOperation({ summary: "Assign user to function profile" })
  @ApiResponse({ status: 200, description: "User assigned" })
  async assignToProfile(
    @Request() req,
    @Param("orgId") orgId: string,
    @Param("profileId") profileId: string,
    @Body() assignDto: any,
  ) {
    return this.organizationService.assignToProfile(
      orgId,
      profileId,
      req.user.id,
      assignDto,
    );
  }
}
