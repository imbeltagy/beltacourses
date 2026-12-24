import { Module } from '@nestjs/common';
import { PurchasesFacade } from '../../purchases.facade';
import { SalesRepository } from './sales.repository';

@Module({
  providers: [PurchasesFacade, SalesRepository],
  exports: [PurchasesFacade],
})
export class SalesModule {}
