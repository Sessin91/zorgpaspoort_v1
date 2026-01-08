import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global prefix
  app.setGlobalPrefix("api/v1");

  // CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle("Het ZorgPaspoort API")
    .setDescription(
      "Universal Competence Ledger API - A Decentralized Competence Validation System",
    )
    .setVersion("1.0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "JWT",
        description: "Enter JWT token",
        in: "header",
      },
      "JWT-auth",
    )
    .addTag("auth", "Authentication endpoints")
    .addTag("identities", "Identity management")
    .addTag("evidence", "Evidence submission and management")
    .addTag("validations", "Peer validation workflow")
    .addTag("competences", "Competence definitions and states")
    .addTag("organizations", "Organization management")
    .addTag("teams", "Team management")
    .addTag("profiles", "Function profile management")
    .addTag("compliance", "Compliance dashboard and reports")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document);

  const port = process.env.API_PORT || 3000;
  await app.listen(port);

  console.log(`
  ================================================
   Het ZorgPaspoort API is running!
  ================================================
   Local:     http://localhost:${port}
   API Docs:  http://localhost:${port}/api/docs
  ================================================
  `);
}

bootstrap();
