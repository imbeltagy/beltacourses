import { Module } from '@nestjs/common';
import { MyPurchasesController } from './controllers/my-purchases.controller';
import { PlatformFeesController } from './controllers/platform-fees.controller';
import { PurchasesController } from './controllers/purchases.controller';
import { RefundRequestsController } from './controllers/refund-requests.controller';
import { PlatformFeesModule } from './modules/platform-fees/platform-fees.module';
import { PurchaseModule } from './modules/purchase/purchases.module';
import { PurchasesPrismaModule } from './prisma/purchases-prisma.module';
import { RefundsModule } from './modules/refunds/refunds.module';

@Module({
  imports: [
    PurchasesPrismaModule,
    PlatformFeesModule,
    PurchaseModule,
    RefundsModule,
  ],
  controllers: [
    PlatformFeesController,
    MyPurchasesController,
    PurchasesController,
    RefundRequestsController,
  ],
})
export class PurchasesModule {}
