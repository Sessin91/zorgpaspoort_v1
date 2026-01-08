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
import { ComplianceService } from "./compliance.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("compliance")
@Controller("organizations/:orgId")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Get("compliance-dashboard")
  @ApiOperation({ summary: "Get compliance dashboard for organization" })
  @ApiResponse({ status: 200, description: "Compliance dashboard data" })
  async getDashboard(@Request() req, @Param("orgId") orgId: string) {
    return this.complianceService.getDashboard(orgId, req.user.id);
  }

  @Get("compliance-matrix")
  @ApiOperation({ summary: "Get compliance matrix (Members x Competences)" })
  @ApiQuery({ name: "teamId", required: false })
  @ApiResponse({ status: 200, description: "Compliance matrix grid data" })
  async getMatrix(
    @Request() req,
    @Param("orgId") orgId: string,
    @Query("teamId") teamId?: string,
  ) {
    return this.complianceService.getMatrix(orgId, req.user.id, teamId);
  }

  @Get("expiry-alerts")
  @ApiOperation({ summary: "Get expiry alerts for organization" })
  @ApiQuery({ name: "daysThreshold", required: false })
  @ApiResponse({ status: 200, description: "List of expiry alerts" })
  async getExpiryAlerts(
    @Request() req,
    @Param("orgId") orgId: string,
    @Query("daysThreshold") daysThreshold?: number,
  ) {
    return this.complianceService.getExpiryAlerts(
      orgId,
      req.user.id,
      daysThreshold || 30,
    );
  }
}
