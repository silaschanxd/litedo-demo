/**
 * Represents a task category.
 */
export interface Category {
  id: string;
  name: string;
  color: string; // hex color
  icon: string;
  sortOrder: number;
  createdAt: string | null;
}

/**
 * Input type for creating a new category.
 */
export interface CreateCategoryInput {
  name: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}

/**
 * Input type for updating an existing category.
 */
export interface UpdateCategoryInput {
  name?: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}
