import React from 'react';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import CourtsAndSlotsTab from './tabs/CourtsAndSlotsTab';
import ServicesAndInventoryTab from './tabs/ServicesAndInventoryTab';
import BookingsAndRefundsTab from './tabs/BookingsAndRefundsTab';

export default function BookingAndServiceTabs({ ctx }: { ctx: DashboardCtx }) {
  return (
    <>
      <CourtsAndSlotsTab ctx={ctx} />
      <ServicesAndInventoryTab ctx={ctx} />
      <BookingsAndRefundsTab ctx={ctx} />
    </>
  );
}
