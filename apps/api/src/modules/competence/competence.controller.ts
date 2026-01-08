import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { CompetenceService } from "./competence.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("competences")
@Controller("competences")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class CompetenceController {
  constructor(private readonly competenceService: CompetenceService) {}

  @Get("definitions")
  @ApiOperation({ summary: "Get library of competence definitions" })
  @ApiQuery({ name: "sector", required: false })
  @ApiResponse({ status: 200, description: "List of competence definitions" })
  async getDefinitions(@Query("sector") sector?: string) {
    return this.competenceService.getDefinitions(sector);
  }

  @Get("my-states")
  @ApiOperation({ summary: "Get current user competence states" })
  @ApiQuery({ name: "status", required: false })
  @ApiResponse({
    status: 200,
    description: "List of competence states for current user",
  })
  async getMyStates(@Request() req, @Query("status") status?: string) {
    return this.competenceService.getStates(req.user.id, status);
  }

  @Get(":identityId/states")
  @ApiOperation({
    summary: "Get competence states for specific user (org-admin only)",
  })
  @ApiResponse({ status: 200, description: "List of competence states" })
  @ApiResponse({
    status: 403,
    description: "Not authorized to view this user's states",
  })
  async getStatesByIdentity(
    @Request() req,
    @Param("identityId") identityId: string,
    @Query("status") status?: string,
  ) {
    return this.competenceService.getStatesByIdentity(
      identityId,
      req.user,
      status,
    );
  }
}
