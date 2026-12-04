'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { vendorApi } from '@/api/vendor';
import { masterApi } from '@/api/master';
import type { BusinessService, ServiceBlueprint } from '@/types/api';
import { DynamicSchemaForm, validateWebSchemaForm } from '@/features/vendor/DynamicSchemaForm';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';
import { useParams, useRouter } from 'next/navigation';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

const CATEGORY_FACILITIES_MAP: Record<string, string[]> = {
  room: [
    'Air Conditioning',
    'Free High-Speed Wi-Fi',
    'Private Balcony / Terrace',
    'Sea / Mountain View',
    'Complimentary Breakfast',
    'Swimming Pool Access',
    'Attached Private Bath',
    'Smart TV / OTT',
    'Room Service',
    'Workstation / Desk',
  ],
  table: [
    'Outdoor Garden Seating',
    'Vegetarian Friendly',
    'Vegan Options Available',
    'Craft Cocktails / Bar',
    'Live Acoustic Music',
    'Air Conditioned Seating',
    'Romantic Candlelight Setup',
    'Valet Parking',
  ],
  menu_item: [
    'Chef Special',
    'Gluten-Free',
    'Organic Ingredients',
    'Spicy',
    'Beverage Included',
  ],
  rental_unit: [
    'Automatic Transmission',
    'Manual Transmission',
    'Safety Helmet Included',
    'Comprehensive Insurance',
    'Unlimited Kilometers',
    'Phone Mount & USB Charger',
    '24/7 Roadside Assistance',
  ],
  activity: [
    'Certified Instructor',
    'Safety Gear & Lifevests',
    'Complimentary Photos/Videos',
    'Beginner Friendly',
    'First Aid Certified',
  ],
  tour: [
    'Licensed Tour Guide',
    'Hotel Pickup & Drop',
    'Complimentary Refreshments',
    'Audio Tour Headsets',
    'Entry Tickets Included',
  ],
  package: [
    'All-Inclusive Stays',
    'Guided Excursions',
    'Airport Transfers',
    'Daily Meals Included',
  ],
  other: [
    'Instant Confirmation',
    'Flexible Rescheduling',
    'Family Friendly',
    'Multi-language Support',
  ],
};

function extractErrMsg(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: string } } }).response;
    if (resp?.data?.message) return resp.data.message;
  }
  return fallback;
}

export default function ServicesPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [services, setServices] = useState<BusinessService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [serviceName, setServiceName] = useState('');
  const [serviceType, setServiceType] = useState('room');
  const [price, setPrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('per night');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [maxCapacity, setMaxCapacity] = useState('2');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [customFacility, setCustomFacility] = useState('');
  const [blueprint, setBlueprint] = useState<ServiceBlueprint | null>(null);
  const [blueprintAttrs, setBlueprintAttrs] = useState<Record<string, unknown>>({});
  const [schemaErrors, setSchemaErrors] = useState<Record<string, string>>({});
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const slugMap: Record<string, string> = {
      room: 'hotel',
      table: 'restaurant',
      rental_unit: 'bike_rental',
      activity: 'activity_provider',
      tour: 'tour_guide',
    };
    const slug = slugMap[serviceType] || serviceType || 'hotel';
    masterApi
      .getBlueprintBySlug(slug)
      .then((res: unknown) => {
        const bp =
          res && typeof res === 'object' && 'data' in res
            ? (res as { data: ServiceBlueprint | null }).data
            : (res as ServiceBlueprint | null);
        setBlueprint(bp || null);
      })
      .catch(() => setBlueprint(null));
  }, [serviceType]);

  const handleTypeChange = (newType: string) => {
    setServiceType(newType);
    if (newType === 'room') setPriceUnit('per night');
    else if (newType === 'rental_unit') setPriceUnit('per day');
    else if (newType === 'table') setPriceUnit('cover charge');
    else if (newType === 'activity' || newType === 'tour') setPriceUnit('per person');
    else if (newType === 'menu_item') setPriceUnit('per portion');
    else setPriceUnit('per unit');

    setSelectedFacilities([]);
  };

  const availableFacilities = useMemo(() => {
    return CATEGORY_FACILITIES_MAP[serviceType] || CATEGORY_FACILITIES_MAP.other;
  }, [serviceType]);

  const toggleFacility = (facility: string) => {
    setSelectedFacilities(prev =>
      prev.includes(facility) ? prev.filter(f => f !== facility) : [...prev, facility]
    );
  };

  const handleAddCustomFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFacility.trim()) return;
    if (!selectedFacilities.includes(customFacility.trim())) {
      setSelectedFacilities(prev => [...prev, customFacility.trim()]);
    }
    setCustomFacility('');
  };

  const reloadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vendorApi.getServices(id);
      setServices(res.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load services.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    vendorApi
      .getServices(id)
      .then(res => {
        if (!active) return;
        setServices(res.data || []);
      })
      .catch(err => {
        console.error(err);
        if (active) setError('Failed to load services.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName.trim() || !price.trim()) return;

    const sErrs = validateWebSchemaForm(blueprint?.vendorFormSchema, blueprintAttrs);
    setSchemaErrors(sErrs);
    if (Object.keys(sErrs).length > 0) {
      setError('Please complete the required blueprint fields.');
      return;
    }

    setIsCreating(true);
    setError(null);
    setSuccess(null);
    try {
      const priceMinor = Math.round(parseFloat(price) * 100);
      const capacityNum = maxCapacity ? parseInt(maxCapacity, 10) : undefined;

      await vendorApi.createService(id, {
        serviceName: serviceName.trim(),
        name: serviceName.trim(),
        serviceType: serviceType || 'other',
        basePriceMinor: priceMinor,
        priceMinor,
        currency: 'INR',
        priceUnit: priceUnit.trim() || 'per unit',
        description: description.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        maxCapacity: Number.isNaN(capacityNum as number) ? undefined : capacityNum,
        facilities: selectedFacilities.length > 0 ? selectedFacilities : undefined,
        attributes: Object.keys(blueprintAttrs).length > 0 ? blueprintAttrs : undefined,
      });

      setSuccess(`Service "${serviceName.trim()}" added successfully!`);
      setServiceName('');
      setPrice('');
      setDescription('');
      setImageUrl('');
      setPreviewFailed(false);
      setMaxCapacity('2');
      setSelectedFacilities([]);
      setBlueprintAttrs({});
      setSchemaErrors({});
      await reloadServices();
    } catch (err: unknown) {
      console.error(err);
      setError(extractErrMsg(err, 'Failed to create service.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (serviceId: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return;
    try {
      await vendorApi.deleteService(serviceId);
      await reloadServices();
    } catch (err: unknown) {
      console.error(err);
      setError(extractErrMsg(err, 'Failed to delete service.'));
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Businesses
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Services &amp; Offerings Catalogue
            </h1>
            <p className="text-xs text-secondary mt-0.5">
              Add accommodations, rentals, tours, and dining packages with rich amenities and photos.
            </p>
          </div>
        </div>
      </div>

      <BusinessNavTabs businessId={id} activeTab="services" />

      {error && (
        <div className="p-3 bg-error/10 text-error rounded-md border border-error/20">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-success/10 text-success rounded-md border border-success/20">
          {success}
        </div>
      )}

      <form onSubmit={handleCreateService} className="space-y-5 p-5 border border-default rounded-xl bg-surface shadow-sm">
        <div className="border-b border-default pb-3">
          <h2 className="text-lg font-bold text-primary">
            + Add New Service or Offering
          </h2>
          <p className="text-xs text-secondary">
            Configure pricing, category-specific facilities, and visual representations for travelers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Service Name *"
            value={serviceName}
            onChange={e => setServiceName(e.target.value)}
            placeholder="e.g. Deluxe Sea-View Room, Yamaha Aerox 155, Scuba Intro Dive"
            required
          />

          <div>
            <label className="block text-sm font-medium mb-1">Service Type / Category *</label>
            <select
              value={serviceType}
              onChange={e => handleTypeChange(e.target.value)}
              className="w-full px-3 py-2 border border-default rounded-md bg-surface text-primary text-sm"
            >
              <option value="room">Room / Accommodation</option>
              <option value="table">Table Reservation / Dining</option>
              <option value="rental_unit">Rental Unit (Bike, Scooter, Car)</option>
              <option value="activity">Water Sports / Outdoor Activity</option>
              <option value="tour">Guided Tour / Sightseeing</option>
              <option value="package">Complete Experience Package</option>
              <option value="menu_item">Special Menu Item / Tasting</option>
              <option value="other">Other Custom Service</option>
            </select>
          </div>

          <Input
            label="Price (INR ₹) *"
            type="number"
            step="1"
            min="0"
            value={price}
            onChange={e => setPrice(e.target.value)}
            placeholder="e.g. 2400"
            required
          />

          <Input
            label="Price Unit"
            value={priceUnit}
            onChange={e => setPriceUnit(e.target.value)}
            placeholder="e.g. per night, per person, per 24 hours"
          />

          <Input
            label="Max Guests / Capacity"
            type="number"
            min="1"
            value={maxCapacity}
            onChange={e => setMaxCapacity(e.target.value)}
            placeholder="e.g. 2"
          />

          <Input
            label="Service Photo URL (optional)"
            value={imageUrl}
            onChange={e => {
              setImageUrl(e.target.value);
              setPreviewFailed(false);
            }}
            placeholder="https://images.unsplash.com/..."
          />
        </div>

        {imageUrl.trim() && !previewFailed && (
          <div className="flex items-center gap-3 p-3 bg-surface-muted rounded-lg">
            <Image
              src={imageUrl}
              alt="Preview"
              width={64}
              height={64}
              unoptimized
              className="w-16 h-16 object-cover rounded-md border border-default"
              onError={() => setPreviewFailed(true)}
            />
            <div className="text-xs text-secondary">
              <span className="font-semibold block text-primary">Photo Preview</span>
              This image will be showcased to travelers on the booking card and digital voucher.
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Service Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-default rounded-md bg-surface text-primary text-sm"
            placeholder="Detail what is included, check-in timings, policies, or gear provided..."
          />
        </div>

        <div className="space-y-2 pt-2 border-t border-default">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-primary">
              Facilities &amp; Included Amenities ({selectedFacilities.length} selected)
            </label>
            <span className="text-xs text-muted">
              Tap chips to toggle
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {availableFacilities.map((facility) => {
              const isSelected = selectedFacilities.includes(facility);
              return (
                <button
                  type="button"
                  key={facility}
                  onClick={() => toggleFacility(facility)}
                  className={`text-xs px-3 py-1.5 rounded-full transition-all border font-medium flex items-center gap-1 ${
                    isSelected
                      ? 'bg-primary text-inverse border-primary shadow-sm'
                      : 'bg-surface-muted text-secondary border-default hover:text-primary'
                  }`}
                >
                  <span>{isSelected ? '✓' : '+'}</span>
                  <span>{facility}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={customFacility}
              onChange={e => setCustomFacility(e.target.value)}
              placeholder="Add other custom amenity..."
              className="text-xs px-3 py-1.5 border border-default rounded-lg bg-surface text-primary flex-1 max-w-xs"
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomFacility(e);
                }
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAddCustomFacility} className="text-xs">
              + Add Amenity
            </Button>
          </div>
        </div>

        <DynamicSchemaForm
          title="Blueprint Category Attributes"
          schema={blueprint?.vendorFormSchema}
          values={blueprintAttrs}
          onChange={setBlueprintAttrs}
          errors={schemaErrors}
        />

        <div className="flex justify-end pt-3">
          <Button type="submit" variant="primary" disabled={isCreating}>
            {isCreating ? 'Adding Service...' : 'Add Service to Catalogue'}
          </Button>
        </div>
      </form>

      {loading ? (
        <p className="text-secondary">Loading catalogue...</p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-primary">
              Active Services ({services.length})
            </h2>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service / Image</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Facilities &amp; Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-secondary py-8">
                    No services found. Add your first service above to begin taking bookings.
                  </TableCell>
                </TableRow>
              ) : (
                services.map(service => {
                  const sName = service.serviceName || service.name || 'Unnamed';
                  const pMinor = service.basePriceMinor ?? service.priceMinor ?? 0;
                  const facilitiesList = Array.isArray(service.facilities) ? service.facilities : [];

                  return (
                    <TableRow key={service.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          {service.imageUrl ? (
                            <Image
                              src={service.imageUrl}
                              alt={sName}
                              width={40}
                              height={40}
                              unoptimized
                              className="w-10 h-10 object-cover rounded-lg border border-default shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-surface-muted flex items-center justify-center text-sm shrink-0">
                              #
                            </div>
                          )}
                          <span className="font-semibold text-sm">{sName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize px-2 py-0.5 text-xs rounded bg-surface-muted font-mono">
                          {service.serviceType || 'other'}
                        </span>
                      </TableCell>
                      <TableCell className="font-bold">
                        ₹{(pMinor / 100).toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-muted block">
                          {service.priceUnit || 'per unit'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-secondary">
                        {service.maxCapacity ? `${service.maxCapacity} guests` : '-'}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {service.description && (
                          <p className="text-xs text-secondary truncate mb-1">
                            {service.description}
                          </p>
                        )}
                        {facilitiesList.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {facilitiesList.slice(0, 3).map((f, i) => (
                              <span
                                key={i}
                                className="text-xs px-1.5 py-0.5 rounded bg-success/10 text-success border border-success/20"
                              >
                                {f}
                              </span>
                            ))}
                            {facilitiesList.length > 3 && (
                              <span className="text-xs text-muted">
                                +{facilitiesList.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="danger" size="sm" onClick={() => handleDelete(service.id)}>
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
