import React from 'react';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import OwnerAndConciergeTab from './tabs/OwnerAndConciergeTab';
import AdminFacilitiesTab from './tabs/AdminFacilitiesTab';
import ServicePackagesTab from './tabs/ServicePackagesTab';

export default function AdminOwnerPackageTabs({ ctx }: { ctx: DashboardCtx }) {
  return (
    <>
      <OwnerAndConciergeTab ctx={ctx} />
      <AdminFacilitiesTab ctx={ctx} />
      <ServicePackagesTab ctx={ctx} />
    </>
  );
}
