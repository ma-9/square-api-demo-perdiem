import { Controller, Get } from '@nestjs/common';
import { HealthService, type HealthStatus } from './health.service';

/**
 * Liveness probe. Deliberately does not touch Square: coupling it to a third
 * party would make an upstream outage look like a dead container.
 */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): HealthStatus {
    return this.health.check();
  }
}
