import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/axios";
import { toKg, toGrams, formatWeight } from "../../utils/weight";
import { toast } from '../../utils/toast';
import {
  Package,
  Truck,
  MapPin,
  DollarSign,
  Clock,
  Star,
  CheckCircle,
  AlertCircle,
  Info,
  RefreshCw,
  Filter,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Zap,
  Award,
  Send,
  ArrowLeft,
  MoreVertical,
  X,
  Ruler,
  Weight,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  StatusBadge,
  Skeleton,
  PageSkeleton,
  Modal,
} from "../../components";

interface WarehouseOption {
  id?: number | string;
  name: string;
  address?: string;
  city?: string;
  pincode?: string;
  phone?: string;
  is_registered?: boolean;
  is_default?: boolean;
}

interface CarrierRate {
  carrier_id: number | null;          // account id; null only for config-only carriers
  carrier_account_id?: number | null;
  carrier_account_key?: string;
  carrier_account_label?: string;
  carrier_display_name?: string;
  carrier_code: string;
  carrier_name: string;
  carrier_logo: string;
  service_code: string;
  service_name: string;
  has_live_rate?: boolean;            // false when the carrier has no quote API
  base_charge: number | null;
  fuel_surcharge: number | null;
  gst: number | null;
  cod_charge: number | null;
  insurance_charge: number | null;
  other_charges: number | null;
  total_charge: number | null;
  original_charge?: number | null;
  discount?: number | null;
  delivery_days: number;
  expected_delivery_date: string;
  features: string[];
  tracking_available: boolean;
  rating: number;
  success_rate: number;
  ranking_score: number;
  is_cheapest: boolean;
  is_fastest: boolean;
  is_free_shipping?: boolean;
  has_discount?: boolean;
  recommendation_reason?: string;
}

const parseProductDimensions = (dimensions: string | null | undefined): { length: number; width: number; height: number } | null => {
  if (!dimensions) return null;
  const parts = dimensions.includes('×') ? dimensions.split('×') : dimensions.split('x');
  if (parts.length === 3) {
    return {
      length: parseFloat(parts[0]?.trim()) || 0,
      width: parseFloat(parts[1]?.trim()) || 0,
      height: parseFloat(parts[2]?.trim()) || 0,
    };
  }
  return null;
};

const CreateShipment: React.FC = () => {
  const queryClient = useQueryClient();
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState<"package" | "couriers">("package");
  const [selectedCarrier, setSelectedCarrier] = useState<CarrierRate | null>(null);
  // Row the admin last activated. Purely visual feedback between tapping a row
  // and the confirmation modal appearing.
  const [activeRateKey, setActiveRateKey] = useState<string | null>(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string | null>(null);
  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<"price" | "time" | "rating" | "recommended">("price");
  const [filterPreset, setFilterPreset] = useState<"all" | "budget" | "fast" | "premium">("all");
  // Which provider to show. "all" keeps the full list.
  const [providerFilter, setProviderFilter] = useState<string>("all");

  // Package details (Step 1)
  const [packageWeight, setPackageWeight] = useState('');
  const [packageLength, setPackageLength] = useState('');
  const [packageWidth, setPackageWidth] = useState('');
  const [packageHeight, setPackageHeight] = useState('');

  // Fetch order details
  const { data: orderResponse, isLoading: orderLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const response = await api.get(`/orders/${orderId}`);
      return response.data;
    },
  });

  const order = orderResponse?.order;

  const PREFERRED_COURIER_META: Record<string, { name: string; bg: string; text: string; border: string; logo: string }> = {
    delhivery:   { name: 'Delhivery',   bg: 'bg-red-50',      text: 'text-red-700',     border: 'border-red-200',     logo: '/images/couriers/delhivery.svg' },
    shadowfax:   { name: 'Shadowfax',   bg: 'bg-blue-50',     text: 'text-blue-700',    border: 'border-blue-200',    logo: '/images/couriers/shadowfax.svg' },
    ekart:       { name: 'Ekart',       bg: 'bg-orange-50',   text: 'text-orange-700',  border: 'border-orange-200',  logo: '/images/couriers/ekart.svg' },
    bluedart:    { name: 'Blue Dart',   bg: 'bg-sky-50',      text: 'text-sky-700',     border: 'border-sky-200',     logo: '/images/couriers/bluedart.svg' },
    xpressbees:  { name: 'Xpressbees',  bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', logo: '/images/couriers/xpressbees.svg' },
  };
  const preferredCouriers: string[] = Array.isArray((order as any)?.metadata?.customer_preferences?.preferred_couriers)
    ? ((order as any).metadata.customer_preferences.preferred_couriers as string[])
    : [];

  // Fetch pickup location
  const { data: pickupLocation } = useQuery({
    queryKey: ["pickup-location"],
    queryFn: async () => {
      const response = await api.get("/shipping/multi-carrier/pickup-location");
      return response.data.data;
    },
  });

  // Fetch carrier warehouses when carrier is selected
  const { data: carrierWarehousesResponse, isLoading: warehousesLoading } = useQuery({
    queryKey: ["carrier-warehouses", selectedCarrier?.carrier_id],
    queryFn: async () => {
      if (!selectedCarrier?.carrier_id) return null;
      const response = await api.get(
        `/shipping/multi-carrier/carriers/${selectedCarrier.carrier_id}/warehouses`
      );
      return response.data || null;
    },
    enabled: !!selectedCarrier,
  });

  const carrierWarehouses = carrierWarehousesResponse?.data || [];
  const warehouseMetadata = {
    requirementType: carrierWarehousesResponse?.requirement_type,
    source: carrierWarehousesResponse?.source,
    note: carrierWarehousesResponse?.note,
  };

  // Auto-select warehouse
  useEffect(() => {
    if (selectedCarrier && !selectedWarehouse && carrierWarehouses.length > 0) {
      const registeredWarehouses = carrierWarehouses.filter((w: any) => w.is_registered);
      if (registeredWarehouses.length > 0) {
        setSelectedWarehouse(registeredWarehouses[0].id || registeredWarehouses[0].name);
        return;
      }
      const defaultWh = carrierWarehouses.find((w: any) => w.is_default);
      if (defaultWh) {
        setSelectedWarehouse(defaultWh.id || defaultWh.name);
      } else if (carrierWarehouses.length === 1) {
        setSelectedWarehouse(carrierWarehouses[0].id || carrierWarehouses[0].name);
      }
    }
  }, [selectedCarrier, carrierWarehouses, selectedWarehouse]);

  const forceRateRefresh = useRef(false);

  // Fetch shipping rates (only when in couriers step)
  const {
    data: ratesData,
    isLoading: ratesLoading,
    isFetching: ratesFetching,
    refetch: refetchRates,
  } = useQuery({
    queryKey: ["shipping-rates", orderId, step, packageWeight, packageLength, packageWidth, packageHeight],
    queryFn: async () => {
      if (!order) return null;
      const deliveryPincode = order.shipping_address?.pincode || order.shipping_address?.postal_code || order.delivery_pincode;
      const orderValue = order.total_amount;

      if (!deliveryPincode || !orderValue) {
        throw new Error("Missing required shipping information");
      }

      const isCOD = order.is_cod || order.payment_method === "cod";
      const isCODAdvance = order.is_cod_advance;
      const codAmount = isCOD && isCODAdvance && order.balance_amount
        ? order.balance_amount
        : (isCOD ? parseFloat(orderValue) : 0);

      const weightInGrams = packageWeight ? toGrams(parseFloat(packageWeight)) : calculateOrderWeight();
      const length = packageLength ? parseFloat(packageLength) : 30;
      const width = packageWidth ? parseFloat(packageWidth) : 20;
      const height = packageHeight ? parseFloat(packageHeight) : 10;

      const response = await api.post("/shipping/multi-carrier/rates/compare", {
        order_id: orderId,
        force_refresh: forceRateRefresh.current,
        pickup_pincode: pickupLocation?.pincode || "110001",
        delivery_pincode: deliveryPincode,
        weight: weightInGrams,
        // The parcel box must be sent with the quote, not just with the
        // booking. Carriers charge on max(dead, volumetric) weight, and the
        // volumetric figure is derived from these dimensions — omitting them
        // made the quote come back on dead weight while the AWB was charged on
        // the volumetric weight of the box, so the difference was debited from
        // the merchant account. These are the same values sent to
        // /shipping/multi-carrier/create, so the quote and the AWB agree.
        dimensions: { length, width, height },
        order_value: parseFloat(orderValue),
        payment_mode: isCOD ? "cod" : "prepaid",
        cod_amount: codAmount,
        items: order.order_items?.map((item: any) => ({
          product_id: item.product_id,
          name: item.product_name,
          weight: parseFloat(item.product?.weight || "0"),
          quantity: item.quantity,
          value: parseFloat(item.unit_price),
          dimensions: parseProductDimensions(item.product?.dimensions),
        })),
      });
      return response.data?.data || response.data;
    },
    enabled: step === "couriers" && !!order && !!pickupLocation,
    refetchOnMount: true,
    staleTime: 5 * 60 * 1000,
  });

  const handleRefreshRates = async () => {
    if (!pickupLocation || ratesFetching || forceRateRefresh.current) return;

    forceRateRefresh.current = true;
    try {
      await refetchRates({ throwOnError: true });
    } catch {
      toast.error("Could not refresh shipping rates. Try again.");
    } finally {
      forceRateRefresh.current = false;
    }
  };

  // Create shipment mutation
  const createShipmentMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post("/shipping/multi-carrier/create", data);
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      // The shipment query is what gates the Download/Generate label buttons.
      // Without this, navigating back hit the cached "no shipment" response
      // (30s refetch interval, 5min staleTime) and only a page reload made the
      // label buttons appear.
      queryClient.invalidateQueries({ queryKey: ['shipment', orderId] });
      const accountLabel = response?.data?.data?.carrier_account_label;
      toast.success(
        accountLabel
          ? `Shipment created successfully via ${accountLabel}`
          : 'Shipment created successfully!'
      );
      navigate(`/orders/${orderId}`);
    },
    onError: (error: any) => {
      // Read 'error' field first (contains actual API error), fallback to 'message' (generic)
      const errorMessage = error.response?.data?.error || error.response?.data?.message || "Failed to create shipment";
      toast.error(errorMessage);
    },
  });

  const calculateOrderWeight = () => {
    if (!order?.order_items) return 0;
    const result = order.order_items.reduce((total: number, item: any) => {
      const weight = parseFloat(item.product?.weight || "0");
      return total + weight * item.quantity;
    }, 0);
    return result;
  };

  const computeCombinedVolumetricDimensions = (items: any[]): { length: number; width: number; height: number } | null => {
    if (!items || items.length === 0) return null;

    let totalVolume = 0;
    let maxLength = 0;
    let maxWidth = 0;
    let maxHeight = 0;

    for (const item of items) {
      const quantity = item.quantity || 1;
      const dims = parseProductDimensions(item.product?.dimensions);

      if (dims && dims.length > 0 && dims.width > 0 && dims.height > 0) {
        const volume = dims.length * dims.width * dims.height;
        totalVolume += volume * quantity;
        maxLength = Math.max(maxLength, dims.length);
        maxWidth = Math.max(maxWidth, dims.width);
        maxHeight = Math.max(maxHeight, dims.height);
      } else {
        const defaultLength = 30;
        const defaultWidth = 20;
        const defaultHeight = 10;
        const volume = defaultLength * defaultWidth * defaultHeight;
        totalVolume += volume * quantity;
        maxLength = Math.max(maxLength, defaultLength);
        maxWidth = Math.max(maxWidth, defaultWidth);
        maxHeight = Math.max(maxHeight, defaultHeight);
      }
    }

    if (totalVolume <= 0 || maxLength <= 0 || maxWidth <= 0 || maxHeight <= 0) {
      return null;
    }

    const baseArea = maxLength * maxWidth;
    const combinedHeight = baseArea > 0 ? Math.round(totalVolume / baseArea * 100) / 100 : maxHeight;

    return {
      length: maxLength,
      width: maxWidth,
      height: combinedHeight,
    };
  };

  // Initialize package dimensions when order loads
  useEffect(() => {
    if (order?.order_items && step === "package") {
      const dims = computeCombinedVolumetricDimensions(order.order_items);
      if (dims) {
        setPackageLength(String(dims.length));
        setPackageWidth(String(dims.width));
        setPackageHeight(String(dims.height));
      } else {
        setPackageLength("30");
        setPackageWidth("20");
        setPackageHeight("10");
      }
      const weight = calculateOrderWeight();
      if (weight > 0) {
        setPackageWeight(toKg(weight).toFixed(2));
      }
    }
  }, [order, step]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Carrier prices may be null/0 when the carrier doesn't expose a live
  // rate API (e.g. Shadowfax). Render N/A in that case instead of "₹0".
  const formatCarrierPrice = (amount: number | null | undefined) => {
    if (amount == null || amount === 0) {
      return { display: "N/A", muted: true };
    }
    return { display: formatCurrency(amount), muted: false };
  };

  /**
   * Step 1 — the preset filter only. Provider chips are derived from this, so
   * their counts stay accurate and a provider never offers a chip that would
   * lead to an empty list.
   */
  const getPresetFilteredCarriers = (): CarrierRate[] => {
    if (!ratesData?.rates) return [];
    let carriers = [...ratesData.rates];

    // Apply preset filters
    if (filterPreset === "budget") {
      carriers = carriers.sort((a, b) => (a.total_charge ?? Infinity) - (b.total_charge ?? Infinity));
    } else if (filterPreset === "fast") {
      carriers = carriers.sort((a, b) => a.delivery_days - b.delivery_days);
    } else if (filterPreset === "premium") {
      carriers = carriers.filter((c) => c.rating >= 4.0 && c.success_rate >= 95);
    }

    return carriers;
  };

  // Filter and sort carriers
  const getFilteredCarriers = (): CarrierRate[] => {
    let carriers = getPresetFilteredCarriers();

    // Provider filter. Aggregators contribute most of the options — Shipway
    // alone can be 15 of 25 rows — so without this the list is dominated by a
    // single provider and the direct couriers are hard to reach.
    if (providerFilter !== "all") {
      carriers = carriers.filter(
        (c) => (c.carrier_name || c.carrier_code || "").toLowerCase() === providerFilter
      );
    }

    // Apply sorting. Null/0 total_charge means the carrier has no live rate —
    // sort those to the bottom of price-sorted lists.
    if (sortBy === "price") {
      carriers.sort((a, b) => (a.total_charge ?? Infinity) - (b.total_charge ?? Infinity));
    } else if (sortBy === "time") {
      carriers.sort((a, b) => a.delivery_days - b.delivery_days);
    } else if (sortBy === "rating") {
      carriers.sort((a, b) => b.rating - a.rating);
    } else {
      carriers.sort((a, b) => b.ranking_score - a.ranking_score);
    }

    return carriers;
  };

  const carriers = getFilteredCarriers();
  const recommended = carriers.find((c) => c.ranking_score === Math.max(...carriers.map((c) => c.ranking_score)));

  /**
   * Providers present after the preset filter, with their option counts.
   * Sorted by count descending so the biggest contributor leads, and
   * alphabetically within a count so the row order is stable between fetches.
   *
   * The logo is taken from the rate rows themselves rather than a local
   * name-to-slug map, so the chip follows whatever config/shipping-carriers.php
   * declares and there is no second place to keep in sync.
   */
  const providerOptions = (() => {
    const counts = new Map<string, { label: string; count: number; logo: string }>();

    getPresetFilteredCarriers().forEach((c) => {
      const label = c.carrier_name || c.carrier_code || "Other";
      const key = label.toLowerCase();
      const existing = counts.get(key);

      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label, count: 1, logo: c.carrier_logo || "" });
      }
    });

    // Built with forEach rather than spreading Map.entries() — the spread form
    // needs a downlevelIteration-capable target, which this project does not set.
    const options: Array<{ key: string; label: string; count: number; logo: string }> = [];
    counts.forEach((value, key) => options.push({ key, label: value.label, count: value.count, logo: value.logo }));

    return options.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  })();

  // ====================== Presentation helpers ======================
  // The filtering/sorting logic above is unchanged. Everything below only makes
  // the existing result list easier to read.

  const rateKey = (c: CarrierRate, i: number) => `${c.carrier_id ?? c.carrier_code}-${c.service_code}-${i}`;

  /**
   * Aggregators repeat their own name in the service label — Shipway returns
   * "Shipway Shadowfax (0.5kg)" under the provider "Shipway", so both lines of
   * the card read "Shipway" and the row looks like a duplicate of its
   * neighbours. Strip the redundant prefix so the courier name leads.
   */
  const serviceLabel = (c: CarrierRate): string => {
    const provider = (c.carrier_name || "").trim();
    const service = (c.service_name || "").trim();
    if (provider && service.toLowerCase().startsWith(provider.toLowerCase())) {
      return service.slice(provider.length).replace(/^[\s\-–—:|]+/, "").trim() || service;
    }
    return service || provider;
  };

  const providerLabel = (c: CarrierRate): string => (c.carrier_name || "").trim();

  const hasLiveRate = (c: CarrierRate) => c.total_charge != null && c.total_charge > 0;

  /**
   * Markers for the questions the list should answer on sight: which option is
   * recommended, which is cheapest, which is fastest. Only "recommended"
   * existed before, as a separate banner, so the other two had to be found by
   * scanning prices and day counts.
   */
  const liveCarriers = carriers.filter(hasLiveRate);
  const cheapestIndex = liveCarriers.length
    ? carriers.indexOf(
        liveCarriers.reduce((a, b) =>
          (a.total_charge ?? Infinity) <= (b.total_charge ?? Infinity) ? a : b
        )
      )
    : -1;
  const fastestIndex = liveCarriers.length
    ? carriers.indexOf(
        liveCarriers.reduce((a, b) =>
          (a.delivery_days ?? Infinity) <= (b.delivery_days ?? Infinity) ? a : b
        )
      )
    : -1;
  const recommendedIndex = recommended ? carriers.indexOf(recommended) : -1;

  const handleCarrierSelect = (carrier: CarrierRate) => {
    setSelectedCarrier(carrier);
    setShowShipmentModal(true);
  };

  const isIndiaPostManual = selectedCarrier?.carrier_code?.toUpperCase() === "INDIEPOST_MANUAL";
  const selectedWarehousePin = (carrierWarehouses as WarehouseOption[])
    .find((warehouse) => String(warehouse.id || warehouse.name) === String(selectedWarehouse))?.pincode;
  const manualPickupPin = selectedWarehousePin || pickupLocation?.pincode;
  const manualDeliveryPin = order?.shipping_address?.pincode || order?.shipping_address?.postal_code || order?.delivery_pincode;
  const quoteWeightGrams = packageWeight ? toGrams(parseFloat(packageWeight)) : calculateOrderWeight();
  const manualAccountId = selectedCarrier?.carrier_account_id ?? selectedCarrier?.carrier_id;
  const manualPaymentMode = order?.is_cod || order?.payment_method === "cod" ? "cod" : "prepaid";
  const manualQuote = useQuery({
    queryKey: ["india-post-manual-quote", manualAccountId, manualPickupPin, manualDeliveryPin, quoteWeightGrams, manualPaymentMode],
    queryFn: async () => {
      const response = await api.post(`/shipping/multi-carrier/carriers/${manualAccountId}/rate-card/preview`, {
        pickup_pincode: manualPickupPin,
        delivery_pincode: manualDeliveryPin,
        weight_grams: quoteWeightGrams,
        payment_mode: manualPaymentMode,
      });
      return response.data.data as { success: boolean; total_charge?: number; note?: string; service_code?: string };
    },
    enabled: showShipmentModal && isIndiaPostManual && !!manualAccountId && !!manualPickupPin && !!manualDeliveryPin && quoteWeightGrams > 0,
  });
  const manualCharge = manualQuote.data?.success ? manualQuote.data.total_charge : undefined;
  const manualQuoteReady = !manualQuote.isFetching && !manualQuote.isError && manualCharge != null;

  const handleCreateShipment = () => {
    if (!selectedCarrier) {
      toast.error("Please select a carrier");
      return;
    }
    const requiresWarehouse = carrierWarehouses.length > 0;
    if (requiresWarehouse && !selectedWarehouse) {
      toast.error("Please select a pickup warehouse");
      return;
    }

    if (isIndiaPostManual && !manualQuoteReady) {
      toast.error("No India Post Manual rate is available for this shipment");
      return;
    }

    const currentWeight = quoteWeightGrams;
    const currentLength = packageLength ? parseFloat(packageLength) : 30;
    const currentWidth = packageWidth ? parseFloat(packageWidth) : 20;
    const currentHeight = packageHeight ? parseFloat(packageHeight) : 10;

    const payload = {
      order_id: orderId,
      // Always send the exact account id when the rate came from a
      // materialized account. The code is only a fallback for config-only
      // carriers; sending a bare code would pick the default account.
      carrier_id: selectedCarrier.carrier_account_id ?? selectedCarrier.carrier_id ?? selectedCarrier.carrier_code,
      service_code: isIndiaPostManual ? manualQuote.data?.service_code : selectedCarrier.service_code,
      warehouse_id: selectedWarehouse,
      // Send null explicitly when the carrier has no live rate — backend
      // will use the rate card or set 0. Avoids sending the literal string
      // "N/A" or 0 as a real cost.
      shipping_cost: isIndiaPostManual ? manualCharge : (selectedCarrier.total_charge ?? null),
      weight: currentWeight,
      length: currentLength,
      width: currentWidth,
      height: currentHeight,
    };
    createShipmentMutation.mutate(payload);
  };

  // Loading state
  if (orderLoading) {
    return <PageSkeleton type="detail" />;
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Package className="h-16 w-16 text-gray-300 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-1">Order not found</h3>
        <Button variant="outline" onClick={() => navigate("/orders")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Orders
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24 lg:pb-0">
      <div className="max-w-7xl mx-auto space-y-3 md:space-y-6 p-3 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 bg-white p-3 md:p-4 rounded-lg shadow-sm border sticky top-0 z-40">
          <div className="flex items-center gap-2 md:gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(`/orders/${orderId}`)}
              className="hidden sm:flex"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/orders/${orderId}`)}
              className="sm:hidden p-2"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-lg md:text-2xl font-bold text-gray-900">Create Shipment</h1>
              <p className="text-xs md:text-sm text-gray-500">Order #{order.order_number}</p>
            </div>
          </div>
        </div>

        {/* Mobile Order Summary - Collapsible */}
        <div className="lg:hidden bg-white rounded-lg shadow-sm border overflow-hidden">
          <details className="group" open>
            <summary className="flex items-center justify-between p-3 cursor-pointer list-none bg-gray-50">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">Order #{order.order_number}</p>
                  <p className="text-xs text-gray-500">
                    {order.order_items?.length || 0} items • {formatCurrency(order.total_amount)}
                  </p>
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-400 group-open:rotate-180 transition-transform" />
            </summary>
            <div className="p-3 border-t space-y-3 text-sm">
              {/* Route Info */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center pt-1">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <div className="w-0.5 h-6 bg-gray-300" />
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-medium">Pickup From</p>
                      <p className="text-xs font-medium">{pickupLocation?.name || "Warehouse"}</p>
                      {pickupLocation?.city && <p className="text-[10px] text-gray-500">{pickupLocation.city}, {pickupLocation.state}</p>}
                      <p className="text-[10px] text-gray-500">{pickupLocation?.pincode || "110001"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-medium">Deliver To</p>
                      <p className="text-xs font-medium">
                        {order.shipping_address?.first_name && order.shipping_address?.last_name
                          ? `${order.shipping_address.first_name} ${order.shipping_address.last_name}`
                          : order.shipping_address?.name || order.user?.name || "Customer"}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {order.shipping_address?.address_line_1 || order.shipping_address?.address_1 || ""}
                      </p>
                      <p className="text-[10px] text-gray-500">{order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.postal_code || order.shipping_address?.pincode}</p>
                      <p className="text-[10px] text-gray-500">Phone: {order.shipping_address?.phone_country_code || ''}{order.shipping_address?.phone || order.user?.phone || "N/A"}</p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Items */}
              {order.order_items && order.order_items.length > 0 && (
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-medium mb-1">Items</p>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {order.order_items.map((item: any) => (
                      <div key={item.id} className="flex justify-between text-xs bg-gray-50 rounded px-2 py-1">
                        <span className="truncate flex-1 mr-2">{item.product_name} ×{item.quantity}</span>
                        <span className="font-medium">{formatCurrency(item.total_price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Payment */}
              <div className={`rounded-lg p-2.5 space-y-1.5 ${order.is_cod || order.payment_method === "cod" ? "bg-orange-50 border border-orange-200" : "bg-green-50 border border-green-200"}`}>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-gray-500 uppercase font-medium">Payment</p>
                  <Badge variant={order.is_cod || order.payment_method === "cod" ? "warning" : "success"} className="text-xs">
                    {order.is_cod || order.payment_method === "cod" ? "COD" : "PREPAID"}
                  </Badge>
                </div>
                <div className="text-xs space-y-0.5">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span><span>{formatCurrency(order.subtotal || 0)}</span>
                  </div>
                  {order.shipping_amount > 0 && (
                    <div className="flex justify-between text-gray-500">
                      <span>Shipping</span><span>{formatCurrency(order.shipping_amount)}</span>
                    </div>
                  )}
                  {order.tax_amount > 0 && (
                    <div className="flex justify-between text-gray-500">
                      <span>Tax</span><span>{formatCurrency(order.tax_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold pt-0.5 border-t border-current border-opacity-20">
                    <span>Total</span><span>{formatCurrency(order.total_amount)}</span>
                  </div>
                </div>
                {order.is_cod_advance && order.advance_amount > 0 && (
                  <div className="pt-1 border-t border-orange-200 text-xs">
                    <div className="flex justify-between text-green-700">
                      <span>Advance paid</span><span className="font-bold">-{formatCurrency(order.advance_amount)}</span>
                    </div>
                    <div className="flex justify-between text-orange-700 font-semibold">
                      <span>Collect on delivery</span><span>{formatCurrency(order.balance_amount || order.total_amount)}</span>
                    </div>
                  </div>
                )}
                {order.payment_status === "paid" && !order.is_cod && (
                  <p className="text-[10px] text-green-700 font-semibold text-center pt-0.5 border-t border-green-200">Fully paid online</p>
                )}
              </div>
            </div>
          </details>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Desktop Order Summary Sidebar */}
        <div className="hidden lg:block">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Order Number, Date & Status */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono text-gray-600">#{order.order_number}</span>
                  <StatusBadge status={order.status} size="sm" />
                </div>
                <p className="text-xs text-gray-400">
                  Placed {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              {/* Route Visualization */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center pt-1">
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-500 ring-4 ring-blue-100" />
                    <div className="w-0.5 h-8 bg-gradient-to-b from-blue-300 to-green-300 my-1" />
                    <div className="h-2.5 w-2.5 rounded-full bg-green-500 ring-4 ring-green-100" />
                  </div>
                  <div className="flex-1 space-y-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Pickup From</p>
                      <p className="font-medium text-gray-900">{pickupLocation?.name || "BookBharat Warehouse"}</p>
                      {pickupLocation?.address && <p className="text-xs text-gray-500">{pickupLocation.address}</p>}
                      <p className="text-xs text-gray-500">{pickupLocation?.city && pickupLocation?.state ? `${pickupLocation.city}, ${pickupLocation.state}` : ''} {pickupLocation?.pincode || "110001"}</p>
                      {pickupLocation?.phone && <p className="text-xs text-gray-500 mt-0.5">Phone: {pickupLocation.phone}</p>}
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Deliver To</p>
                      <p className="font-medium text-gray-900">
                        {order.shipping_address?.first_name && order.shipping_address?.last_name
                          ? `${order.shipping_address.first_name} ${order.shipping_address.last_name}`
                          : order.shipping_address?.name || order.user?.name || "Customer"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.shipping_address?.address_line_1 || order.shipping_address?.address_1 || order.shipping_address?.house_number || ""}
                        {order.shipping_address?.address_line_2 ? ", " + order.shipping_address.address_line_2 : ""}
                      </p>
                      {order.shipping_address?.village_city_area && order.shipping_address?.village_city_area !== (order.shipping_address?.city) && (
                        <p className="text-xs text-gray-500">{order.shipping_address.village_city_area}</p>
                      )}
                      <p className="text-xs text-gray-500">
                        {order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.postal_code || order.shipping_address?.pincode}
                      </p>
                      {order.shipping_address?.landmark && <p className="text-xs text-gray-500">Landmark: {order.shipping_address.landmark}</p>}
                      <p className="text-xs text-gray-500 mt-1">
                        <span className="font-medium">Phone:</span> {order.shipping_address?.phone_country_code || ''}{order.shipping_address?.phone || order.user?.phone || "N/A"}
                      </p>
                      {order.shipping_address?.whatsapp_number && order.shipping_address?.whatsapp_number !== order.shipping_address?.phone && (
                        <p className="text-xs text-gray-500">
                          <span className="font-medium">WhatsApp:</span> {order.shipping_address?.whatsapp_country_code || ''}{order.shipping_address.whatsapp_number}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Items List */}
              {order.order_items && order.order_items.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1.5">Items</p>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {order.order_items.map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between text-xs bg-gray-50 rounded-md px-2.5 py-1.5">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{item.product_name}</p>
                          <p className="text-gray-400">Qty: {item.quantity} × {formatCurrency(item.unit_price)}</p>
                        </div>
                        <span className="font-medium text-gray-700 ml-2">{formatCurrency(item.total_price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Package Info Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-50 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-gray-400">Weight</p>
                  <p className="text-lg font-bold text-gray-900">{formatWeight(ratesData?.shipment_details?.billable_weight || calculateOrderWeight())}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-gray-400">Shipping</p>
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(order.shipping_amount || 0)}</p>
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className={`rounded-lg p-3 space-y-2 ${order.is_cod || order.payment_method === "cod" ? "bg-orange-50 border border-orange-200" : "bg-green-50 border border-green-200"}`}>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Payment</p>
                  <Badge variant={order.is_cod || order.payment_method === "cod" ? "warning" : "success"}>
                    {order.is_cod || order.payment_method === "cod" ? "COD" : "PREPAID"}
                  </Badge>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Subtotal</span>
                    <span>{formatCurrency(order.subtotal || 0)}</span>
                  </div>
                  {order.shipping_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Shipping</span>
                      <span>{formatCurrency(order.shipping_amount)}</span>
                    </div>
                  )}
                  {order.tax_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Tax</span>
                      <span>{formatCurrency(order.tax_amount)}</span>
                    </div>
                  )}
                  {order.cod_charge > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">COD charge</span>
                      <span>{formatCurrency(order.cod_charge)}</span>
                    </div>
                  )}
                  {order.packaging_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Packaging</span>
                      <span>{formatCurrency(order.packaging_amount)}</span>
                    </div>
                  )}
                  {order.discount_amount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-{formatCurrency(order.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold pt-1 border-t border-current border-opacity-20">
                    <span>Total</span>
                    <span>{formatCurrency(order.total_amount)}</span>
                  </div>
                </div>
                {order.is_cod_advance && order.advance_amount > 0 && (
                  <div className="mt-2 pt-2 border-t border-orange-200 space-y-1 text-xs">
                    <div className="flex justify-between text-green-700">
                      <span>Advance paid</span>
                      <span className="font-bold">-{formatCurrency(order.advance_amount)}</span>
                    </div>
                    <div className="flex justify-between text-orange-700 font-semibold">
                      <span>Collect on delivery</span>
                      <span>{formatCurrency(order.balance_amount || order.total_amount)}</span>
                    </div>
                  </div>
                )}
                {order.payment_status === "paid" && !order.is_cod && (
                  <div className="mt-2 pt-2 border-t border-green-200">
                    <p className="text-xs text-green-700 font-semibold text-center">Fully paid online</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Step 1: Package Details */}
        {step === "package" && (
          <div className="lg:col-span-2 space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Package Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-500">
                  Enter the package weight and dimensions. These will be used to calculate shipping rates.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Weight className="h-4 w-4 inline mr-1" />
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      value={packageWeight}
                      onChange={(e) => setPackageWeight(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0.01"
                      step="0.01"
                      placeholder="e.g., 0.5"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Ruler className="h-4 w-4 inline mr-1" />
                      Length (cm)
                    </label>
                    <input
                      type="number"
                      value={packageLength}
                      onChange={(e) => setPackageLength(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      step="1"
                      placeholder="e.g., 30"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Ruler className="h-4 w-4 inline mr-1" />
                      Width (cm)
                    </label>
                    <input
                      type="number"
                      value={packageWidth}
                      onChange={(e) => setPackageWidth(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      step="1"
                      placeholder="e.g., 20"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Ruler className="h-4 w-4 inline mr-1" />
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      value={packageHeight}
                      onChange={(e) => setPackageHeight(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      step="1"
                      placeholder="e.g., 10"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => setStep("couriers")}
                    disabled={!packageWeight || !packageLength || !packageWidth || !packageHeight}
                  >
                    Continue to Courier Options
                    <ChevronDown className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: Courier Options */}
        {step === "couriers" && (
        <div className="lg:col-span-2 space-y-3">
          {/* Back button and header */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep("package")}
            >
              <ChevronUp className="h-4 w-4 mr-1" />
              Back to Package Details
            </Button>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-gray-900">Select Courier</h2>
              <p className="text-xs text-gray-500">
                Package: {packageWeight}kg • {packageLength}×{packageWidth}×{packageHeight}cm
              </p>
            </div>
          </div>

          {/* Toolbar — presets, sort and refresh on a single line */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
              {[
                { value: "all", label: "All", icon: Filter },
                { value: "budget", label: "Cheapest", icon: DollarSign },
                { value: "fast", label: "Fastest", icon: Zap },
                { value: "premium", label: "Reliable", icon: Award },
              ].map((preset) => {
                const Icon = preset.icon;
                const isActive = filterPreset === preset.value;
                return (
                  <button
                    key={preset.value}
                    onClick={() => setFilterPreset(preset.value as any)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      isActive
                        ? "bg-gray-900 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort couriers"
                className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-md bg-white text-gray-700"
              >
                <option value="recommended">Recommended first</option>
                <option value="price">Lowest price</option>
                <option value="time">Fastest delivery</option>
                <option value="rating">Best rated</option>
              </select>
              <button
                type="button"
                onClick={handleRefreshRates}
                disabled={!pickupLocation || ratesFetching}
                aria-busy={ratesFetching}
                className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-md border border-gray-200"
                title="Refresh rates"
                aria-label="Refresh rates"
              >
                <RefreshCw className={`h-4 w-4 ${ratesFetching ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Provider filter — aggregators dominate the option count, so this is
              the quickest way to compare one provider's services on their own */}
          {providerOptions.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 flex-shrink-0">Provider</span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1">
                <button
                  onClick={() => setProviderFilter("all")}
                  aria-pressed={providerFilter === "all"}
                  className={`flex-shrink-0 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
                    providerFilter === "all"
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  All
                  <span className="ml-1 opacity-60">{getPresetFilteredCarriers().length}</span>
                </button>

                {providerOptions.map((option) => {
                  const isActive = providerFilter === option.key;
                  return (
                    <button
                      key={option.key}
                      onClick={() => setProviderFilter(option.key)}
                      aria-pressed={isActive}
                      title={option.label}
                      className={`flex-shrink-0 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
                        isActive
                          ? "bg-gray-900 text-white border-gray-900"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <span className="max-w-[9rem] truncate">{option.label}</span>
                      <span className="ml-1.5 opacity-60">{option.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Summary — one line instead of four stat cards re-describing the list */}
          {ratesData?.summary && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-1 text-xs text-gray-500">
              <span>
                <span className="font-semibold text-gray-900">{carriers.length}</span> options
                {providerFilter !== "all" && carriers.length !== getPresetFilteredCarriers().length && (
                  <span className="text-gray-400">
                    {" "}
                    of {getPresetFilteredCarriers().length}
                  </span>
                )}
              </span>
              <span aria-hidden>·</span>
              <span>
                {formatCurrency(ratesData.summary.price_range.min)} –{" "}
                {formatCurrency(ratesData.summary.price_range.max)}
              </span>
              <span aria-hidden>·</span>
              <span>
                {ratesData.summary.delivery_range.min}–{ratesData.summary.delivery_range.max} days
              </span>
              <span aria-hidden>·</span>
              <span>avg {formatCurrency(ratesData.summary.average_price)}</span>
            </div>
          )}

          {/* Customer preference — compact, this is context not a call to action */}
          {preferredCouriers.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <Truck className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span className="text-xs font-medium text-amber-900 flex-shrink-0">
                Customer prefers
              </span>
              <div className="flex flex-wrap gap-1.5">
                {preferredCouriers.map((code) => {
                  const meta = PREFERRED_COURIER_META[code];
                  if (!meta) return null;
                  return (
                    <span
                      key={code}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-full border ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      <img
                        src={meta.logo}
                        alt=""
                        className="h-4 w-4 object-contain flex-shrink-0"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                      {meta.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Courier list — one dense, scannable row per option */}
          {ratesLoading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-gray-400" />
            </div>
          ) : carriers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 py-10 text-center">
              <Truck className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm text-gray-600">No courier options match these filters</p>
              <button
                onClick={() => {
                  setFilterPreset("all");
                  setProviderFilter("all");
                  setSortBy("price");
                }}
                className="mt-2 text-sm text-blue-600 hover:text-blue-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white divide-y divide-gray-100 overflow-hidden">
              {carriers.map((carrier, index) => {
                const key = rateKey(carrier, index);
                const isActive = activeRateKey === key;
                const isLive = hasLiveRate(carrier);
                const price = carrier.carrier_code?.toUpperCase() === "INDIEPOST_MANUAL" && carrier.total_charge != null
                  ? { display: formatCurrency(carrier.total_charge), muted: false }
                  : formatCarrierPrice(carrier.total_charge);
                const provider = providerLabel(carrier);

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!isLive}
                    onClick={() => {
                      setActiveRateKey(key);
                      handleCarrierSelect(carrier);
                    }}
                    className={`w-full flex items-center gap-3 px-3 sm:px-4 py-3 text-left transition-colors ${
                      isLive
                        ? isActive
                          ? "bg-blue-50 ring-1 ring-inset ring-blue-200"
                          : "hover:bg-gray-50"
                        : "bg-gray-50/60 cursor-not-allowed"
                    }`}
                  >
                    {/* Logo — a wide tile, because most carrier logos are
                        wordmarks (Delhivery is 5.9:1, DTDC 4.4:1). In a square
                        tile they render a few pixels tall and read as a smudge. */}
                    <div className="h-9 w-20 flex-shrink-0 rounded-md border border-gray-200 bg-white flex items-center justify-center overflow-hidden">
                      {carrier.carrier_logo ? (
                        <img
                          src={carrier.carrier_logo}
                          alt=""
                          className="max-h-6 max-w-[4.5rem] object-contain object-left"
                        />
                      ) : (
                        <Truck className="h-4 w-4 text-gray-300" />
                      )}
                    </div>

                    {/* Identity: the courier/service name leads, provider is context */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-sm font-medium truncate ${
                            isLive ? "text-gray-900" : "text-gray-400"
                          }`}
                        >
                          {serviceLabel(carrier)}
                        </span>

                        {index === recommendedIndex && (
                          <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            Recommended
                          </span>
                        )}
                        {index === cheapestIndex && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            Cheapest
                          </span>
                        )}
                        {index === fastestIndex && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200">
                            Fastest
                          </span>
                        )}
                        {!isLive && (
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                            No live rate
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 truncate text-xs text-gray-500">
                        {provider && <span>{provider}</span>}
                        {carrier.carrier_account_id != null && carrier.carrier_account_label && (
                          <span className="text-gray-400"> · {carrier.carrier_account_label}</span>
                        )}
                        {provider && carrier.delivery_days != null && <span aria-hidden> · </span>}
                        {carrier.delivery_days != null && (
                          <span>
                            {carrier.delivery_days} {carrier.delivery_days === 1 ? "day" : "days"}
                          </span>
                        )}
                        {carrier.expected_delivery_date && (
                          <span className="hidden sm:inline">
                            {" · "}
                            {new Date(carrier.expected_delivery_date).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Price */}
                    <div className="flex-shrink-0 text-right">
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          price.muted ? "text-gray-400" : "text-gray-900"
                        }`}
                      >
                        {price.display}
                      </p>
                      {carrier.has_discount && carrier.discount ? (
                        <p className="text-[11px] text-emerald-600">
                          Save {formatCurrency(carrier.discount)}
                        </p>
                      ) : null}
                    </div>

                    {isLive && <ChevronRight className="h-4 w-4 flex-shrink-0 text-gray-300" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      </div>
      </div>

      {/* Shipment Confirmation Modal */}
      <Modal
        open={showShipmentModal}
        onClose={() => {}}
        closeOnOverlayClick={false}
        title="Confirm Shipment"
        size="lg"
      >
        <div className="space-y-4">
          {/* Carrier Summary */}
          {selectedCarrier && (
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-blue-600 font-medium uppercase">Carrier</p>
                  <p className="font-semibold text-lg">{selectedCarrier.carrier_name}</p>
                  <p className="text-sm text-gray-600">{selectedCarrier.service_name}</p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-bold ${formatCarrierPrice(selectedCarrier.total_charge).muted ? 'text-gray-400' : 'text-blue-600'}`}>
                    {isIndiaPostManual
                      ? (manualQuote.isFetching ? "Calculating?" : manualQuoteReady ? formatCurrency(manualCharge!) : "Rate unavailable")
                      : formatCarrierPrice(selectedCarrier.total_charge).display}
                  </p>
                  {isIndiaPostManual ? (
                    !manualQuoteReady && !manualQuote.isFetching && manualQuote.data?.note && (
                      <p className="text-xs text-gray-600">{manualQuote.data.note}</p>
                    )
                  ) : <p className="text-xs text-gray-500">{selectedCarrier.delivery_days} days</p>}
                </div>
              </div>
            </div>
          )}

          {/* Warehouse Selection */}
          {carrierWarehouses.length > 0 && (
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Pickup Warehouse <span className="text-red-500">*</span></label>
              {warehousesLoading ? (
                <div className="text-sm text-gray-500 flex items-center gap-2 py-3">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                  Loading warehouses...
                </div>
              ) : carrierWarehouses.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {(carrierWarehouses as WarehouseOption[]).map((wh) => (
                    <button
                      key={wh.id || wh.name}
                      onClick={() => setSelectedWarehouse(String(wh.id || wh.name))}
                      className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                        selectedWarehouse === String(wh.id || wh.name)
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{wh.name}</p>
                            {wh.is_registered && (
                              <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Registered</span>
                            )}
                            {wh.is_default && (
                              <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Default</span>
                            )}
                          </div>
                          {wh.address && <p className="text-xs text-gray-500 mt-1">{wh.address}</p>}
                          {wh.city && wh.pincode && <p className="text-xs text-gray-500">{wh.city} - {wh.pincode}</p>}
                        </div>
                        {selectedWarehouse === String(wh.id || wh.name) && (
                          <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-yellow-600 bg-yellow-50 p-3 rounded">{warehouseMetadata.note || "No warehouses available"}</p>
              )}
            </div>
          )}

          {/* Shipment Summary */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Shipment Details</p>
            <div className="flex justify-between">
              <span className="text-gray-500">Order</span>
              <span className="font-medium">#{order.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Items</span>
              <span className="font-medium">{order.order_items?.length || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Weight</span>
              <span className="font-medium">{packageWeight ? `${packageWeight} kg` : formatWeight(calculateOrderWeight())}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Dimensions</span>
              <span className="font-medium">{packageLength}×{packageWidth}×{packageHeight} cm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment</span>
              <Badge variant={order.is_cod || order.payment_method === "cod" ? "warning" : "success"}>
                {order.is_cod || order.payment_method === "cod" ? "COD" : "Prepaid"}
              </Badge>
            </div>
            {order.is_cod_advance && order.advance_amount > 0 && (
              <div className="flex justify-between text-orange-700">
                <span>Collect on delivery</span>
                <span className="font-bold">{formatCurrency(order.balance_amount || order.total_amount)}</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                setShowShipmentModal(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                handleCreateShipment();
              }}
              disabled={createShipmentMutation.isPending || (carrierWarehouses.length > 0 && !selectedWarehouse) || (isIndiaPostManual && !manualQuoteReady)}
              loading={createShipmentMutation.isPending}
            >
              <Send className="h-4 w-4 mr-2" />
              Confirm & Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CreateShipment;
