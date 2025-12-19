import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { existsSync } from 'fs';
import { join } from 'path';

export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix('api');

  const publicPath = join(process.cwd(), 'public');
  const indexPath = join(publicPath, 'index.html');

  if (existsSync(indexPath)) {
    app.useStaticAssets(publicPath);
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET') {
        return next();
      }

      const isApiPath =
        req.path === '/api' ||
        req.path.startsWith('/api/') ||
        req.path === '/auth' ||
        req.path.startsWith('/auth/') ||
        req.path === '/lists' ||
        req.path.startsWith('/lists/') ||
        req.path === '/items' ||
        req.path.startsWith('/items/') ||
        req.path === '/docs' ||
        req.path.startsWith('/docs/') ||
        req.path === '/docs-json' ||
        req.path === '/docs-yaml';

      if (isApiPath) {
        return next();
      }

      if (/\.[^/]+$/.test(req.path)) {
        return next();
      }

      const accept = req.headers.accept;
      if (typeof accept === 'string' && !accept.includes('text/html')) {
        return next();
      }

      return res.sendFile(indexPath);
    });
  }

  app.enableCors({
    origin: ['http://localhost:4200'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('XList API')
    .setDescription('XList REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
