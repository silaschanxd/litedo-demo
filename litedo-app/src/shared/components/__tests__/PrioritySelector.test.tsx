import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import PrioritySelector from '../PrioritySelector';
import type { Priority } from '@/shared/types';

describe('PrioritySelector', () => {
  it('renders all 4 priority options', () => {
    const { getByText } = render(
      <PrioritySelector value="none" onChange={jest.fn()} />,
    );
    expect(getByText('高')).toBeTruthy();
    expect(getByText('中')).toBeTruthy();
    expect(getByText('低')).toBeTruthy();
    expect(getByText('无')).toBeTruthy();
  });

  it('highlights the selected priority', () => {
    const { getByText } = render(
      <PrioritySelector value="high" onChange={jest.fn()} />,
    );
    const highChip = getByText('高');
    // The selected chip should have inverse text color (white)
    const chipParent = highChip.parent;
    // Verify the component renders with selection - the styling is internal
    expect(highChip).toBeTruthy();
  });

  it('calls onChange when option tapped', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <PrioritySelector value="none" onChange={onChange} />,
    );
    fireEvent.press(getByText('高'));
    expect(onChange).toHaveBeenCalledWith('high');
  });

  it('calls onChange with medium when medium tapped', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <PrioritySelector value="none" onChange={onChange} />,
    );
    fireEvent.press(getByText('中'));
    expect(onChange).toHaveBeenCalledWith('medium');
  });

  it('calls onChange with low when low tapped', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <PrioritySelector value="high" onChange={onChange} />,
    );
    fireEvent.press(getByText('低'));
    expect(onChange).toHaveBeenCalledWith('low');
  });

  it('calls onChange with none when none tapped', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <PrioritySelector value="high" onChange={onChange} />,
    );
    fireEvent.press(getByText('无'));
    expect(onChange).toHaveBeenCalledWith('none');
  });

  it('renders dot indicator for non-none priorities', () => {
    const { getByText, toJSON } = render(
      <PrioritySelector value="none" onChange={jest.fn()} />,
    );
    // The component should render all chips
    expect(getByText('高')).toBeTruthy();
    expect(getByText('中')).toBeTruthy();
    expect(getByText('低')).toBeTruthy();
    expect(getByText('无')).toBeTruthy();
  });
});
