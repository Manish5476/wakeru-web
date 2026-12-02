import { fetchClient } from './client';

export const masterApi = {
  getCategories: () => fetchClient('/master/categories'),
  getBusinessCategories: () => fetchClient('/master/business-categories'),
  getAmenities: (category?: string) => fetchClient('/master/amenities', { params: { category } }),
  getDestinations: () => fetchClient('/master/destinations'),
  getBlueprints: () => fetchClient('/master/blueprints'),
  getBlueprintBySlug: (slug: string) =>
    fetchClient(`/master/blueprints/${encodeURIComponent(slug)}`),
};

export const servicesApi = {
  getServiceTypes: (category: string) => fetchClient('/services/types', { params: { category } }),
};
