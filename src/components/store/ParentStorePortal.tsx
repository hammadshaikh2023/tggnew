/**
 * The Great Garden School OS - Phase 21B
 * Parent School Store Portal
 * Allows parents to select authorized children, review required bundles,
 * check size charts, order uniforms & books, track collections, and submit returns.
 */

import React, { useState } from 'react';
import {
  User,
  ShoppingBag,
  Package,
  BookOpen,
  Shirt,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  QrCode,
  ArrowRight,
  Plus,
  Minus,
  Trash2,
  RotateCcw,
  AlertCircle,
  ChevronRight,
  Ruler,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  SchoolStoreProduct,
  SchoolStoreProductVariant,
  SchoolStoreBundle,
  SchoolStoreOrder,
  UniformSizeChart,
} from '../../types/store';
import { storeCatalogService } from '../../services/store/storeCatalogService';
import { storeVariantService } from '../../services/store/storeVariantService';
import { storeBundleService } from '../../services/store/storeBundleService';
import { storeSizeChartService } from '../../services/store/storeSizeChartService';
import { storeOrderService } from '../../services/store/storeOrderService';
import { storeReturnService } from '../../services/store/storeReturnService';
import { storeOutletService } from '../../services/store/storeOutletService';
import { MoneyUtil } from '../../utils/money';

interface ParentPortalProps {
  session?: UserSession | null;
  onNavigateTab?: (tab: string) => void;
}

export const ParentStorePortal: React.FC<ParentPortalProps> = ({ session, onNavigateTab }) => {
  // Linked children for the logged-in parent
  const children = [
    { id: 'stu-101', name: 'Liam Johnson', grade: 'Grade 9', rollNo: 'TGG-2024-00101' },
    { id: 'stu-102', name: 'Maya Patel', grade: 'Grade 9', rollNo: 'TGG-2024-00102' },
  ];

  const [selectedChildId, setSelectedChildId] = useState(children[0].id);
  const selectedChild = children.find((c) => c.id === selectedChildId) || children[0];

  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'bundles' | 'orders' | 'returns'>('catalog');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<Array<{ variant: SchoolStoreProductVariant; product: SchoolStoreProduct; quantity: number }>>([]);
  const [selectedCollectionWindow, setSelectedCollectionWindow] = useState('win-1');
  const [pickupDate, setPickupDate] = useState('2026-10-15');
  const [activeSizeChartModal, setActiveSizeChartModal] = useState<UniformSizeChart | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState<any>('INCORRECT_SIZE');
  const [returnDescription, setReturnDescription] = useState('');

  const products = storeCatalogService.getProducts({ onlyPublished: true });
  const variants = storeVariantService.getVariants();
  const bundles = storeBundleService.getBundles({ publicationState: 'PUBLISHED' });
  const sizeCharts = storeSizeChartService.getSizeCharts();
  const outlets = storeOutletService.getOutlets({ status: 'ACTIVE' });
  const mainOutlet = outlets[0] || { id: 'str-out-01', collectionWindows: [] };

  const parentOrders = storeOrderService.getOrders({
    beneficiaryStudentId: selectedChild.id,
  });

  const addToCart = (variant: SchoolStoreProductVariant, product: SchoolStoreProduct) => {
    const existingIndex = cart.findIndex((c) => c.variant.id === variant.id);
    const canonicalStock = storeVariantService.getCanonicalStock(variant.id);

    const currentQtyInCart = existingIndex !== -1 ? cart[existingIndex].quantity : 0;
    if (canonicalStock.availableStock <= currentQtyInCart) {
      setNotification(`Cannot add more: Available stock for "${variant.variantName}" is ${canonicalStock.availableStock}.`);
      return;
    }

    if (existingIndex !== -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([...cart, { variant, product, quantity: 1 }]);
    }
    setNotification(`Added "${product.name} (${variant.variantName})" to bag.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const addBundleToCart = (bundle: SchoolStoreBundle) => {
    let addedCount = 0;
    for (const item of bundle.items) {
      const variant = storeVariantService.getVariantById(item.variantId);
      const product = storeCatalogService.getProductById(item.productId);
      if (variant && product) {
        addToCart(variant, product);
        addedCount++;
      }
    }
    setNotification(`Added all ${addedCount} items from bundle "${bundle.name}" to cart.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const cartTotalMinor = cart.reduce((sum, item) => sum + item.variant.standardPriceMinor * item.quantity, 0);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    try {
      const windowObj = mainOutlet.collectionWindows.find((w) => w.id === selectedCollectionWindow);
      const newOrder = storeOrderService.placeOrder(
        {
          outletId: mainOutlet.id,
          orderSource: 'PARENT_PORTAL',
          customerId: session?.userId || 'par-501',
          customerName: session?.fullName || 'Robert Johnson',
          customerType: 'PARENT',
          beneficiaryStudentId: selectedChild.id,
          beneficiaryStudentName: selectedChild.name,
          gradeLevel: selectedChild.grade,
          paymentMethod: 'ONLINE_CARD',
          collectionWindow: {
            date: pickupDate,
            windowLabel: windowObj?.label || 'Standard Pickup Window',
          },
          items: cart.map((i) => ({
            variantId: i.variant.id,
            quantity: i.quantity,
          })),
        },
        session
      );

      setCart([]);
      setActiveSubTab('orders');
      setNotification(`Order placed! Order Reference: ${newOrder.orderNumber}. Pickup Token: ${newOrder.verificationToken}`);
    } catch (e: any) {
      setNotification(`Checkout error: ${e.message}`);
    }
  };

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrderId) return;

    const order = storeOrderService.getOrderById(returnOrderId);
    if (!order) return;

    try {
      const ret = storeReturnService.requestReturn(
        {
          orderId: order.id,
          reason: returnReason,
          description: returnDescription,
          items: order.items.map((i) => ({
            orderLineId: i.id,
            variantId: i.variantId,
            productName: i.productName,
            quantity: 1,
            refundAmountMinor: i.unitPriceMinor,
          })),
        },
        session
      );

      setReturnOrderId(null);
      setReturnDescription('');
      setNotification(`Return request ${ret.returnNumber} submitted for review.`);
    } catch (e: any) {
      setNotification(`Error: ${e.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Child Selector & Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-emerald-950 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-800 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Parent Store Portal</h2>
            <p className="text-xs text-slate-400">Order official uniforms, stationery, textbooks & supplies for your children.</p>
          </div>
        </div>

        {/* Child Selector */}
        <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl p-2 w-full md:w-auto">
          <span className="text-xs text-slate-400 pl-2">Child:</span>
          <select
            value={selectedChildId}
            onChange={(e) => setSelectedChildId(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.grade})
              </option>
            ))}
          </select>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('catalog')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeSubTab === 'catalog'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Uniforms & Catalog</span>
        </button>

        <button
          onClick={() => setActiveSubTab('bundles')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeSubTab === 'bundles'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Required Supply Bundles ({selectedChild.grade})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeSubTab === 'orders'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Orders & Pickup Tokens ({parentOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('returns')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeSubTab === 'returns'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Returns & Exchanges</span>
        </button>
      </div>

      {/* 1. Catalog Tab */}
      {activeSubTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Products Column */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['all', 'Uniforms', 'Textbooks', 'Stationery', 'Accessories', 'Merchandise'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                    selectedCategory === cat
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products
                .filter((p) => selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase())
                .map((prod) => {
                  const prodVariants = variants.filter((v) => v.productId === prod.id);
                  const chart = prod.uniformDetails?.sizeChartId
                    ? sizeCharts.find((c) => c.id === prod.uniformDetails?.sizeChartId)
                    : null;

                  return (
                    <div
                      key={prod.id}
                      className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                              {prod.category}
                            </span>
                            <h3 className="text-sm font-bold text-white mt-1">{prod.name}</h3>
                          </div>
                          {chart && (
                            <button
                              onClick={() => setActiveSizeChartModal(chart)}
                              className="px-2 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded text-[11px] font-medium border border-slate-800 flex items-center gap-1 transition"
                            >
                              <Ruler className="w-3 h-3 text-emerald-400" />
                              <span>Size Chart</span>
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2">{prod.description}</p>
                      </div>

                      {/* Variant Selector */}
                      <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5">
                        <span className="text-[11px] text-slate-400 font-medium block">Choose Size / Variant:</span>
                        <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto">
                          {prodVariants.map((v) => {
                            const stock = storeVariantService.getCanonicalStock(v.id);
                            return (
                              <button
                                key={v.id}
                                disabled={stock.availableStock <= 0}
                                onClick={() => addToCart(v, prod)}
                                className={`p-2 rounded-lg text-left flex items-center justify-between text-xs transition ${
                                  stock.availableStock > 0
                                    ? 'bg-slate-950 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-700 text-slate-200'
                                    : 'bg-slate-950/40 border border-slate-900 text-slate-600 cursor-not-allowed'
                                }`}
                              >
                                <span>{v.variantName}</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-emerald-400">
                                    ${(v.standardPriceMinor / 100).toFixed(2)}
                                  </span>
                                  {stock.availableStock > 0 ? (
                                    <span className="text-[10px] text-emerald-500 font-mono">In Stock</span>
                                  ) : (
                                    <span className="text-[10px] text-red-500 font-mono">Out of Stock</span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Cart & Pickup Details Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">Shopping Bag</h3>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  For: {selectedChild.name}
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  Your bag is empty. Select items to order.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {cart.map((item) => (
                    <div
                      key={item.variant.id}
                      className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div className="pr-2 flex-1">
                        <div className="font-semibold text-white truncate">{item.product.name}</div>
                        <div className="text-[11px] text-slate-400">{item.variant.variantName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-emerald-400 font-bold">
                          ${((item.variant.standardPriceMinor * item.quantity) / 100).toFixed(2)}
                        </span>
                        <button
                          onClick={() => setCart(cart.filter((c) => c.variant.id !== item.variant.id))}
                          className="text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Collection Options */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-medium block mb-1">
                    Pickup Window (Main Campus Shop)
                  </label>
                  <select
                    value={selectedCollectionWindow}
                    onChange={(e) => setSelectedCollectionWindow(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {mainOutlet.collectionWindows.map((win) => (
                      <option key={win.id} value={win.id}>
                        {win.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 font-medium block mb-1">
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex justify-between items-center text-sm font-bold text-white pt-2 border-t border-slate-800">
                  <span>Total Amount</span>
                  <span className="font-mono text-emerald-400">${(cartTotalMinor / 100).toFixed(2)}</span>
                </div>

                <button
                  disabled={cart.length === 0}
                  onClick={handleCheckout}
                  className={`w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                    cart.length > 0
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>Confirm Order & Pay Online</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Bundles Tab */}
      {activeSubTab === 'bundles' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Recommended Academic Packs for {selectedChild.grade}</h3>
              <p className="text-xs text-slate-400">Curriculum-aligned textbook and stationery bundles configured for the school term.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bundles.map((b) => (
              <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                      {b.bundleType} PACK
                    </span>
                    <h4 className="text-base font-bold text-white mt-1">{b.name}</h4>
                    <span className="text-xs text-slate-400">{b.term}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 line-through block">
                      ${(b.items.reduce((sum, i) => sum + i.unitPriceSnapshotMinor * i.quantity, 0) / 100).toFixed(2)}
                    </span>
                    <span className="text-lg font-mono font-bold text-emerald-400">
                      ${(b.bundlePriceMinor / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-800/80 rounded-lg p-3 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-300 block uppercase tracking-wider">
                    Included Components ({b.items.length}):
                  </span>
                  <div className="space-y-1.5 text-xs text-slate-400">
                    {b.items.map((i, idx) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="truncate pr-2">• {i.productName} ({i.variantName})</span>
                        <span className="font-mono font-bold text-white">x{i.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => addBundleToCart(b)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Entire Bundle to Bag</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Orders & Pickup Tokens Tab */}
      {activeSubTab === 'orders' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {parentOrders.length === 0 ? (
              <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-xs">
                No orders placed yet for {selectedChild.name}.
              </div>
            ) : (
              parentOrders.map((ord) => (
                <div key={ord.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">{ord.orderNumber}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                            ord.orderStatus === 'COLLECTED'
                              ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                              : ord.orderStatus === 'READY_FOR_COLLECTION'
                              ? 'bg-cyan-950 border-cyan-800 text-cyan-300 animate-pulse'
                              : 'bg-amber-950 border-amber-800 text-amber-300'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">Placed on {new Date(ord.createdAt).toLocaleDateString()}</span>
                    </div>

                    {/* Non-guessable Opaque Pickup Token */}
                    <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-emerald-400" />
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase">Pickup Token</span>
                        <span className="font-mono text-sm font-bold text-emerald-400">{ord.verificationToken}</span>
                      </div>
                    </div>
                  </div>

                  {/* Order lines */}
                  <div className="space-y-1 text-xs">
                    {ord.items.map((line) => (
                      <div key={line.id} className="flex justify-between text-slate-300">
                        <span>{line.productName} ({line.variantName}) x{line.quantity}</span>
                        <span className="font-mono text-white">${(line.totalMinor / 100).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">
                      Window: {ord.collectionWindow?.windowLabel || 'Counter Pickup'}
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      Total: ${(ord.totalMinor / 100).toFixed(2)}
                    </span>
                  </div>

                  {/* Return Button if collected */}
                  {ord.orderStatus === 'COLLECTED' && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setReturnOrderId(ord.id);
                          setActiveSubTab('returns');
                        }}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-medium flex items-center gap-1 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Request Return or Size Exchange</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. Returns & Exchanges Tab */}
      {activeSubTab === 'returns' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Submit Return / Exchange Request</h3>
            <p className="text-xs text-slate-400">
              Items must be unworn with original tags attached. Returns are formally inspected at the store counter before restocking and refund.
            </p>

            <form onSubmit={handleSubmitReturn} className="space-y-4 max-w-lg">
              <div>
                <label className="text-xs text-slate-300 block mb-1">Select Collected Order</label>
                <select
                  value={returnOrderId || ''}
                  onChange={(e) => setReturnOrderId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                  required
                >
                  <option value="">-- Choose Order --</option>
                  {parentOrders
                    .filter((o) => o.orderStatus === 'COLLECTED')
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} (${(o.totalMinor / 100).toFixed(2)})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Reason for Return / Exchange</label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                >
                  <option value="INCORRECT_SIZE">Incorrect Size (Requesting Exchange)</option>
                  <option value="DAMAGED_PRODUCT">Damaged or Defective Item</option>
                  <option value="WRONG_ITEM">Wrong Item Received</option>
                  <option value="UNUSED_STATIONERY">Unused Eligible Stationery</option>
                  <option value="EDITION_MISMATCH">Book Edition Mismatch</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Details & Size Requested</label>
                <textarea
                  rows={3}
                  value={returnDescription}
                  onChange={(e) => setReturnDescription(e.target.value)}
                  placeholder="e.g. Need to exchange Size 34 for Size 36 Oxford shirt."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                  required
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
              >
                Submit Return Request
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Size Chart Modal */}
      {activeSizeChartModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Ruler className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">{activeSizeChartModal.name}</h3>
              </div>
              <button
                onClick={() => setActiveSizeChartModal(null)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Close
              </button>
            </div>

            <p className="text-xs text-slate-400">{activeSizeChartModal.measurementGuideNotes}</p>

            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-2.5">Size</th>
                    <th className="p-2.5">Chest ({activeSizeChartModal.unit})</th>
                    <th className="p-2.5">Waist ({activeSizeChartModal.unit})</th>
                    <th className="p-2.5">Height Range</th>
                    <th className="p-2.5">Age Guide</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {activeSizeChartModal.sizeRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-900/50">
                      <td className="p-2.5 font-bold text-white">{r.sizeLabel}</td>
                      <td className="p-2.5">{r.chest || '-'}</td>
                      <td className="p-2.5">{r.waist || '-'}</td>
                      <td className="p-2.5">{r.heightMin ? `${r.heightMin}-${r.heightMax} cm` : '-'}</td>
                      <td className="p-2.5 text-slate-400">{r.ageGuide || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              onClick={() => setActiveSizeChartModal(null)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
