import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CategoryTabs from '../CategoryTabs';
import type { Category } from '@/shared/types';

function createCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Work',
    color: '#6366f1',
    icon: 'folder',
    sortOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('CategoryTabs', () => {
  const mockCategories: Category[] = [
    createCategory({ id: 'cat-1', name: 'Work', color: '#6366f1', sortOrder: 0 }),
    createCategory({ id: 'cat-2', name: 'Personal', color: '#ec4899', sortOrder: 1 }),
    createCategory({ id: 'cat-3', name: 'Shopping', color: '#10b981', sortOrder: 2 }),
  ];

  it('renders "全部" as first tab', () => {
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId={null}
        onSelectCategory={jest.fn()}
      />,
    );
    expect(getByText('全部')).toBeTruthy();
  });

  it('renders user categories', () => {
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId={null}
        onSelectCategory={jest.fn()}
      />,
    );
    expect(getByText('Work')).toBeTruthy();
    expect(getByText('Personal')).toBeTruthy();
    expect(getByText('Shopping')).toBeTruthy();
  });

  it('highlights active category (null = all)', () => {
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId={null}
        onSelectCategory={jest.fn()}
      />,
    );
    const allTab = getByText('全部');
    // Active tab should have fontWeight 600
    expect(allTab.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fontWeight: '600' }),
      ]),
    );
  });

  it('highlights specific active category', () => {
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId="cat-2"
        onSelectCategory={jest.fn()}
      />,
    );
    const personalTab = getByText('Personal');
    expect(personalTab.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fontWeight: '600' }),
      ]),
    );
  });

  it('calls onSelectCategory with null when "全部" tapped', () => {
    const onSelectCategory = jest.fn();
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId="cat-1"
        onSelectCategory={onSelectCategory}
      />,
    );
    fireEvent.press(getByText('全部'));
    expect(onSelectCategory).toHaveBeenCalledWith(null);
  });

  it('calls onSelectCategory with category id when tab tapped', () => {
    const onSelectCategory = jest.fn();
    const { getByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId={null}
        onSelectCategory={onSelectCategory}
      />,
    );
    fireEvent.press(getByText('Personal'));
    expect(onSelectCategory).toHaveBeenCalledWith('cat-2');
  });

  it('shows context menu on long press', async () => {
    const onRenameCategory = jest.fn();
    const { getByText, queryByText } = render(
      <CategoryTabs
        categories={mockCategories}
        activeCategoryId={null}
        onSelectCategory={jest.fn()}
        onRenameCategory={onRenameCategory}
        onDeleteCategory={jest.fn()}
        onChangeColorCategory={jest.fn()}
      />,
    );

    // Long press on a category (not "全部")
    fireEvent(getByText('Work'), 'longPress', {
      nativeEvent: { pageX: 100, pageY: 200 },
    });

    await waitFor(() => {
      expect(getByText('重命名')).toBeTruthy();
      expect(getByText('更改颜色')).toBeTruthy();
      expect(getByText('删除')).toBeTruthy();
    });
  });

  it('renders empty categories list', () => {
    const { getByText, queryByText } = render(
      <CategoryTabs
        categories={[]}
        activeCategoryId={null}
        onSelectCategory={jest.fn()}
      />,
    );
    expect(getByText('全部')).toBeTruthy();
    // Only "全部" tab should exist
  });
});
