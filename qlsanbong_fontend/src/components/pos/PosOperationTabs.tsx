import React from 'react';
import type { PosCtx } from '../../hooks/usePosSystem';
import PosPitchTab from './tabs/PosPitchTab';
import PosServicesAndDiscountsTab from './tabs/PosServicesAndDiscountsTab';
import PosInvoicesAndHistoryTab from './tabs/PosInvoicesAndHistoryTab';

export default function PosOperationTabs({ ctx, activePosCoSo, isDiscountLockedByPkg }: { ctx: PosCtx; activePosCoSo: any; isDiscountLockedByPkg: boolean }) {
  return (
    <>
      <PosPitchTab ctx={ctx} activePosCoSo={activePosCoSo} isDiscountLockedByPkg={isDiscountLockedByPkg} />
      <PosServicesAndDiscountsTab ctx={ctx} activePosCoSo={activePosCoSo} isDiscountLockedByPkg={isDiscountLockedByPkg} />
      <PosInvoicesAndHistoryTab ctx={ctx} activePosCoSo={activePosCoSo} isDiscountLockedByPkg={isDiscountLockedByPkg} />
    </>
  );
}
