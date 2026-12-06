/**
 * The Great Garden School OS - Phase 21B
 * School Store Counter Point-of-Sale (POS) Terminal
 */

import React, { useState } from 'react';
import {
  Search,
  Barcode,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Printer,
  CreditCard,
  Banknote,
  Receipt,
  RotateCcw,
  User,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { SchoolStoreProduct, SchoolStoreProductVariant, SchoolStoreOrder } from '../../types/store';
import { storeCatalogService } from '../../services/store/storeCatalogService';
import { storeVariantService } from '../../services/store/storeVariantService';
import { storeOrderService } from '../../services/store/storeOrderService';
import { storeFinanceBridge } from '../../services/store/storeFinanceBridge';
import { storeFulfillmentService } from '../../services/store/storeFulfillmentService';
import { MoneyUtil } from '../../utils/money';

interface POSTerminalProps {
  session?: UserSession | null;
  onOrderCompleted?: (order: SchoolStoreOrder) => void;
}

interface CartItem {
  variant: SchoolStoreProductVariant;
  product: SchoolStoreProduct;
  quantity: number;
}

export const SchoolStorePOSTerminal: React.FC<POSTerminalProps> = ({ session, onOrderCompleted }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerType, setCustomerType] = useState<'GUEST' | 'STUDENT' | 'STAFF'>('GUEST');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [studentId, setStudentId] = useState('stu-101');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'INVOICE'>('CASH');
  const [completedOrder, setCompletedOrder] = useState<SchoolStoreOrder | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const products = storeCatalogService.getProducts({ onlyPublished: true });
  const variants = storeVariantService.getVariants();
  const categories = ['all', ...storeCatalogService.getCategories()];

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'all' && p.category.toLowerCase() !== selectedCategory.toLowerCase()) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.productCode.toLowerCase().includes(q);
    }
    return true;
  });

  // Handle barcode scanning / SKU submission
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!barcodeInput.trim()) return;

    const trimmed = barcodeInput.trim();
    // Try barcode first, then SKU
    let variant = storeVariantService.getVariantByBarcode(trimmed);
    if (!variant) {
      variant = storeVariantService.getVariantBySku(trimmed);
    }

    if (!variant) {
      setErrorMessage(`No variant found matching Barcode/SKU: "${trimmed}".`);
      return;
    }

    const product = storeCatalogService.getProductById(variant.productId);
    if (!product) {
      setErrorMessage(`Product not found for variant ${variant.variantName}.`);
      return;
    }

    addToCart(variant, product);
    setBarcodeInput('');
  };

  const addToCart = (variant: SchoolStoreProductVariant, product: SchoolStoreProduct) => {
    setErrorMessage(null);
    const existingIndex = cart.findIndex((item) => item.variant.id === variant.id);

    // Check canonical stock
    const canonicalStock = storeVariantService.getCanonicalStock(variant.id);
    const currentQtyInCart = existingIndex !== -1 ? cart[existingIndex].quantity : 0;

    if (canonicalStock.availableStock <= currentQtyInCart) {
      setErrorMessage(`Cannot add more. Canonical stock for "${variant.variantName}" is ${canonicalStock.availableStock}.`);
      return;
    }

    if (existingIndex !== -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([...cart, { variant, product, quantity: 1 }]);
    }
  };

  const updateCartQty = (variantId: string, delta: number) => {
    setErrorMessage(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.variant.id === variantId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variant.id !== variantId));
  };

  const clearCart = () => {
    setCart([]);
    setErrorMessage(null);
  };

  // Minor units calculations using MoneyUtil
  const subtotalMinor = cart.reduce((sum, item) => {
    const unitPrice = customerType === 'STAFF' && item.variant.staffPriceMinor
      ? item.variant.staffPriceMinor
      : item.variant.standardPriceMinor;
    return sum + unitPrice * item.quantity;
  }, 0);

  const totalMinor = subtotalMinor; // 0% tax for school stationery/uniform

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setErrorMessage(null);

    try {
      const order = storeOrderService.placeOrder(
        {
          outletId: 'str-out-01',
          orderSource: 'COUNTER_POS',
          customerId: customerType === 'GUEST' ? 'guest-pos' : studentId,
          customerName: customerType === 'GUEST' ? customerName : (studentId === 'stu-101' ? 'Liam Johnson' : 'Maya Patel'),
          customerType,
          beneficiaryStudentId: customerType === 'STUDENT' ? studentId : undefined,
          beneficiaryStudentName: customerType === 'STUDENT' ? (studentId === 'stu-101' ? 'Liam Johnson' : 'Maya Patel') : undefined,
          paymentMethod,
          items: cart.map((item) => ({
            variantId: item.variant.id,
            quantity: item.quantity,
          })),
        },
        session
      );

      // Link canonical Finance Invoice
      storeFinanceBridge.generateOrderInvoice(order, session);

      // Create and complete fulfillment task authoritatively
      const task = storeFulfillmentService.createFulfillmentTask(order.id, session);
      storeFulfillmentService.advanceFulfillmentStatus(task.id, 'PICKED', session);
      storeFulfillmentService.advanceFulfillmentStatus(task.id, 'PACKED', session);
      storeFulfillmentService.verifyCollection(order.verificationToken, session);

      setCompletedOrder(order);
      setCart([]);
      if (onOrderCompleted) onOrderCompleted(order);
    } catch (e: any) {
      setErrorMessage(e.message || 'Transaction failed.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar with Barcode Scanner & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Barcode className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Scan Barcode or Enter SKU..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition"
          >
            Lookup
          </button>
        </form>

        {/* Customer Selector */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <User className="w-4 h-4 text-emerald-400" />
            <span>Customer:</span>
          </div>
          <select
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value as any)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="GUEST">Walk-in Customer</option>
            <option value="STUDENT">Enrolled Student</option>
            <option value="STAFF">School Staff (10% Discount)</option>
          </select>

          {customerType === 'STUDENT' && (
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="stu-101">Liam Johnson (Grade 9)</option>
              <option value="stu-102">Maya Patel (Grade 9)</option>
              <option value="stu-103">Ethan Smith (Grade 7)</option>
            </select>
          )}

          {customerType === 'GUEST' && (
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 w-36"
            />
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 bg-red-950/80 border border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* POS Grid: Catalog on left, Cart & Checkout on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Product Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            {/* Category tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition capitalize ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search catalog..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Product Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredProducts.map((prod) => {
              const prodVariants = variants.filter((v) => v.productId === prod.id);
              return (
                <div
                  key={prod.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col justify-between hover:border-slate-700 transition"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-900">
                        {prod.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{prod.productCode}</span>
                    </div>
                    <h4 className="text-xs font-bold text-white line-clamp-2">{prod.name}</h4>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800/80 space-y-1.5">
                    <span className="text-[11px] text-slate-400 block font-medium">Select Variant:</span>
                    <div className="grid grid-cols-1 gap-1 max-h-32 overflow-y-auto">
                      {prodVariants.map((v) => {
                        const stock = storeVariantService.getCanonicalStock(v.id);
                        const price = customerType === 'STAFF' && v.staffPriceMinor
                          ? v.staffPriceMinor
                          : v.standardPriceMinor;

                        return (
                          <button
                            key={v.id}
                            disabled={stock.availableStock <= 0}
                            onClick={() => addToCart(v, prod)}
                            className={`p-1.5 rounded text-left flex items-center justify-between text-[11px] transition ${
                              stock.availableStock > 0
                                ? 'bg-slate-950 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-700 text-slate-200'
                                : 'bg-slate-950/50 border border-slate-900 text-slate-600 cursor-not-allowed'
                            }`}
                          >
                            <span className="truncate pr-1">{v.variantName}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono font-bold text-emerald-400">
                                ${(price / 100).toFixed(2)}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">
                                ({stock.availableStock})
                              </span>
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

        {/* Right Column: Active Cart & Checkout */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Current Cart</h3>
                <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-red-400 hover:text-red-300 transition"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-64 max-h-96">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                  <ShoppingCart className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-xs">Cart is empty.</p>
                  <p className="text-[11px] text-slate-600">Scan barcode or select variants from catalog.</p>
                </div>
              ) : (
                cart.map((item) => {
                  const unitPrice = customerType === 'STAFF' && item.variant.staffPriceMinor
                    ? item.variant.staffPriceMinor
                    : item.variant.standardPriceMinor;
                  const itemTotal = unitPrice * item.quantity;

                  return (
                    <div
                      key={item.variant.id}
                      className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between"
                    >
                      <div className="pr-2 flex-1">
                        <div className="text-xs font-semibold text-white truncate">{item.product.name}</div>
                        <div className="text-[11px] text-slate-400">{item.variant.variantName}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          SKU: {item.variant.sku} | ${(unitPrice / 100).toFixed(2)} ea
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded px-1">
                          <button
                            onClick={() => updateCartQty(item.variant.id, -1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs text-white">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(item.variant.id, 1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono font-bold text-emerald-400 text-xs w-16 text-right">
                          ${(itemTotal / 100).toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.variant.id)}
                          className="p-1 text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Cart Summary & Tender */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono text-white">${(subtotalMinor / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (0% Educational Supply)</span>
                  <span className="font-mono text-white">$0.00</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-slate-800">
                  <span>Total Due</span>
                  <span className="font-mono text-emerald-400">${(totalMinor / 100).toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Tender Selector */}
              <div>
                <label className="text-[11px] font-medium text-slate-400 block mb-1.5">Payment Tender</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setPaymentMethod('CASH')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      paymentMethod === 'CASH'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>Cash</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('CARD')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      paymentMethod === 'CARD'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Card</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('INVOICE')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      paymentMethod === 'INVOICE'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Invoice</span>
                  </button>
                </div>
              </div>

              {/* Complete Sale Button */}
              <button
                disabled={cart.length === 0}
                onClick={handleCheckout}
                className={`w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                  cart.length > 0
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete Sale & Issue Receipt</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Completed Order Modal Receipt */}
      {completedOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-950 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-800">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Transaction Completed</h3>
              <p className="text-xs text-slate-400">The Great Garden School Store</p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs space-y-2">
              <div className="flex justify-between text-slate-400">
                <span>Order Reference:</span>
                <span className="text-white font-bold">{completedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Pickup Token:</span>
                <span className="text-emerald-400 font-bold">{completedOrder.verificationToken}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Finance Invoice:</span>
                <span className="text-slate-300">{completedOrder.financeInvoiceId || 'Registered'}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Customer:</span>
                <span className="text-white">{completedOrder.customerName}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Tender:</span>
                <span className="text-white">{completedOrder.paymentMethod}</span>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                {completedOrder.items.map((line) => (
                  <div key={line.id} className="flex justify-between text-slate-300">
                    <span className="truncate pr-2">{line.productName} x{line.quantity}</span>
                    <span>${(line.totalMinor / 100).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-sm text-white">
                <span>TOTAL PAID</span>
                <span className="text-emerald-400">${(completedOrder.totalMinor / 100).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setCompletedOrder(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
              >
                Close & Next Customer
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
