import React from 'react';
import type { Metadata } from 'next';
import { ReviewsClient } from './ReviewsClient';

export const metadata: Metadata = {
  title: 'Reviews & Feedback | TripSplit',
  description: 'Review submitted product feedback and ratings.',
};

export default function ReviewsPage() {
  return <ReviewsClient />;
}
