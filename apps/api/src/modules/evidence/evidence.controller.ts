import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  Headers,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiQuery,
} from "@nestjs/swagger";
import { EvidenceService } from "./evidence.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("evidence")
@Controller("evidence")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class EvidenceController {
  constructor(private readonly evidenceService: EvidenceService) {}

  @Post("submit")
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Submit evidence for validation" })
  @ApiResponse({ status: 202, description: "Evidence accepted for processing" })
  async submit(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
    @Body() submitDto: any,
    @Headers("x-file-hash") fileHash: string,
  ) {
    return this.evidenceService.submit(req.user.id, file, submitDto, fileHash);
  }

  @Get()
  @ApiOperation({ summary: "List evidence records" })
  @ApiQuery({ name: "status", required: false })
  @ApiQuery({ name: "type", required: false })
  @ApiQuery({ name: "definition_id", required: false })
  @ApiResponse({ status: 200, description: "List of evidence records" })
  async list(
    @Request() req,
    @Query("status") status?: string,
    @Query("type") type?: string,
    @Query("definition_id") definitionId?: string,
  ) {
    return this.evidenceService.list(req.user.id, {
      status,
      type,
      definitionId,
    });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get evidence details" })
  @ApiResponse({ status: 200, description: "Evidence details" })
  @ApiResponse({ status: 404, description: "Evidence not found" })
  async getById(@Request() req, @Param("id") id: string) {
    return this.evidenceService.findById(id, req.user.id);
  }

  @Get("job/:id")
  @ApiOperation({ summary: "Get AI processing job status" })
  @ApiResponse({ status: 200, description: "Job status" })
  async getJobStatus(@Param("id") jobId: string) {
    return this.evidenceService.getJobStatus(jobId);
  }

  @Post(":id/revoke")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Revoke evidence (append REVOCATION record)" })
  @ApiResponse({ status: 200, description: "Evidence revoked" })
  async revoke(@Request() req, @Param("id") id: string) {
    return this.evidenceService.revoke(id, req.user.id);
  }
}
