import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { configuration } from './configuration';
import { validationSchema } from './validation';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // The root .env is shared by every workspace; ignored in tests, where the
      // environment is injected by the test runner.
      envFilePath: ['../../.env'],
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      load: [configuration],
      validationSchema,
      validationOptions: { abortEarly: false },
    }),
  ],
})
export class ConfigModule {}
