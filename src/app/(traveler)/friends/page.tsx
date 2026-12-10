
import React from 'react';
import type { Metadata } from 'next';
import { FriendsClient } from './FriendsClient';

// export const metadata: Metadata = {
//   title: 'Friends | Wakeru',
//   description:
//     'Manage your travel companions, connection requests, trip invites, and shared ledgers.',
// };
export const metadata: Metadata = {
  title: 'Your Travel Crew | Wakeru',
  description:
    'Split the bill, not the friendship. Add friends, send trip invites, and keep shared ledgers square.',
};

export default function FriendsPage() {
  return <FriendsClient />;
}
// import React from 'react';
// import type { Metadata } from 'next';
// import { FriendsClient } from './FriendsClient';

// export const metadata: Metadata = {
//   title: 'Friends | Wakeru',
//   description:
//     'Manage your travel companions, connection requests, trip invites, and shared ledgers.',
// };

// export default function FriendsPage() {
//   return <FriendsClient />;
// }
