import { type HTMLAttributes } from 'react';

interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-8 h-8 text-[12px]',
  lg: 'w-10 h-10 text-[14px]',
};

export const Avatar = ({ name, src, size = 'md', className = '', ...props }: AvatarProps) => {
  const initials = name
    ? name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  if (src) {
    return (
      <img
        alt={name ?? 'Avatar'}
        className={`rounded-full object-cover ${sizeClasses[size]} ${className}`}
        src={src}
        {...props}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-medium ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {initials}
    </div>
  );
};
