import React from 'react';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import FacilityAndCourtModals from './modals/FacilityAndCourtModals';
import ServiceAndInventoryModals from './modals/ServiceAndInventoryModals';
import BookingAndPosModals from './modals/BookingAndPosModals';
import RefundAndConfirmModals from './modals/RefundAndConfirmModals';
import FixedScheduleModals from './modals/FixedScheduleModals';
import UserAndContentModals from './modals/UserAndContentModals';

export default function DashboardModals({ ctx }: { ctx: DashboardCtx }) {
  return (
    <>
      <FacilityAndCourtModals ctx={ctx} />
      <ServiceAndInventoryModals ctx={ctx} />
      <BookingAndPosModals ctx={ctx} />
      <RefundAndConfirmModals ctx={ctx} />
      <FixedScheduleModals ctx={ctx} />
      <UserAndContentModals ctx={ctx} />
    </>
  );
}
