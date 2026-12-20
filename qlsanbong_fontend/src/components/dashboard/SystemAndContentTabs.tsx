import React from 'react';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import UsersAndRolesTab from './tabs/UsersAndRolesTab';
import CmsAndContentTab from './tabs/CmsAndContentTab';

export default function SystemAndContentTabs({ ctx }: { ctx: DashboardCtx }) {
  return (
    <>
      <UsersAndRolesTab ctx={ctx} />
      <CmsAndContentTab ctx={ctx} />
    </>
  );
}
