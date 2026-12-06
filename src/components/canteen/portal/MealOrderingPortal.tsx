import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ShoppingCart,
  CheckCircle2,
  Filter,
  User,
  Heart,
  QrCode,
  Wallet,
  Plus,
  Minus,
} from 'lucide-react';
import {
  FoodItem,
  MealType,
  DietaryFlag,
  CommonAllergen,
  CanteenOrderItem,
} from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

interface StudentProfile {
  id: string;
  name: string;
  grade: string;
  identifier: string;
  allergies: CommonAllergen[];
}

const CHILDREN: StudentProfile[] = [
  { id: 'stu-101', name: 'Liam Johnson', grade: 'Grade 10-A', identifier: 'GR-10-042', allergies: ['PEANUTS', 'TREE_NUTS'] },
  { id: 'stu-102', name: 'Maya Patel', grade: 'Grade 8-B', identifier: 'GR-08-019', allergies: [] },
  { id: 'stu-103', name: 'Noah Chen', grade: 'Grade 9-C', identifier: 'GR-09-008', allergies: ['MILK'] },
];

export const MealOrderingPortal: React.FC = () => {
  const [selectedChild, setSelectedChild] = useState<StudentProfile>(CHILDREN[0]);
  const [serviceDate, setServiceDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0] // Tomorrow's date default
  );
  const [selectedMealType, setSelectedMealType] = useState<MealType>('LUNCH');
  const [activeDietaryFilter, setActiveDietaryFilter] = useState<DietaryFlag | 'ALL'>('ALL');
  const [hideChildAllergens, setHideChildAllergens] = useState<boolean>(true);
  const [cart, setCart] = useState<Array<{ item: FoodItem; quantity: number }>>([]);
  const [orderConfirmed, setOrderConfirmed] = useState<{ orderNumber: string; token: string } | null>(null);

  const wallet = canteenService.wallets.getWalletByBeneficiary(selectedChild.id);
  const subscription = canteenService.mealPlans.getActiveSubscriptionForBeneficiary(selectedChild.id);

  // Fetch available food items
  const allFoodItems = canteenService.menus.getFoodItems(undefined, {
    mealType: selectedMealType,
    availableOnly: true,
  });

  // Filter items
  const filteredItems = allFoodItems.filter((item) => {
    if (activeDietaryFilter !== 'ALL' && !item.dietaryFlags.includes(activeDietaryFilter)) {
      return false;
    }
    if (hideChildAllergens && selectedChild.allergies.length > 0) {
      const hasConflict = selectedChild.allergies.some((a) => item.allergens.includes(a));
      if (hasConflict) return false;
    }
    return true;
  });

  const addToCart = (item: FoodItem) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.item.id === item.id);
      if (existing) {
        return prev.map((p) => (p.item.id === item.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((p) => {
          if (p.item.id === itemId) {
            const next = p.quantity + delta;
            return next > 0 ? { ...p, quantity: next } : null;
          }
          return p;
        })
        .filter(Boolean) as Array<{ item: FoodItem; quantity: number }>
    );
  };

  const subtotal = cart.reduce((sum, line) => sum + line.item.basePrice * line.quantity, 0);

  const handlePlacePreorder = () => {
    if (cart.length === 0) return;

    const orderItems: CanteenOrderItem[] = cart.map((line) => ({
      id: `ord-itm-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      foodItemId: line.item.id,
      itemName: line.item.name,
      unitPrice: line.item.basePrice,
      quantity: line.quantity,
      subtotal: line.item.basePrice * line.quantity,
      dietaryFlags: line.item.dietaryFlags,
      allergens: line.item.allergens,
    }));

    const result = canteenService.orders.createOrder({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      outletId: 'out-1',
      outletName: 'The Botanical Garden Bistro',
      customerType: 'STUDENT',
      customerId: selectedChild.id,
      customerName: selectedChild.name,
      customerIdentifier: selectedChild.identifier,
      guardianId: 'par-501',
      guardianName: 'Robert Johnson (Guardian)',
      orderChannel: 'PARENT_PORTAL',
      orderType: 'PREORDER',
      mealScheduleId: selectedMealType === 'LUNCH' ? 'sch-4' : 'sch-2',
      mealType: selectedMealType,
      serviceDate,
      pickupTimeWindow: selectedMealType === 'LUNCH' ? '12:45 - 13:15' : '10:15 - 10:45',
      items: orderItems,
      subtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: subtotal,
      paymentMethod: subscription && subscription.remainingCredits > 0 ? 'MEAL_PLAN_CREDIT' : 'STUDENT_ACCOUNT_INVOICE',
      paymentStatus: 'PAID',
      status: 'PLACED',
    });

    if (result.success && result.order) {
      if (!subscription || subscription.remainingCredits <= 0) {
        canteenService.billing.billPayPerOrder(
          result.order.orderNumber,
          selectedChild.id,
          selectedChild.name,
          subtotal,
          'STUDENT_ACCOUNT_INVOICE'
        );
      }
      setOrderConfirmed({
        orderNumber: result.order.orderNumber,
        token: result.order.verificationToken,
      });
      setCart([]);
    } else {
      alert(result.error || 'Failed to place preorder');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Parent & Student Meal Preorder Portal</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Nutritious chef-prepared school meals with allergen filtering and automated digital wallet payments.
          </p>
        </div>

        {/* Child Selector */}
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 p-2 rounded-xl">
          <User className="w-4 h-4 text-emerald-400" />
          <span className="text-xs text-slate-400">Ordering for:</span>
          <select
            value={selectedChild.id}
            onChange={(e) => {
              const child = CHILDREN.find((c) => c.id === e.target.value);
              if (child) setSelectedChild(child);
            }}
            className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer"
          >
            {CHILDREN.map((c) => (
              <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                {c.name} ({c.grade})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Confirmation Card after Placing Order */}
      {orderConfirmed && (
        <div className="bg-emerald-950/40 border border-emerald-800 rounded-xl p-5 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
          <h3 className="text-lg font-bold text-white">Preorder Placed Successfully!</h3>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            Order #{orderConfirmed.orderNumber} is scheduled for <strong>{selectedChild.name}</strong> on {serviceDate}.
          </p>
          <div className="inline-block bg-slate-900 border border-emerald-700/80 px-4 py-2 rounded-lg">
            <span className="text-[11px] text-slate-400 block uppercase tracking-wider">Collection Verification Token</span>
            <span className="font-mono text-xl font-black text-emerald-400">{orderConfirmed.token}</span>
          </div>
          <div>
            <button
              onClick={() => setOrderConfirmed(null)}
              className="text-xs underline text-emerald-300 hover:text-white"
            >
              Order Another Meal
            </button>
          </div>
        </div>
      )}

      {/* Child Status Bar: Wallet balance, Meal plan credits, Medical allergies */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-amber-400" />
            <span className="text-slate-400">Prepaid Wallet:</span>
            <span className="text-amber-400 font-mono text-[11px] bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">
              Deferred (Pending Finance Integration)
            </span>
          </div>
          <span>·</span>
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-slate-400">Meal Plan:</span>
            <span className="font-semibold text-white">
              {subscription ? `${subscription.remainingCredits} credits available` : 'No active pass'}
            </span>
          </div>
        </div>

        {selectedChild.allergies.length > 0 ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-red-300">
              <ShieldCheck className="w-4 h-4 text-red-400" />
              <span>Medical Allergies: <strong>{selectedChild.allergies.join(', ')}</strong></span>
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={hideChildAllergens}
                onChange={(e) => setHideChildAllergens(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-0"
              />
              <span>Safeguard Filter (Hide allergen items)</span>
            </label>
          </div>
        ) : (
          <div className="text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>No documented medical food allergies on file</span>
          </div>
        )}
      </div>

      {/* Filters & Date Selector Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3">
        {/* Date & Meal Service */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-lg text-xs text-white">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              className="bg-transparent focus:outline-none text-white text-xs cursor-pointer"
            />
          </div>

          <div className="flex items-center bg-slate-950 border border-slate-800 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setSelectedMealType('LUNCH')}
              className={`px-3 py-1 rounded font-medium transition ${
                selectedMealType === 'LUNCH' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Lunch
            </button>
            <button
              onClick={() => setSelectedMealType('MORNING_SNACK')}
              className={`px-3 py-1 rounded font-medium transition ${
                selectedMealType === 'MORNING_SNACK' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Recess Snack
            </button>
          </div>
        </div>

        {/* Dietary Filter Segmented Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'VEGETARIAN', 'VEGAN', 'GLUTEN_FREE', 'NUT_FREE', 'HALAL'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveDietaryFilter(filter)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                activeDietaryFilter === filter
                  ? 'bg-slate-800 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {filter === 'ALL' ? 'All Diets' : filter.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Menu Items Catalog vs Order Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Menu Catalog (8 cols) */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const hasConflict = selectedChild.allergies.some((a) => item.allergens.includes(a));

              return (
                <div
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-white text-sm">{item.name}</h4>
                      <span className="font-mono text-emerald-400 font-bold text-sm">
                        ${item.basePrice.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/80">
                    {/* Nutritional stats */}
                    <div className="grid grid-cols-4 gap-1 text-center bg-slate-950 p-2 rounded-lg text-[10px] text-slate-300 mb-3">
                      <div>
                        <span className="text-slate-500 block">Energy</span>
                        <strong className="text-white">{item.nutritionalInfo.calories}</strong> kcal
                      </div>
                      <div>
                        <span className="text-slate-500 block">Protein</span>
                        <strong className="text-white">{item.nutritionalInfo.proteinGrams}g</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Carbs</span>
                        <strong className="text-white">{item.nutritionalInfo.carbohydratesGrams}g</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Fat</span>
                        <strong className="text-white">{item.nutritionalInfo.fatGrams}g</strong>
                      </div>
                    </div>

                    {/* Allergens & Dietary */}
                    <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-400 mb-3">
                      {item.dietaryFlags.map((flag) => (
                        <span key={flag} className="text-emerald-400/90">
                          ✓ {flag.replace('_', ' ').toLowerCase()}
                        </span>
                      ))}
                      {item.allergens.length > 0 && (
                        <span className="text-slate-500">
                          · Allergens: {item.allergens.join(', ')}
                        </span>
                      )}
                    </div>

                    {hasConflict ? (
                      <div className="p-2 bg-red-950/60 border border-red-800 rounded text-center text-xs font-semibold text-red-300">
                        Contains {selectedChild.allergies.join(', ')} (Restricted)
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(item)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Preorder</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Preorder Cart Panel (4 cols) */}
        <div className="lg:col-span-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sticky top-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">Preorder Basket</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {cart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </div>

            <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  Your preorder basket is currently empty. Select items to reserve.
                </div>
              ) : (
                cart.map((line) => (
                  <div key={line.item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="text-xs font-semibold text-white truncate">{line.item.name}</h5>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        ${line.item.basePrice.toFixed(2)} each
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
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
                      <span className="text-xs font-mono font-bold text-white w-12 text-right">
                        ${(line.item.basePrice * line.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Beneficiary</span>
                <span className="text-white font-medium">{selectedChild.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Date</span>
                <span className="text-white font-medium">{serviceDate}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800/60">
                <span>Total Amount</span>
                <span className="font-mono text-emerald-400 text-base">${subtotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handlePlacePreorder}
              disabled={cart.length === 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition shadow-md shadow-emerald-950 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm & Schedule Preorder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
