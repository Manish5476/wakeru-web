'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { vendorApi } from '@/api/vendor';
import { masterApi } from '@/api/master';
import {
  useCreateServiceCatalogItem,
  useDeleteServiceCatalogItem,
  useMasterAmenities,
  useMasterCategoryItems,
  useMasterPriceUnits,
  useServiceBlueprints,
  useServiceTypes,
  useUpdateServiceCatalogItem,
  useUpdateVendorService,
  useVendorManageServices,
} from '@/hooks/useLocal';
import type { BusinessService, ServiceBlueprint } from '@/types/api';
import { DynamicSchemaForm, validateWebSchemaForm } from '@/features/vendor/DynamicSchemaForm';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Input } from '@/design-system/components/Input';
import { AppIcon } from '@/design-system/components/AppIcon';
import { useParams, useRouter } from 'next/navigation';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import { formatCurrency } from '@/lib/formatters';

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
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [editingService, setEditingService] = useState(false);
  const [editSvcName, setEditSvcName] = useState('');
  const [editSvcPrice, setEditSvcPrice] = useState('');
  const [editSvcPriceUnit, setEditSvcPriceUnit] = useState('');
  const [editSvcDesc, setEditSvcDesc] = useState('');
  const [editSvcCapacity, setEditSvcCapacity] = useState('');
  const [editSvcAvailable, setEditSvcAvailable] = useState(true);

  const { data: availableServiceTypes = [] } = useServiceTypes();
  const { data: masterPriceUnits = [] } = useMasterPriceUnits(serviceType);
  const { data: masterAmenities = [] } = useMasterAmenities();
  const { data: masterCategoryItems = [] } = useMasterCategoryItems('amenities');
  const { data: serviceBlueprints = [] } = useServiceBlueprints();
  const { data: managedServices = [], refetch: refetchManaged } =
    useVendorManageServices(id);
  const createCatalogServiceMutation = useCreateServiceCatalogItem();
  const updateVendorServiceMutation = useUpdateVendorService();
  const updateCatalogServiceMutation = useUpdateServiceCatalogItem();
  const deleteCatalogServiceMutation = useDeleteServiceCatalogItem();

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
  const displayServices = services.length > 0 ? services : managedServices;
  const selectedService = displayServices.find(
    (service) => service.id === selectedServiceId,
  );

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

      await vendorApi
        .createService(id, {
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
        })
        .catch(() =>
          createCatalogServiceMutation.mutateAsync({
            businessId: id,
            data: {
              serviceName: serviceName.trim(),
              serviceType: serviceType || 'other',
              basePriceMinor: priceMinor,
              currency: 'INR',
              priceUnit: priceUnit.trim() || 'per unit',
              description: description.trim() || undefined,
            },
          }),
        );

      setSuccess(`Service "${serviceName.trim()}" added successfully!`);
      setShowCreateForm(false);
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
      await deleteCatalogServiceMutation
        .mutateAsync({ serviceId, businessId: id })
        .catch(() => vendorApi.deleteService(serviceId));
      setSelectedServiceId(null);
      await reloadServices();
      void refetchManaged();
    } catch (err: unknown) {
      console.error(err);
      setError(extractErrMsg(err, 'Failed to delete service.'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Businesses
          </Button>
          <div>
            <h1 className="text-xl font-bold text-primary">Services &amp; pricing</h1>
            <p className="mt-1 text-xs text-secondary">
              Review the services travelers can book and their current prices.
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowCreateForm((open) => !open)}
          leftIcon={<AppIcon name={showCreateForm ? 'x' : 'plus'} size={14} />}
        >
          {showCreateForm ? 'Close form' : 'Add service'}
        </Button>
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

      {showCreateForm ? (
      <form onSubmit={handleCreateService} className="space-y-5 rounded-xl border border-default bg-surface p-4 shadow-sm">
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
      ) : null}

      {loading ? (
        <p className="text-secondary">Loading catalogue...</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-primary">Services</h2>
            <div className="flex items-center gap-3">
              {availableServiceTypes.length > 0 && (
                <span className="text-[11px] text-secondary">
                  Types: {availableServiceTypes.slice(0, 4).join(', ')}
                </span>
              )}
              {serviceBlueprints.length > 0 && (
                <span className="text-[11px] text-secondary">
                  · Blueprints: {serviceBlueprints.length}
                </span>
              )}
              {masterPriceUnits.length > 0 && (
                <span className="text-[11px] text-secondary">
                  · Units: {masterPriceUnits.slice(0, 3).map((u) => u.name || u.slug).join(', ')}
                </span>
              )}
              {(masterAmenities.length > 0 || masterCategoryItems.length > 0) && (
                <span className="text-[11px] text-secondary">
                  · Amenities: {masterAmenities.length || masterCategoryItems.length}
                </span>
              )}
              <span className="text-xs text-secondary">{displayServices.length} listed</span>
            </div>
          </div>

          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Service</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Type</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Price</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Capacity</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="!h-9 !px-2 !py-2">
                  <span className="sr-only">View details</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayServices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="!py-8 text-center text-xs text-secondary">
                    No services yet. Add a service to make it available for booking.
                  </TableCell>
                </TableRow>
              ) : (
                displayServices.map(service => {
                  const sName = service.serviceName || service.name || 'Unnamed';
                  const pMinor = service.basePriceMinor ?? service.priceMinor ?? 0;

                  return (
                    <TableRow
                      key={service.id}
                      tabIndex={0}
                      aria-selected={selectedServiceId === service.id}
                      onClick={() => setSelectedServiceId(service.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedServiceId(service.id);
                        }
                      }}
                      className="cursor-pointer outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset"
                      style={{
                        backgroundColor:
                          selectedServiceId === service.id
                            ? 'var(--token-semantic-colors-interaction-primary-soft)'
                            : undefined,
                      }}
                    >
                      <TableCell className="!px-3 !py-2">
                        <div className="flex items-center gap-3">
                          {service.imageUrl ? (
                            <Image
                              src={service.imageUrl}
                              alt={sName}
                              width={30}
                              height={30}
                              unoptimized
                              className="h-8 w-8 shrink-0 rounded-md border border-default object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-muted text-xs">
                              <AppIcon name="package" size={14} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-primary">{sName}</p>
                            <p className="mt-0.5 max-w-56 truncate text-[10px] text-tertiary">
                              {service.description || 'No description'}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="!px-3 !py-2">
                        <span className="rounded-full bg-surface-muted px-2 py-1 text-[10px] capitalize text-secondary">
                          {service.serviceType || 'other'}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap !px-3 !py-2">
                        <p className="text-xs font-semibold text-primary">
                          {formatCurrency(pMinor / 100, service.currency || 'INR')}
                        </p>
                        <p className="mt-0.5 text-[10px] text-tertiary">
                          {service.priceUnit || 'per unit'}
                        </p>
                      </TableCell>
                      <TableCell className="!px-3 !py-2 text-xs text-secondary">
                        {service.maxCapacity ?? service.capacity ?? '—'}
                      </TableCell>
                      <TableCell className="!px-3 !py-2">
                        <Badge
                          variant={service.status === 'paused' || service.isAvailable === false ? 'warning' : 'success'}
                          size="sm"
                        >
                          {service.status || (service.isAvailable === false ? 'Paused' : 'Available')}
                        </Badge>
                      </TableCell>
                      <TableCell className="!px-2 !py-2">
                        <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {selectedService ? (
        <BusinessDetailDrawer
          eyebrow={`Service details · ${selectedService.serviceType || 'other'}`}
          title={selectedService.serviceName || selectedService.name || 'Unnamed service'}
          subtitle={`Service ID ${selectedService.id}`}
          onClose={() => {
            setEditingService(false);
            setSelectedServiceId(null);
          }}
          headerActions={
            <Badge
              variant={selectedService.status === 'paused' || selectedService.isAvailable === false ? 'warning' : 'success'}
              size="sm"
            >
              {selectedService.status || (selectedService.isAvailable === false ? 'Paused' : 'Available')}
            </Badge>
          }
          footer={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingService(false);
                  setSelectedServiceId(null);
                }}
              >
                Close
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditSvcName(selectedService.serviceName || selectedService.name || '');
                  setEditSvcPrice(
                    String((selectedService.basePriceMinor ?? selectedService.priceMinor ?? 0) / 100),
                  );
                  setEditSvcPriceUnit(selectedService.priceUnit || 'per unit');
                  setEditSvcDesc(selectedService.description || '');
                  setEditSvcCapacity(
                    String(selectedService.maxCapacity ?? selectedService.capacity ?? ''),
                  );
                  setEditSvcAvailable(
                    selectedService.isAvailable !== false && selectedService.status !== 'paused',
                  );
                  setEditingService((v) => !v);
                }}
              >
                {editingService ? 'Cancel Edit' : 'Edit Service'}
              </Button>
              <Button variant="danger" size="sm" onClick={() => void handleDelete(selectedService.id)}>
                Delete service
              </Button>
            </>
          }
        >
          {editingService ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const numericPrice = Number.parseFloat(editSvcPrice);
                const capNum = editSvcCapacity ? Number.parseInt(editSvcCapacity, 10) : undefined;
                const payload = {
                  serviceName: editSvcName.trim() || undefined,
                  basePriceMinor: Number.isFinite(numericPrice)
                    ? Math.round(numericPrice * 100)
                    : undefined,
                  priceUnit: editSvcPriceUnit.trim() || undefined,
                  description: editSvcDesc.trim() || undefined,
                  maxCapacity:
                    capNum !== undefined && Number.isFinite(capNum) && capNum > 0
                      ? capNum
                      : undefined,
                  isAvailable: editSvcAvailable,
                  status: (editSvcAvailable ? 'published' : 'paused') as BusinessService['status'],
                };
                try {
                  await updateVendorServiceMutation
                    .mutateAsync({
                      serviceId: selectedService.id,
                      businessId: id,
                      data: payload,
                    })
                    .catch(() =>
                      updateCatalogServiceMutation.mutateAsync({
                        serviceId: selectedService.id,
                        businessId: id,
                        data: payload,
                      }),
                    );
                  setEditingService(false);
                  setSuccess('Service updated successfully.');
                  await reloadServices();
                  void refetchManaged();
                } catch (err) {
                  setError(extractErrMsg(err, 'Failed to update service.'));
                }
              }}
              className="space-y-3"
            >
              <Input
                label="Service Title"
                value={editSvcName}
                onChangeText={setEditSvcName}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Price (INR)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editSvcPrice}
                  onChangeText={setEditSvcPrice}
                  required
                />
                <Input
                  label="Price Unit"
                  value={editSvcPriceUnit}
                  onChangeText={setEditSvcPriceUnit}
                />
              </div>
              <Input
                label="Max Capacity"
                type="number"
                min="1"
                value={editSvcCapacity}
                onChangeText={setEditSvcCapacity}
              />
              <Input
                label="Description"
                value={editSvcDesc}
                onChangeText={setEditSvcDesc}
              />
              <label className="flex items-center gap-2 text-xs font-medium text-primary">
                <input
                  type="checkbox"
                  checked={editSvcAvailable}
                  onChange={(e) => setEditSvcAvailable(e.target.checked)}
                />
                Available for traveler bookings
              </label>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={
                    updateVendorServiceMutation.isPending ||
                    updateCatalogServiceMutation.isPending
                  }
                >
                  Save Service
                </Button>
              </div>
            </form>
          ) : (
          <div className="space-y-4">
            {selectedService.imageUrl ? (
              <Image
                src={selectedService.imageUrl}
                alt={selectedService.serviceName || selectedService.name || 'Service'}
                width={800}
                height={420}
                unoptimized
                className="h-44 w-full rounded-xl border border-default object-cover"
              />
            ) : null}

            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Price</dt>
                <dd className="mt-1 text-sm font-bold text-primary">
                  {formatCurrency(
                    (selectedService.basePriceMinor ?? selectedService.priceMinor ?? 0) / 100,
                    selectedService.currency || 'INR',
                  )}
                  <span className="ml-1 text-xs font-normal text-secondary">
                    {selectedService.priceUnit || 'per unit'}
                  </span>
                </dd>
              </div>
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Capacity</dt>
                <dd className="mt-1 text-sm font-semibold text-primary">
                  {selectedService.maxCapacity ?? selectedService.capacity ?? 'Not specified'}
                </dd>
              </div>
              {selectedService.totalInventory !== undefined ? (
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                  <dt className="text-[10px] uppercase tracking-wide text-tertiary">Inventory</dt>
                  <dd className="mt-1 text-sm font-semibold text-primary">{selectedService.totalInventory}</dd>
                </div>
              ) : null}
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Booking</dt>
                <dd className="mt-1 text-sm font-semibold text-primary">
                  {selectedService.instantBook ? 'Instant booking' : 'Request to book'}
                </dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Description</h3>
              <p className="whitespace-pre-wrap rounded-xl border p-3 text-sm leading-relaxed text-primary"
                style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                {selectedService.description || 'No description provided.'}
              </p>
            </section>

            {Array.isArray(selectedService.facilities) && selectedService.facilities.length > 0 ? (
              <section>
                <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Facilities &amp; amenities</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedService.facilities.map((facility) => (
                    <Badge key={facility} variant="secondary" size="sm">{facility}</Badge>
                  ))}
                </div>
              </section>
            ) : null}

            {selectedService.attributes && Object.keys(selectedService.attributes).length > 0 ? (
              <section>
                <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Additional attributes</h3>
                <dl className="space-y-2 rounded-xl border p-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                  {Object.entries(selectedService.attributes).map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 text-xs">
                      <dt className="capitalize text-secondary">{label.replace(/([A-Z])/g, ' $1')}</dt>
                      <dd className="text-right font-medium text-primary">
                        {Array.isArray(value) ? value.join(', ') : String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
          )}
        </BusinessDetailDrawer>
      ) : null}
    </div>
  );
}
