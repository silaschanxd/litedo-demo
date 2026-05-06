import React from 'react';
import { render } from '@testing-library/react-native';
import EmptyState from '../EmptyState';

describe('EmptyState', () => {
  it('renders default message', () => {
    const { getByText } = render(<EmptyState />);
    expect(getByText('暂无待办，轻点 + 添加')).toBeTruthy();
  });

  it('renders custom message when provided', () => {
    const { getByText, queryByText } = render(
      <EmptyState message="No tasks found" />,
    );
    expect(getByText('No tasks found')).toBeTruthy();
    expect(queryByText('暂无待办，轻点 + 添加')).toBeNull();
  });

  it('shows default icon (inbox)', () => {
    const { getByTestId } = render(<EmptyState />);
    expect(getByTestId('icon-inbox')).toBeTruthy();
  });

  it('shows custom icon when provided', () => {
    const { getByTestId, queryByTestId } = render(
      <EmptyState icon="search" />,
    );
    expect(getByTestId('icon-search')).toBeTruthy();
    expect(queryByTestId('icon-inbox')).toBeNull();
  });

  it('renders both custom message and icon', () => {
    const { getByText, getByTestId } = render(
      <EmptyState message="Nothing here" icon="folder" />,
    );
    expect(getByText('Nothing here')).toBeTruthy();
    expect(getByTestId('icon-folder')).toBeTruthy();
  });
});
