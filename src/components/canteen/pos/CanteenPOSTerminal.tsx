import React, { useState } from 'react';
import {
  Search,
  ShoppingCart,
  AlertTriangle,
  CreditCard,
  Wallet,
  CheckCircle2,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  QrCode,
  ShieldAlert,
  User,
  Coffee,
  Check,
} from 'lucide-react';
import {
  FoodItem,
  CanteenOrderItem,
  OrderPaymentMethod,
  CommonAllergen,
} from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

interface StudentInfo {
  id: string;
  name: string;
  identifier: string;
  allergies: CommonAllergen[];
}

const SAMPLE_STUDENTS: StudentInfo[] = [
  { id: 'stu-101', name: 'Liam Johnson', identifier: 'GR-10-042', allergies: ['PEANUTS', 'TREE_NUTS'] },
  { id: 'stu-102', name: 'Maya Patel', identifier: 'GR-08-019', allergies: [] },
  { id: 'stu-103', name: 'Noah Chen', identifier: 'GR-09-008', allergies: ['MILK'] },
  { id: 'stu-104', name: 'Emma Watson', identifier: 'GR-11-003', allergies: ['EGGS', 'FISH'] },
  { id: 'emp-tea-01', name: 'Sarah Jenkins (Faculty)', identifier: 'EMP-FAC-01', allergies: [] },
];

export const CanteenPOSTerminal: React.FC = () => {
  const [selectedStudent, setSelectedStudent] = useState<StudentInfo | null>(SAMPLE_STUDENTS[0]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<Array<{ item: FoodItem; quantity: number }>>([]);
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('MEAL_PLAN_CREDIT');
  const [allergenAcknowledged, setAllergenAcknowledged] = useState(false);
  const [posSuccessMessage, setPosSuccessMessage] = useState<string | null>(null);
  const [collectionTokenInput, setCollectionTokenInput] = useState('');
  const [verifyMessage, setVerifyMessage] = useState<{ text: string; success: boolean } | null>(null);

  const categories = canteenService.menus.getCategories();
  const foodItems = canteenService.menus.getFoodItems(undefined, {
    categoryId: selectedCategory === 'all' ? undefined : selectedCategory,
    availableOnly: true,
  });

  const subscription = selectedStudent
    ? canteenService.mealPlans.getActiveSubscriptionForBeneficiary(selectedStudent.id)
    : undefined;

  // Filter students for search
  const filteredStudents = SAMPLE_STUDENTS.filter(
    (s) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.identifier.toLowerCase().includes(studentSearch.toLowerCase())
  );

  // Cart operations
  const addToCart = (item: FoodItem) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.item.id === item.id);
      if (existing) {
        return prev.map((p) => (p.item.id === item.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [...prev, { item, quantity: 1 }];
    });
    setAllergenAcknowledged(false);
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((p) => {
          if (p.item.id === itemId) {
            const newQty = p.quantity + delta;
            return newQty > 0 ? { ...p, quantity: newQty } : null;
          }
          return p;
        })
        .filter(Boolean) as Array<{ item: FoodItem; quantity: number }>
    );
  };

  const clearCart = () => {
    setCart([]);
    setAllergenAcknowledged(false);
    setPosSuccessMessage(null);
  };

  // Totals
  const subtotal = cart.reduce((sum, line) => sum + line.item.basePrice * line.quantity, 0);
  const totalAmount = Math.round(subtotal * 100) / 100;

  // Allergen conflict detection for cart
  const detectedAllergens: CommonAllergen[] = [];
  if (selectedStudent && selectedStudent.allergies.length > 0) {
    cart.forEach((line) => {
      line.item.allergens.forEach((a) => {
        if (selectedStudent.allergies.includes(a) && !detectedAllergens.includes(a)) {
          detectedAllergens.push(a);
        }
      });
    });
  }

  const hasAllergenConflict = detectedAllergens.length > 0;

  // Checkout handler
  const handleCheckout = () => {
    if (!selectedStudent || cart.length === 0) return;

    if (hasAllergenConflict && !allergenAcknowledged) {
      alert(`Safety check: Please confirm medical acknowledgment for detected allergens: ${detectedAllergens.join(', ')}.`);
      return;
    }

    const orderItems: CanteenOrderItem[] = cart.map((line) => ({
      id: `ord-itm-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      foodItemId: line.item.id,
      itemName: line.item.name,
      unitPrice: line.item.basePrice,
      quantity: line.quantity,
      subtotal: line.item.basePrice * line.quantity,
      dietaryFlags: line.item.dietaryFlags,
      allergens: line.item.allergens,
      allergenWarningAcknowledged: allergenAcknowledged,
    }));

    const result = canteenService.orders.createOrder({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      outletId: 'out-1',
      outletName: 'The Botanical Garden Bistro',
      customerType: selectedStudent.id.startsWith('emp') ? 'STAFF' : 'STUDENT',
      customerId: selectedStudent.id,
      customerName: selectedStudent.name,
      customerIdentifier: selectedStudent.identifier,
      orderChannel: 'COUNTER_POS',
      orderType: 'COUNTER_IMMEDIATE',
      mealScheduleId: 'sch-3',
      mealType: 'LUNCH',
      serviceDate: new Date().toISOString().split('T')[0],
      items: orderItems,
      subtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount,
      paymentMethod,
      paymentStatus: 'PAID',
      status: 'COLLECTED', // POS counter immediate collection
      collectedAt: new Date().toISOString(),
      collectedByStaffId: 'emp-canteen-cashier1',
      collectedByStaffName: 'Elena Rostova (POS)',
    });

    if (result.success && result.order) {
      setPosSuccessMessage(
        `Order #${result.order.orderNumber} Completed! Token: ${result.order.verificationToken}. Total: $${totalAmount.toFixed(
          2
        )} charged via ${paymentMethod.replace('_', ' ')}.`
      );
      setCart([]);
      setAllergenAcknowledged(false);
    } else {
      alert(result.error || 'Checkout failed');
    }
  };

  // Verify and collect preordered meal via token
  const handleVerifyCollection = () => {
    if (!collectionTokenInput.trim()) return;
    const res = canteenService.orders.verifyAndCollectMeal(
      collectionTokenInput,
      'emp-canteen-cashier1',
      'Elena Rostova (Counter)'
    );
    setVerifyMessage({ text: res.message, success: res.success });
    if (res.success) {
      setCollectionTokenInput('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Counter Information & Quick Token Scanner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Rapid POS & Meal Collection Counter</h2>
            <span className="text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2.5 py-0.5 rounded font-mono">
              TERMINAL #1 · BISTRO
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time biometric/ID lookup, automated wallet billing, and medical allergen interception.
          </p>
        </div>

        {/* Token Redemption Bar */}
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 p-1.5 rounded-lg w-full lg:w-auto">
          <QrCode className="w-4 h-4 text-slate-400 ml-2" />
          <input
            type="text"
            value={collectionTokenInput}
            onChange={(e) => setCollectionTokenInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleVerifyCollection()}
            placeholder="Scan / Enter Token (e.g. CAN-8491)"
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none px-2 py-1 w-52 font-mono uppercase"
          />
          <button
            onClick={handleVerifyCollection}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transition"
          >
            Verify & Collect
          </button>
        </div>
      </div>

      {verifyMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
            verifyMessage.success
              ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
              : 'bg-amber-950/50 border-amber-800 text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {verifyMessage.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{verifyMessage.text}</span>
          </div>
          <button
            onClick={() => setVerifyMessage(null)}
            className="text-xs underline hover:no-underline opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {posSuccessMessage && (
        <div className="p-4 rounded-xl border bg-emerald-950/60 border-emerald-700 text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-medium">{posSuccessMessage}</span>
          </div>
          <button
            onClick={() => setPosSuccessMessage(null)}
            className="text-xs px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 rounded transition"
          >
            New Sale
          </button>
        </div>
      )}

      {/* Grid: Left Customer & Catalog, Right Active POS Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Customer Select + Catalog */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Active Customer Profile Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{selectedStudent?.name || 'Walk-in Guest'}</span>
                    <span className="text-xs text-slate-400 font-mono">({selectedStudent?.identifier})</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                    <span className="text-slate-400">
                      Prepaid Wallet: <span className="text-amber-400 font-mono text-[11px] bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">Deferred (Finance Pending)</span>
                    </span>
                    <span>·</span>
                    {subscription ? (
                      <span className="text-emerald-400 font-semibold">
                        Meal Plan: {subscription.remainingCredits} credits left
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Pay-Per-Order (Cash / Card / Invoice)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Student Quick Switch Dropdown */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Lookup student..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-slate-700 w-36"
                />
                <select
                  value={selectedStudent?.id || ''}
                  onChange={(e) => {
                    const st = SAMPLE_STUDENTS.find((s) => s.id === e.target.value);
                    if (st) setSelectedStudent(st);
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-slate-700"
                >
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.identifier})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Medical Allergy Banner for Active Student */}
            {selectedStudent && selectedStudent.allergies.length > 0 && (
              <div className="mt-3 p-2.5 bg-red-950/40 border border-red-900/60 rounded-lg flex items-center justify-between text-xs text-red-300">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                  <span>
                    <strong>Medical Health Record Allergens:</strong>{' '}
                    <span className="text-red-200 uppercase font-mono">{selectedStudent.allergies.join(', ')}</span>
                  </span>
                </div>
                <span className="text-[11px] text-red-400 bg-red-950 px-2 py-0.5 rounded border border-red-800">
                  BLOCKING SHIELD
                </span>
              </div>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              All Items ({canteenService.menus.getFoodItems(undefined, { availableOnly: true }).length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Food Items Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {foodItems.map((item) => {
              const hasConflict =
                selectedStudent &&
                selectedStudent.allergies.some((a) => item.allergens.includes(a));

              return (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className={`bg-slate-900 border rounded-xl p-3.5 cursor-pointer transition hover:border-emerald-700/60 hover:shadow-md flex flex-col justify-between ${
                    hasConflict
                      ? 'border-red-900/70 bg-red-950/10'
                      : 'border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-white text-xs line-clamp-1">{item.name}</h4>
                      <span className="font-mono text-emerald-400 font-bold text-xs shrink-0">
                        ${item.basePrice.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                    {/* Dietary labels */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                      <span>{item.portionSize}</span>
                      <span>·</span>
                      <span>{item.nutritionalInfo.calories} kcal</span>
                      {item.dietaryFlags.slice(0, 2).map((flag) => (
                        <span key={flag} className="text-slate-500">
                          · {flag.replace('_', ' ').toLowerCase()}
                        </span>
                      ))}
                    </div>

                    {/* Allergen Warning Flag if Student is Allergic */}
                    {hasConflict ? (
                      <div className="mt-2 text-[10px] font-semibold text-red-400 flex items-center gap-1 bg-red-950/60 px-2 py-0.5 rounded border border-red-900">
                        <AlertTriangle className="w-3 h-3 text-red-400" />
                        <span>CONTAINS STUDENT ALLERGEN!</span>
                      </div>
                    ) : item.allergens.length > 0 ? (
                      <div className="mt-1 text-[10px] text-slate-500">
                        Allergens: {item.allergens.join(', ')}
                      </div>
                    ) : (
                      <div className="mt-1 text-[10px] text-emerald-500/80 font-medium">
                        ✓ Allergen-Free
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column (4-5 cols): POS Cart & Order Summary */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full sticky top-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">Counter Checkout</h3>
                <span className="text-xs text-slate-400">({cart.reduce((s, i) => s + i.quantity, 0)})</span>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-slate-400 hover:text-red-400 transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="divide-y divide-slate-800/80 my-3 flex-1 overflow-y-auto max-h-72">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  <Coffee className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  Click catalog items to add to POS order
                </div>
              ) : (
                cart.map((line) => {
                  const itemConflict =
                    selectedStudent &&
                    selectedStudent.allergies.some((a) => line.item.allergens.includes(a));

                  return (
                    <div key={line.item.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h5 className="text-xs font-medium text-white truncate">{line.item.name}</h5>
                          {itemConflict && (
                            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          ${line.item.basePrice.toFixed(2)} each
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center border border-slate-800 rounded bg-slate-950">
                          <button
                            onClick={() => updateQuantity(line.item.id, -1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-mono text-white">{line.quantity}</span>
                          <button
                            onClick={() => updateQuantity(line.item.id, 1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-mono font-bold text-white w-14 text-right">
                          ${(line.item.basePrice * line.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Allergen Conflict Alert in Cart */}
            {hasAllergenConflict && (
              <div className="p-3 bg-red-950/60 border border-red-800 rounded-lg text-xs text-red-200 mb-3 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-red-300">
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  <span>ALLERGEN DETECTION WARNING</span>
                </div>
                <p className="text-[11px] text-red-300/90 leading-tight">
                  Selected items contain <strong>{detectedAllergens.join(', ')}</strong> which conflicts with {selectedStudent?.name}&apos;s medical profile.
                </p>
                <label className="flex items-center gap-2 cursor-pointer pt-1 text-[11px] text-red-200">
                  <input
                    type="checkbox"
                    checked={allergenAcknowledged}
                    onChange={(e) => setAllergenAcknowledged(e.target.checked)}
                    className="rounded border-red-700 bg-red-900 text-red-600 focus:ring-0"
                  />
                  <span>Cashier / Supervisor Override Acknowledged</span>
                </label>
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="space-y-1.5 pt-3 border-t border-slate-800">
              <label className="text-[11px] font-semibold text-slate-400">Payment Tender</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled
                  title="Prepaid stored-value student wallet is deferred pending canonical financial service in FinanceService."
                  className="p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition bg-slate-950/50 border-slate-800 text-slate-500 cursor-not-allowed opacity-60"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Wallet (Deferred)</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('MEAL_PLAN_CREDIT')}
                  disabled={!subscription || subscription.remainingCredits <= 0}
                  className={`p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                    paymentMethod === 'MEAL_PLAN_CREDIT'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-850 disabled:opacity-40 disabled:cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Meal Pass</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                    paymentMethod === 'CASH'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-850'
                  }`}
                >
                  <span>Cash Tender</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('CREDIT_CARD')}
                  className={`p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                    paymentMethod === 'CREDIT_CARD'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-850'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card / POS</span>
                </button>
              </div>
            </div>

            {/* Subtotal & Checkout Button */}
            <div className="pt-4 mt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Items Subtotal</span>
                <span className="font-mono text-white">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-bold text-white">
                <span>Total Due</span>
                <span className="font-mono text-emerald-400 text-base">${totalAmount.toFixed(2)}</span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={cart.length === 0 || (hasAllergenConflict && !allergenAcknowledged)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition shadow-md shadow-emerald-950 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Complete Sale & Dispense</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
