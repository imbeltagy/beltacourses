import { Module } from '@nestjs/common';
import { FormanceAdapter } from './formance.adapter';
import { LedgerController } from './ledger.controller';
import { LedgerFacade } from './ledger.facade';
import { LedgerService } from './ledger.service';

@Module({
  controllers: [LedgerController],
  providers: [LedgerFacade, LedgerService, FormanceAdapter],
  exports: [LedgerFacade],
})
export class LedgerModule {}
