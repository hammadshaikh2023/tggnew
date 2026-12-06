import React, { useState } from 'react';
import { FoodItem, MealType, DietaryFlag, CommonAllergen } from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

interface FoodItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (item: FoodItem) => void;
}

const ALL_MEAL_TYPES: MealType[] = ['BREAKFAST', 'MORNING_SNACK', 'LUNCH', 'AFTERNOON_SNACK', 'DINNER'];
const ALL_DIETARY_FLAGS: DietaryFlag[] = [
  'VEGETARIAN',
  'VEGAN',
  'GLUTEN_FREE',
  'DAIRY_FREE',
  'NUT_FREE',
  'HALAL',
  'KOSHER',
  'EGG_FREE',
  'LOW_SUGAR',
];
const ALL_ALLERGENS: CommonAllergen[] = [
  'PEANUTS',
  'TREE_NUTS',
  'MILK',
  'EGGS',
  'FISH',
  'SHELLFISH',
  'SOY',
  'WHEAT',
  'SESAME',
  'MUSTARD',
  'CELERY',
  'SULFITES',
];

export const FoodItemModal: React.FC<FoodItemModalProps> = ({ isOpen, onClose, onCreated }) => {
  const categories = canteenService.menus.getCategories();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-1');
  const [basePrice, setBasePrice] = useState('4.50');
  const [costPrice, setCostPrice] = useState('1.80');
  const [portionSize, setPortionSize] = useState('1 bowl (300g)');
  const [calories, setCalories] = useState('350');
  const [protein, setProtein] = useState('15');
  const [carbs, setCarbs] = useState('45');
  const [fat, setFat] = useState('10');
  const [mealTypes, setMealTypes] = useState<MealType[]>(['LUNCH']);
  const [dietaryFlags, setDietaryFlags] = useState<DietaryFlag[]>(['VEGETARIAN', 'NUT_FREE']);
  const [allergens, setAllergens] = useState<CommonAllergen[]>([]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem = canteenService.menus.createFoodItem({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      name: name.trim(),
      description: description.trim(),
      categoryId,
      mealTypes,
      basePrice: parseFloat(basePrice) || 0,
      costPrice: parseFloat(costPrice) || 0,
      taxRatePercent: 0,
      isAvailableToday: true,
      preparationTimeMinutes: 10,
      dietaryFlags,
      allergens,
      nutritionalInfo: {
        calories: parseInt(calories) || 0,
        proteinGrams: parseInt(protein) || 0,
        carbohydratesGrams: parseInt(carbs) || 0,
        fatGrams: parseInt(fat) || 0,
      },
      portionSize,
      status: 'ACTIVE',
    });

    onCreated(newItem);
    onClose();
  };

  const toggleMealType = (mt: MealType) => {
    setMealTypes((prev) => (prev.includes(mt) ? prev.filter((t) => t !== mt) : [...prev, mt]));
  };

  const toggleDietary = (df: DietaryFlag) => {
    setDietaryFlags((prev) => (prev.includes(df) ? prev.filter((f) => f !== df) : [...prev, df]));
  };

  const toggleAllergen = (al: CommonAllergen) => {
    setAllergens((prev) => (prev.includes(al) ? prev.filter((a) => a !== al) : [...prev, al]));
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white">Create New Canteen Food Item</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-sm">✕ Close</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Item Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Garden Veggie Risotto"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Menu Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Description & Ingredients Summary</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Freshly prepared with arborio rice, zucchini and thyme..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Selling Price ($)</label>
              <input
                type="number"
                step="0.10"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Food Cost ($)</label>
              <input
                type="number"
                step="0.10"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Portion Size</label>
              <input
                type="text"
                value={portionSize}
                onChange={(e) => setPortionSize(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
            <div>
              <label className="text-slate-500 block text-[10px]">Calories</label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full bg-transparent border-b border-slate-700 py-1 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-500 block text-[10px]">Protein (g)</label>
              <input
                type="number"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full bg-transparent border-b border-slate-700 py-1 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-500 block text-[10px]">Carbs (g)</label>
              <input
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full bg-transparent border-b border-slate-700 py-1 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-500 block text-[10px]">Fat (g)</label>
              <input
                type="number"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full bg-transparent border-b border-slate-700 py-1 text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-semibold">Service Meal Schedules</label>
            <div className="flex flex-wrap gap-2">
              {ALL_MEAL_TYPES.map((mt) => (
                <button
                  type="button"
                  key={mt}
                  onClick={() => toggleMealType(mt)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium border ${
                    mealTypes.includes(mt)
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {mt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-semibold">Dietary Certifications</label>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETARY_FLAGS.map((df) => (
                <button
                  type="button"
                  key={df}
                  onClick={() => toggleDietary(df)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                    dietaryFlags.includes(df)
                      ? 'bg-slate-700 border-slate-600 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  {df}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-red-400 block mb-1 font-semibold">Contains Allergens</label>
            <div className="flex flex-wrap gap-2">
              {ALL_ALLERGENS.map((al) => (
                <button
                  type="button"
                  key={al}
                  onClick={() => toggleAllergen(al)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                    allergens.includes(al)
                      ? 'bg-red-950 border-red-700 text-red-300'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg"
            >
              Save Food Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
