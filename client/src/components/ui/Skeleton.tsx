import { type HTMLAttributes } from 'react';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
}

export const Skeleton = ({ width = '100%', height = '1rem', className = '', ...props }: SkeletonProps) => {
  return (
    <div
      className={`animate-pulse bg-slate-200 rounded ${className}`}
      style={{ width, height }}
      {...props}
    />
  );
};
