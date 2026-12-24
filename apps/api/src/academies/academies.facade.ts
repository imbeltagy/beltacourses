import { Injectable } from '@nestjs/common';
import { AcademiesService } from './modules/academy/academies.service';
import type { AcademyName } from './types/academies.types';

/** The only class other modules use. The controllers here inject the services. */
@Injectable()
export class AcademiesFacade {
  constructor(private readonly academies: AcademiesService) {}

  /** For lists of another module. Unknown academies are left out. */
  findNames(ids: string[]): Promise<AcademyName[]> {
    return this.academies.findNames(ids);
  }
}
