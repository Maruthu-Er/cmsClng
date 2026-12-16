import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Skeleton, SkeletonText, SkeletonTable } from './Skeleton.jsx';

describe('Skeleton', () => {
  it('renders shimmer skeleton block, text lines, and table rows', () => {
    const { container } = render(
      <div>
        <Skeleton width={120} height={24} />
        <SkeletonText lines={3} />
        <SkeletonTable rows={3} columns={4} />
      </div>
    );

    expect(container.querySelector('.skeleton')).toBeInTheDocument();
    expect(container.querySelectorAll('.skeleton-text .skeleton')).toHaveLength(3);
    expect(screen.getByLabelText('Loading table')).toBeInTheDocument();
    expect(container.querySelectorAll('.skeleton-table-row')).toHaveLength(3);
  });
});
