import {
  Controller,
  Get,
  Post,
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
import { ValidationService } from "./validation.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("validations")
@Controller("validations")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class ValidationController {
  constructor(private readonly validationService: ValidationService) {}

  @Get("pending")
  @ApiOperation({ summary: "Get pending validations queue for current user" })
  @ApiResponse({ status: 200, description: "List of pending validations" })
  async getPendingQueue(@Request() req) {
    return this.validationService.getPendingQueue(req.user.id);
  }

  @Get(":evidenceId")
  @ApiOperation({ summary: "Get validation details for specific evidence" })
  @ApiResponse({ status: 200, description: "Validation details" })
  @ApiResponse({ status: 404, description: "Evidence not found" })
  async getValidationDetails(
    @Request() req,
    @Param("evidenceId") evidenceId: string,
  ) {
    return this.validationService.getValidationDetails(evidenceId, req.user.id);
  }

  @Post(":evidenceId/verdict")
  @ApiOperation({ summary: "Submit verdict for evidence (approve/reject)" })
  @ApiResponse({ status: 200, description: "Verdict submitted" })
  @ApiResponse({ status: 401, description: "Re-auth token invalid or expired" })
  @ApiResponse({
    status: 403,
    description: "Not eligible to validate this competence",
  })
  async submitVerdict(
    @Request() req,
    @Param("evidenceId") evidenceId: string,
    @Body()
    verdictDto: {
      status: "APPROVED" | "REJECTED";
      reAuthToken: string;
      comment?: string;
    },
  ) {
    return this.validationService.submitVerdict(
      evidenceId,
      req.user.id,
      verdictDto.status,
      verdictDto.reAuthToken,
      verdictDto.comment,
    );
  }
}
