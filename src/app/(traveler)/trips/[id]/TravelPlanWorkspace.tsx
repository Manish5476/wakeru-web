'use client';

import React, { useState } from 'react';
import type { ITravelPlan } from '@/types/travelPlan.types';
import type { IStop } from '@/types/trip.types';
import { SegmentedTabs, type SegmentedTabItem } from '@/design-system/components/SegmentedControl';
import { TripItineraryTimeline } from './TripItineraryTimeline';
import { TravelPlanOverviewBar } from './TravelPlanOverviewBar';
import { TravelPlanLogisticsSections } from './TravelPlanLogisticsSections';
import {
  TravelPlanChecklistPanel,
  TravelPlanContactsPanel,
  TravelPlanPackingAndDocs,
} from './TravelPlanPreparationSections';

type PlannerSectionKey = 'overview' | 'bookings' | 'preparation' | 'contacts';

interface TravelPlanWorkspaceProps {
  tripId: string;
  tripStatus?: string;
  tripStartDate: string;
  baseCurrency: string;
  stops: IStop[];
  plan: ITravelPlan;
  canEdit: boolean;
}

export function TravelPlanWorkspace({
  tripId,
  tripStatus,
  tripStartDate,
  baseCurrency,
  stops,
  plan,
  canEdit,
}: TravelPlanWorkspaceProps) {
  const [section, setSection] = useState<PlannerSectionKey>('overview');

  const itineraryDays = plan.itinerary ?? [];
  const checklist = plan.checklist ?? [];
  const bookingsCount =
    (plan.flightDetails?.length ?? 0) +
    (plan.accommodationDetails?.length ?? 0) +
    (plan.transportDetails?.length ?? 0);
  const docsCount = plan.documents?.length ?? 0;
  const contactsCount =
    (plan.importantContacts?.length ?? 0) || (plan.emergencyContacts?.length ?? 0);

  const tabs: SegmentedTabItem<PlannerSectionKey>[] = [
    {
      key: 'overview',
      label: 'Itinerary & Checklist',
      count: itineraryDays.length + checklist.length,
    },
    {
      key: 'bookings',
      label: 'Bookings',
      count: bookingsCount,
    },
    {
      key: 'preparation',
      label: 'Packing & Docs',
      count: docsCount,
    },
    {
      key: 'contacts',
      label: 'Contacts',
      count: contactsCount,
    },
  ];

  return (
    <div className="space-y-5">
      <TravelPlanOverviewBar
        tripId={tripId}
        tripStatus={tripStatus}
        baseCurrency={baseCurrency}
        plan={plan}
        canEdit={canEdit}
      />

      <SegmentedTabs
        tabs={tabs}
        activeKey={section}
        onChange={setSection}
        size="sm"
        ariaLabel="Travel planner sections"
      />

      {section === 'overview' ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <TripItineraryTimeline
              tripId={tripId}
              tripStartDate={tripStartDate}
              stops={stops}
              days={itineraryDays}
              transportDetails={plan.transportDetails ?? []}
              baseCurrency={baseCurrency}
              canEdit={canEdit}
            />
          </div>
          <div className="lg:col-span-5">
            <TravelPlanChecklistPanel
              tripId={tripId}
              checklist={checklist}
              canEdit={canEdit}
            />
          </div>
        </div>
      ) : null}

      {section === 'bookings' ? (
        <TravelPlanLogisticsSections
          tripId={tripId}
          baseCurrency={baseCurrency}
          plan={plan}
          canEdit={canEdit}
        />
      ) : null}

      {section === 'preparation' ? (
        <TravelPlanPackingAndDocs
          tripId={tripId}
          plan={plan}
          canEdit={canEdit}
        />
      ) : null}

      {section === 'contacts' ? (
        <TravelPlanContactsPanel
          tripId={tripId}
          planContacts={plan.importantContacts ?? plan.emergencyContacts ?? []}
          canEdit={canEdit}
        />
      ) : null}
    </div>
  );
}
