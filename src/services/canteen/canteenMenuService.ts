import {
  MenuCategory,
  FoodItem,
  Recipe,
  MealSchedule,
  CanteenMenu,
  MealType,
  DietaryFlag,
  CommonAllergen,
} from '../../types/canteen';
import {
  MOCK_CATEGORIES,
  MOCK_FOOD_ITEMS,
  MOCK_RECIPES,
  MOCK_MEAL_SCHEDULES,
  MOCK_MENUS,
  DEFAULT_ORG_ID,
} from './mockCanteenData';

class CanteenMenuService {
  private categories: MenuCategory[] = [...MOCK_CATEGORIES];
  private foodItems: FoodItem[] = [...MOCK_FOOD_ITEMS];
  private recipes: Recipe[] = [...MOCK_RECIPES];
  private mealSchedules: MealSchedule[] = [...MOCK_MEAL_SCHEDULES];
  private menus: CanteenMenu[] = [...MOCK_MENUS];

  // --- CATEGORIES ---
  public getCategories(orgId: string = DEFAULT_ORG_ID): MenuCategory[] {
    return this.categories
      .filter((c) => c.organizationId === orgId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getCategoryById(id: string, orgId: string = DEFAULT_ORG_ID): MenuCategory | undefined {
    return this.categories.find((c) => c.id === id && c.organizationId === orgId);
  }

  public createCategory(
    data: Omit<MenuCategory, 'id' | 'organizationId'>,
    orgId: string = DEFAULT_ORG_ID
  ): MenuCategory {
    const newCategory: MenuCategory = {
      ...data,
      id: `cat-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      organizationId: orgId,
    };
    this.categories.push(newCategory);
    return newCategory;
  }

  // --- FOOD ITEMS ---
  public getFoodItems(
    orgId: string = DEFAULT_ORG_ID,
    filters?: {
      categoryId?: string;
      mealType?: MealType;
      dietaryFlags?: DietaryFlag[];
      excludeAllergens?: CommonAllergen[];
      availableOnly?: boolean;
    }
  ): FoodItem[] {
    return this.foodItems.filter((item) => {
      if (item.organizationId !== orgId) return false;
      if (filters?.categoryId && item.categoryId !== filters.categoryId) return false;
      if (filters?.mealType && !item.mealTypes.includes(filters.mealType)) return false;
      if (filters?.availableOnly && !item.isAvailableToday) return false;

      // Dietary flags filter (must have all requested flags)
      if (filters?.dietaryFlags && filters.dietaryFlags.length > 0) {
        const hasAll = filters.dietaryFlags.every((flag) => item.dietaryFlags.includes(flag));
        if (!hasAll) return false;
      }

      // Exclude allergens (must not have any excluded allergens)
      if (filters?.excludeAllergens && filters.excludeAllergens.length > 0) {
        const hasConflict = filters.excludeAllergens.some((allg) =>
          item.allergens.includes(allg)
        );
        if (hasConflict) return false;
      }

      return true;
    });
  }

  public getFoodItemById(id: string, orgId: string = DEFAULT_ORG_ID): FoodItem | undefined {
    return this.foodItems.find((item) => item.id === id && item.organizationId === orgId);
  }

  public createFoodItem(
    data: Omit<FoodItem, 'id' | 'itemNumber' | 'organizationId' | 'createdAt' | 'updatedAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): FoodItem {
    const year = new Date().getFullYear();
    const count = this.foodItems.length + 1;
    const itemNumber = `TGG-CAN-ITM-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const category = this.getCategoryById(data.categoryId, orgId);

    const newItem: FoodItem = {
      ...data,
      id: `itm-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      itemNumber,
      categoryName: category?.name,
      organizationId: data.organizationId || orgId,
      createdAt: now,
      updatedAt: now,
    };

    this.foodItems.push(newItem);
    return newItem;
  }

  public updateFoodItemAvailability(
    id: string,
    isAvailable: boolean,
    orgId: string = DEFAULT_ORG_ID
  ): FoodItem | undefined {
    const item = this.getFoodItemById(id, orgId);
    if (!item) return undefined;
    item.isAvailableToday = isAvailable;
    item.updatedAt = new Date().toISOString();
    return item;
  }

  // --- RECIPES ---
  public getRecipes(orgId: string = DEFAULT_ORG_ID): Recipe[] {
    return this.recipes.filter((r) => r.organizationId === orgId);
  }

  public getRecipeByFoodItemId(foodItemId: string, orgId: string = DEFAULT_ORG_ID): Recipe | undefined {
    return this.recipes.find((r) => r.foodItemId === foodItemId && r.organizationId === orgId);
  }

  public createRecipe(
    data: Omit<Recipe, 'id' | 'recipeNumber' | 'organizationId' | 'createdAt' | 'updatedAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): Recipe {
    const year = new Date().getFullYear();
    const count = this.recipes.length + 1;
    const recipeNumber = `TGG-CAN-RCP-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const totalCostPerPortion = data.ingredients.reduce(
      (sum, ing) => sum + (ing.costPerUnit || 0) * (ing.quantityPerPortion || 1),
      0
    );
    const estimatedCostPerPortion =
      data.estimatedCostPerPortion ||
      Math.round(totalCostPerPortion * 100) / 100;

    const newRecipe: Recipe = {
      ...data,
      id: `rcp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      recipeNumber,
      organizationId: data.organizationId || orgId,
      estimatedCostPerPortion,
      createdAt: now,
      updatedAt: now,
    };

    this.recipes.push(newRecipe);

    // Link back to food item if exists
    const foodItem = this.getFoodItemById(data.foodItemId, orgId);
    if (foodItem) {
      foodItem.recipeId = newRecipe.id;
    }

    return newRecipe;
  }

  // --- MEAL SCHEDULES ---
  public getMealSchedules(orgId: string = DEFAULT_ORG_ID): MealSchedule[] {
    return this.mealSchedules.filter((s) => s.organizationId === orgId && s.isActive);
  }

  public getMealScheduleById(id: string, orgId: string = DEFAULT_ORG_ID): MealSchedule | undefined {
    return this.mealSchedules.find((s) => s.id === id && s.organizationId === orgId);
  }

  // --- MENUS ---
  public getMenus(orgId: string = DEFAULT_ORG_ID): CanteenMenu[] {
    return this.menus.filter((m) => m.organizationId === orgId);
  }

  public getActiveMenuForMeal(
    outletId: string,
    mealType: MealType,
    orgId: string = DEFAULT_ORG_ID
  ): CanteenMenu | undefined {
    return this.menus.find(
      (m) =>
        m.organizationId === orgId &&
        m.outletId === outletId &&
        m.mealType === mealType &&
        m.status === 'PUBLISHED'
    );
  }

  public createMenu(
    data: Omit<CanteenMenu, 'id' | 'menuNumber' | 'createdAt' | 'updatedAt'>,
    orgId: string = DEFAULT_ORG_ID
  ): CanteenMenu {
    const year = new Date().getFullYear();
    const count = this.menus.length + 1;
    const menuNumber = `TGG-CAN-MNU-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newMenu: CanteenMenu = {
      ...data,
      id: `mnu-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      menuNumber,
      organizationId: orgId,
      createdAt: now,
      updatedAt: now,
    };

    this.menus.push(newMenu);
    return newMenu;
  }

  public resetToDefault(): void {
    this.categories = [...MOCK_CATEGORIES];
    this.foodItems = [...MOCK_FOOD_ITEMS];
    this.recipes = [...MOCK_RECIPES];
    this.mealSchedules = [...MOCK_MEAL_SCHEDULES];
    this.menus = [...MOCK_MENUS];
  }
}

export const canteenMenuService = new CanteenMenuService();
